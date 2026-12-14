import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import { parseResumeFile } from '../services/resumeParser.js';
import { generateLLMJson } from '../services/llmService.js';
import { buildResumeParsePrompt } from '../prompts/resumePrompts.js';
import { checkOwnership } from '../utils/authz.js';
import path from 'path';
import fs from 'fs';

// In-memory fallback store when MongoDB is offline
export const memoryResumes = [];

const MAX_SUMMARY_CHARS = 3000; // ~750-800 tokens max

/**
 * Builds a compact structured summary (skills, roles, projects, education, years of experience)
 * bounded to ~800 tokens so interview prompts never blow up context or use raw PDF text.
 */
export const buildStructuredResumeSummary = (parsedData = {}, targetRoleFallback = null) => {
  const skills = Array.isArray(parsedData.skills)
    ? parsedData.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
    : [];

  const experienceList = Array.isArray(parsedData.experience) ? parsedData.experience : [];
  const roles = experienceList
    .map((exp) => {
      if (!exp) return null;
      const title = exp.title ? String(exp.title).trim() : '';
      const company = exp.company ? String(exp.company).trim() : '';
      const duration = exp.duration ? String(exp.duration).trim() : '';
      return [title, company && `at ${company}`, duration && `(${duration})`].filter(Boolean).join(' ');
    })
    .filter(Boolean)
    .slice(0, 5);

  if (roles.length === 0 && (parsedData.targetRole || targetRoleFallback)) {
    roles.push(String(parsedData.targetRole || targetRoleFallback).trim());
  }

  const projects = (Array.isArray(parsedData.projects) ? parsedData.projects : [])
    .slice(0, 4)
    .map((p) => ({
      name: String(p?.name || 'Project').trim().slice(0, 80),
      description: String(p?.description || '').trim().slice(0, 180),
      techStack: Array.isArray(p?.techStack) ? p.techStack.slice(0, 6).map((t) => String(t).trim()) : [],
    }));

  const education = (Array.isArray(parsedData.education) ? parsedData.education : [])
    .slice(0, 3)
    .map((e) => ({
      degree: String(e?.degree || '').trim().slice(0, 100),
      institution: String(e?.institution || '').trim().slice(0, 100),
      year: String(e?.year || '').trim().slice(0, 20),
    }));

  let yearsOfExperience = Number(parsedData.yearsOfExperience);
  if (!Number.isFinite(yearsOfExperience) || yearsOfExperience < 0) {
    yearsOfExperience = experienceList.length > 0 ? Math.min(15, experienceList.length) : 0;
  }

  const summaryPayload = {
    skills,
    roles,
    projects,
    education,
    yearsOfExperience,
    summaryText: String(parsedData.summary || '').trim().slice(0, 400),
  };

  let serialized = JSON.stringify(summaryPayload);
  if (serialized.length > MAX_SUMMARY_CHARS) {
    summaryPayload.projects = summaryPayload.projects.slice(0, 2);
    summaryPayload.skills = summaryPayload.skills.slice(0, 12);
    summaryPayload.summaryText = summaryPayload.summaryText.slice(0, 200);
  }

  return summaryPayload;
};

/**
 * Helper: returns the candidate's compact structured resume summary (or null) without throwing.
 */
export const getResumeContext = async (userId, resumeId = null) => {
  try {
    if (!userId && !resumeId) return null;
    let resumeDoc = null;

    if (mongoose.connection.readyState === 1) {
      try {
        if (resumeId && mongoose.Types.ObjectId.isValid(resumeId)) {
          resumeDoc = await Resume.findById(resumeId).select('user structuredSummary parsedData').lean();
        }
        if (!resumeDoc && userId && mongoose.Types.ObjectId.isValid(userId)) {
          resumeDoc = await Resume.findOne({ user: userId })
            .sort({ createdAt: -1 })
            .select('user structuredSummary parsedData')
            .lean();
        }
      } catch (dbErr) {
        console.warn('[getResumeContext DB Notice]', dbErr.message);
      }
    }

    if (!resumeDoc) {
      if (resumeId) {
        resumeDoc = memoryResumes.find(
          (r) => String(r._id) === String(resumeId) || String(r.id) === String(resumeId)
        );
      }
      if (!resumeDoc && userId) {
        resumeDoc = memoryResumes.find((r) => String(r.user) === String(userId));
      }
    }

    if (!resumeDoc) return null;

    if (
      resumeDoc.structuredSummary &&
      (Array.isArray(resumeDoc.structuredSummary.skills) || resumeDoc.structuredSummary.summaryText)
    ) {
      return resumeDoc.structuredSummary;
    }

    if (resumeDoc.parsedData) {
      return buildStructuredResumeSummary(resumeDoc.parsedData);
    }

    return null;
  } catch (err) {
    console.warn('[getResumeContext Safe Fallback]', err.message);
    return null;
  }
};

// @desc Upload & Parse Resume
// @route POST /api/resumes/upload
export const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded. Please upload a PDF or DOCX file.' });
    }

    const fileExt = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    if (!['pdf', 'docx', 'doc'].includes(fileExt)) {
      if (req.file.path) {
        fs.promises.unlink(req.file.path).catch(() => {});
      }
      return res.status(400).json({ message: 'Invalid file type. Only PDF and DOCX documents are allowed.' });
    }

    const fileType = fileExt === 'pdf' ? 'pdf' : 'docx';

    let rawText = '';
    try {
      rawText = await parseResumeFile(req.file.path, fileType);
    } finally {
      if (req.file && req.file.path && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, (unlinkErr) => {
          if (unlinkErr && unlinkErr.code !== 'ENOENT') {
            console.error('[Resume Cleanup Warning] Could not delete temp file:', unlinkErr.message);
          }
        });
      }
    }

    if (!rawText || rawText.trim().length === 0) {
      return res.status(400).json({ message: 'Could not extract text from the document. File may be empty or encrypted.' });
    }

    console.log(`[Resume Upload] Processing "${req.file.originalname}" | Extracted rawText length: ${rawText.length} characters`);

    const prompt = buildResumeParsePrompt(rawText);
    const parsedData = await generateLLMJson(prompt, 'You parse raw resume text into JSON format.');

    // Ensure targetRole is strictly a valid string or null (never invent or silently default)
    if (parsedData.targetRole && typeof parsedData.targetRole === 'string') {
      const cleanRole = parsedData.targetRole.trim();
      if (['null', 'none', 'n/a', 'undefined', 'not detected', 'unknown'].includes(cleanRole.toLowerCase()) || cleanRole.length === 0) {
        parsedData.targetRole = null;
      } else {
        parsedData.targetRole = cleanRole;
      }
    } else {
      parsedData.targetRole = null;
    }

    const structuredSummary = buildStructuredResumeSummary(parsedData, parsedData.targetRole);

    console.log('[Resume Upload] Resulting Parsed Data:', {
      atsScore: parsedData.atsScore,
      targetRole: parsedData.targetRole,
      skillsCount: parsedData.skills?.length || 0,
      source: parsedData._meta?.source || 'unknown'
    });

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not authorized.' });
    }

    let newResume;
    try {
      newResume = await Resume.create({
        user: userId,
        fileName: req.file.originalname,
        fileType,
        rawText,
        structuredSummary,
        parsedData,
      });
    } catch (dbErr) {
      console.log('[Resume DB Notice] Creating mock resume record:', dbErr.message);
      newResume = {
        _id: 'resume-' + Date.now(),
        user: userId,
        fileName: req.file.originalname,
        fileType,
        rawText,
        structuredSummary,
        parsedData,
        createdAt: new Date(),
      };
    }

    if (memoryResumes.length >= 100) {
      memoryResumes.pop();
    }
    memoryResumes.unshift(newResume);

    res.status(201).json({
      message: 'Resume parsed and saved successfully!',
      resume: newResume,
    });
  } catch (error) {
    if (req.file && req.file.path) {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
    console.error('[Resume Upload Error]', error);
    const statusCode = error.statusCode && Number.isInteger(error.statusCode) ? error.statusCode : 500;
    res.status(statusCode).json({ message: error.message || 'Error processing resume file.' });
  }
};

// @desc Get all resumes for user
// @route GET /api/resumes
export const getUserResumes = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not authorized.' });
    }

    let resumes = null;
    if (mongoose.connection.readyState === 1) {
      try {
        resumes = await Resume.find({ user: userId }).sort({ createdAt: -1 }).lean();
      } catch (e) {
        console.log('[Resume DB Notice] User resumes fallback:', e.message);
      }
    }
    if (resumes === null) {
      resumes = memoryResumes.filter((r) => String(r.user) === String(userId));
    }
    res.json(resumes || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Get resume by ID
// @route GET /api/resumes/:id
export const getResumeById = async (req, res) => {
  try {
    let resume = null;
    try {
      resume = await Resume.findById(req.params.id).lean();
    } catch (e) {
      console.log('[Resume DB Notice] Get single resume fallback:', e.message);
    }
    if (!resume) {
      resume = memoryResumes.find(
        (r) => String(r._id) === String(req.params.id) || String(r.id) === String(req.params.id)
      );
    }
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    if (!checkOwnership(resume, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this resume' });
    }
    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Delete a resume by ID with ownership verification
// @route DELETE /api/resumes/:id
export const deleteResume = async (req, res) => {
  try {
    let resume = null;
    try {
      resume = await Resume.findById(req.params.id);
    } catch (e) {
      console.log('[Resume DB Notice] Delete resume fallback:', e.message);
    }

    if (!resume) {
      const idx = memoryResumes.findIndex(
        (r) => String(r._id) === String(req.params.id) || String(r.id) === String(req.params.id)
      );
      if (idx !== -1) {
        if (!checkOwnership(memoryResumes[idx], req.user)) {
          return res.status(403).json({ message: 'Forbidden: You do not have access to delete this resume' });
        }
        memoryResumes.splice(idx, 1);
        return res.json({ message: 'Resume deleted successfully' });
      }
      return res.status(404).json({ message: 'Resume not found' });
    }

    if (!checkOwnership(resume, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to delete this resume' });
    }

    await resume.deleteOne();
    const memIdx = memoryResumes.findIndex((r) => String(r._id) === String(req.params.id));
    if (memIdx !== -1) memoryResumes.splice(memIdx, 1);

    res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('[Resume Delete Error]', error);
    res.status(500).json({ message: error.message || 'Failed to delete resume' });
  }
};
