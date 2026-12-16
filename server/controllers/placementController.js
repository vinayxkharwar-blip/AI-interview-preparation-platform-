import mongoose from 'mongoose';
import PlacementDrive from '../models/PlacementDrive.js';
import Session from '../models/Session.js';
import Resume from '../models/Resume.js';
import Question from '../models/Question.js';
import AptitudeAttempt from '../models/AptitudeAttempt.js';
import { memoryAptitudeAttempts } from '../services/aptitudePYQService.js';
import { checkOwnership } from '../utils/authz.js';
import { generateAptitudeTest, evaluateAptitudeAnswers } from '../services/aptitudeService.js';
import { initializeGDRound, generatePeerResponses, evaluateGDPerformance } from '../services/gdService.js';
import { generateLLMJson } from '../services/llmService.js';
import { buildQuestionGenerationPrompt } from '../prompts/questionPrompts.js';
import User from '../models/User.js';
import { memoryUsers } from './authController.js';
import { sanitizeRole } from '../utils/roleSanitizer.js';
import { selectTechnicalQuestions } from '../services/technicalQuestionService.js';
import { memorySessions, memoryQuestions, memoryAnswers, memoryFeedback } from './sessionController.js';
import { memoryResumes } from './resumeController.js';
import TechnicalQuestion from '../models/TechnicalQuestion.js';
import Answer from '../models/Answer.js';
import Feedback from '../models/Feedback.js';
import { memoryTechnicalQuestions, technicalRoundPassed } from './technicalRoundController.js';
import { getCompanyProfile, normalizeCompanyId } from '../../shared/companyProfiles.js';

// In-memory store fallback when MongoDB Atlas is offline / reconnecting
export const memoryPlacementDrives = [];

/**
 * Helper to find drive by query in DB or memory fallback
 */
export const findDrive = async (filter) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const doc = await PlacementDrive.findOne(filter).sort({ updatedAt: -1, createdAt: -1 });
      if (doc) return doc;
    } catch (e) {
      console.log('[Placement DB Notice] findOne fallback:', e.message);
    }
  }

  // Memory fallback
  return memoryPlacementDrives.find((d) => {
    for (const [key, val] of Object.entries(filter)) {
      if (String(d[key]) !== String(val)) return false;
    }
    return true;
  }) || null;
};

/**
 * Helper to save or update drive in DB and memory
 */
export const saveDrive = async (driveData) => {
  let savedDoc = null;
  if (mongoose.connection.readyState === 1) {
    try {
      if (typeof driveData.save === 'function') {
        savedDoc = await driveData.save();
      } else if (driveData._id && mongoose.Types.ObjectId.isValid(driveData._id)) {
        savedDoc = await PlacementDrive.findByIdAndUpdate(
          driveData._id,
          { $set: driveData },
          { new: true, upsert: true, runValidators: false }
        );
      } else {
        savedDoc = await PlacementDrive.create(driveData);
      }
    } catch (e) {
      console.warn('[Placement DB Error] saveDrive error:', e.message);
      // Fallback: try plain object findByIdAndUpdate if doc.save failed
      if (driveData._id && mongoose.Types.ObjectId.isValid(driveData._id)) {
        try {
          const plainObj = typeof driveData.toObject === 'function' ? driveData.toObject() : driveData;
          savedDoc = await PlacementDrive.findByIdAndUpdate(
            driveData._id,
            { $set: plainObj },
            { new: true, upsert: true, runValidators: false }
          );
        } catch (e2) {
          console.error('[Placement DB Error] saveDrive fallback failed:', e2.message);
        }
      }
    }
  }

  // Update in-memory fallback
  const driveObj = savedDoc
    ? (typeof savedDoc.toObject === 'function' ? savedDoc.toObject() : savedDoc)
    : (typeof driveData.toObject === 'function' ? driveData.toObject() : { ...driveData, updatedAt: new Date() });

  const idx = memoryPlacementDrives.findIndex(
    (d) => String(d._id) === String(driveData._id) || String(d.id) === String(driveData._id)
  );
  if (idx >= 0) {
    memoryPlacementDrives[idx] = driveObj;
  } else {
    memoryPlacementDrives.push(driveObj);
  }

  return savedDoc || driveObj;
};

/**
 * Helper to sync Round 1 Aptitude Test result (from either diagnostic test or company PYQ test)
 * into candidate's active PlacementDrive. Automatically unlocks Round 2 when passed.
 */
export const syncAptitudeResultToDrive = async (userId, {
  score = 0,
  passed = false,
  breakdown = null,
  questions = null,
  feedback = '',
  timeSpentSeconds = 0,
  incrementAttempts = true,
  company = null,
}) => {
  let drive = await findDrive({ user: userId });
  if (!drive) {
    const newDriveId = new mongoose.Types.ObjectId().toString();
    const initialDrive = {
      _id: newDriveId,
      id: newDriveId,
      user: userId,
      targetRole: 'Full Stack Engineer',
      status: 'in_progress',
      currentRound: 1,
      overallScore: 0,
      rounds: {
        round1_aptitude: {
          status: 'unlocked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          score: 0,
          passed: false,
          breakdown: {
            quantitative: { score: 0, total: 5 },
            logical: { score: 0, total: 5 },
            verbal: { score: 0, total: 5 },
          },
          questions: [],
          feedback: '',
          completedAt: null,
        },
        round2_technical: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          sessionId: null,
          score: 0,
          passed: false,
          categoryBreakdown: [],
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
        round3_gd: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          topic: '',
          discussionContext: '',
          transcript: [],
          score: 0,
          passed: false,
          rubrics: {
            clarityAndArticulation: 0,
            problemSolvingAndIdeas: 0,
            collaborationAndListening: 0,
            persuasionAndConfidence: 0,
          },
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
        round4_resume: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          resumeId: null,
          sessionId: null,
          score: 0,
          passed: false,
          categoryBreakdown: [],
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
      },
      finalReport: {
        verdict: 'IN_PROGRESS',
        readinessScore: 0,
        hiringRecommendation: '',
        executiveSummary: '',
        roundSummary: [],
        topStrengths: [],
        areasForImprovement: [],
        generatedAt: null,
      },
    };
    drive = await saveDrive(initialDrive);
  }

  const round1 = drive.rounds.round1_aptitude;
  if (incrementAttempts) {
    round1.attempts = (round1.attempts || 0) + 1;
  }

  // Update score if higher or newly passing
  if (passed || score > (round1.score || 0)) {
    round1.score = score;
  }
  if (breakdown) round1.breakdown = breakdown;
  if (questions && questions.length > 0) round1.questions = questions;
  if (timeSpentSeconds) round1.timeSpentSeconds = Number(timeSpentSeconds) || 0;
  if (feedback) round1.feedback = feedback;

  if (passed) {
    round1.passed = true;
    round1.status = 'completed';
    round1.completedAt = new Date();
    drive.currentRound = Math.max(drive.currentRound || 1, 2);

    // Automatically unlock Round 2 Technical Interview
    if (drive.rounds.round2_technical.status === 'locked') {
      drive.rounds.round2_technical.status = 'unlocked';
    }
  } else {
    // If not passed and not previously passed
    if (!round1.passed) {
      if (round1.attempts >= (round1.maxAttempts || 3)) {
        round1.status = 'failed';
        drive.status = 'failed';
      } else {
        round1.status = 'unlocked'; // Can retry
      }
    }
  }

  return await saveDrive(drive);
};

/**
 * @desc Get the current active placement journey for authenticated user
 * @route GET /api/placement/current
 */
export const getCurrentDrive = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    let drive = await findDrive({ user: userId });

    if (!drive) {
      const newDriveId = new mongoose.Types.ObjectId().toString();
      const initialDrive = {
        _id: newDriveId,
        id: newDriveId,
        user: userId,
        targetRole: req.user.targetRole || 'Full Stack Engineer',
        status: 'in_progress',
        currentRound: 1,
        overallScore: 0,
        rounds: {
          round1_aptitude: {
            status: 'unlocked',
            attempts: 0,
            maxAttempts: 3,
            passThreshold: 60,
            score: 0,
            passed: false,
            breakdown: {
              quantitative: { score: 0, total: 5 },
              logical: { score: 0, total: 5 },
              verbal: { score: 0, total: 5 },
            },
            questions: [],
            feedback: '',
            completedAt: null,
          },
          round2_technical: {
            status: 'locked',
            attempts: 0,
            maxAttempts: 3,
            passThreshold: 60,
            sessionId: null,
            score: 0,
            passed: false,
            categoryBreakdown: [],
            feedback: { strengths: [], weaknesses: [], summary: '' },
            completedAt: null,
          },
          round3_gd: {
            status: 'locked',
            attempts: 0,
            maxAttempts: 3,
            passThreshold: 60,
            topic: '',
            discussionContext: '',
            transcript: [],
            score: 0,
            passed: false,
            rubrics: {
              clarityAndArticulation: 0,
              problemSolvingAndIdeas: 0,
              collaborationAndListening: 0,
              persuasionAndConfidence: 0,
            },
            feedback: { strengths: [], weaknesses: [], summary: '' },
            completedAt: null,
          },
          round4_resume: {
            status: 'locked',
            attempts: 0,
            maxAttempts: 3,
            passThreshold: 60,
            resumeId: null,
            sessionId: null,
            score: 0,
            passed: false,
            categoryBreakdown: [],
            feedback: { strengths: [], weaknesses: [], summary: '' },
            completedAt: null,
          },
        },
        finalReport: {
          verdict: 'IN_PROGRESS',
          readinessScore: 0,
          hiringRecommendation: '',
          executiveSummary: '',
          roundSummary: [],
          topStrengths: [],
          areasForImprovement: [],
          generatedAt: null,
        },
      };

      drive = await saveDrive(initialDrive);
    }

    // Progression auto-reconciliation and self-healing:
    let needsSave = false;

    // Check if candidate passed an AptitudeAttempt in DB (e.g., Company PYQ Test)
    if (!drive.rounds.round1_aptitude.passed) {
      let passedAttempt = null;
      if (mongoose.connection.readyState === 1) {
        try {
          passedAttempt = await AptitudeAttempt.findOne({
            user: userId,
            passed: true,
            percentage: { $gte: 60 },
          }).sort({ percentage: -1, createdAt: -1 });
        } catch (e) {
          console.log('[Placement DB Notice] AptitudeAttempt check fallback:', e.message);
        }
      }
      if (!passedAttempt) {
        passedAttempt = memoryAptitudeAttempts.find(
          (a) => String(a.user) === String(userId) && a.passed && (a.percentage >= 60)
        );
      }

      if (passedAttempt) {
        drive.rounds.round1_aptitude.passed = true;
        drive.rounds.round1_aptitude.status = 'completed';
        drive.rounds.round1_aptitude.score = Math.max(
          drive.rounds.round1_aptitude.score || 0,
          Math.round(passedAttempt.percentage)
        );
        drive.rounds.round1_aptitude.attempts = Math.max(
          drive.rounds.round1_aptitude.attempts || 1,
          1
        );
        drive.rounds.round1_aptitude.feedback = `Cleared benchmark with ${Math.round(
          passedAttempt.percentage
        )}% on ${passedAttempt.company || 'Placement'} Aptitude Test.`;
        if (drive.rounds.round2_technical.status === 'locked') {
          drive.rounds.round2_technical.status = 'unlocked';
        }
        drive.currentRound = Math.max(drive.currentRound || 1, 2);
        needsSave = true;
      }
    }

    // Auto-reconcile Round 2 Technical Interview from linked session
    if (!drive.rounds.round2_technical.passed && drive.rounds.round2_technical.sessionId) {
      const sessId2 = drive.rounds.round2_technical.sessionId;
      let sess2 = null;
      if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(sessId2)) {
        try {
          sess2 = await Session.findById(sessId2);
        } catch (e) {}
      }
      if (!sess2) {
        sess2 = memorySessions.find((s) => String(s._id) === String(sessId2) || String(s.id) === String(sessId2));
      }
      if (sess2 && sess2.status === 'completed' && sess2.evaluationStatus !== 'FAILED') {
        let s2Score = Number(sess2.overallScore) || 0;
        if (s2Score <= 10 && s2Score > 0) s2Score = Math.round(s2Score * 10);
        if (s2Score >= (drive.rounds.round2_technical.passThreshold || 60)) {
          drive.rounds.round2_technical.passed = true;
          drive.rounds.round2_technical.evaluationStatus = 'COMPLETED';
          drive.rounds.round2_technical.evaluationSource = 'openai';
          drive.rounds.round2_technical.status = 'completed';
          drive.rounds.round2_technical.score = s2Score;
          drive.rounds.round2_technical.categoryBreakdown = sess2.categoryBreakdown || [];
          drive.rounds.round2_technical.completedAt = sess2.updatedAt || new Date();
          if (drive.rounds.round3_gd.status === 'locked') {
            drive.rounds.round3_gd.status = 'unlocked';
          }
          drive.currentRound = Math.max(drive.currentRound || 1, 3);
          needsSave = true;
        }
      }
    }

    // Auto-reconcile Round 4 Resume-Based Interview from linked session
    if (!drive.rounds.round4_resume.passed && drive.rounds.round4_resume.sessionId) {
      const sessId4 = drive.rounds.round4_resume.sessionId;
      let sess4 = null;
      if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(sessId4)) {
        try {
          sess4 = await Session.findById(sessId4);
        } catch (e) {}
      }
      if (!sess4) {
        sess4 = memorySessions.find((s) => String(s._id) === String(sessId4) || String(s.id) === String(sessId4));
      }
      if (sess4 && sess4.status === 'completed' && sess4.evaluationStatus !== 'FAILED') {
        let s4Score = Number(sess4.overallScore) || 0;
        if (s4Score <= 10 && s4Score > 0) s4Score = Math.round(s4Score * 10);
        if (s4Score >= (drive.rounds.round4_resume.passThreshold || 60)) {
          drive.rounds.round4_resume.passed = true;
          drive.rounds.round4_resume.evaluationStatus = 'COMPLETED';
          drive.rounds.round4_resume.evaluationSource = 'openai';
          drive.rounds.round4_resume.status = 'completed';
          drive.rounds.round4_resume.score = s4Score;
          drive.rounds.round4_resume.categoryBreakdown = sess4.categoryBreakdown || [];
          drive.rounds.round4_resume.completedAt = sess4.updatedAt || new Date();
          drive.currentRound = 5;
          drive.status = 'completed';
          await generateFinalReportHelper(drive);
          needsSave = true;
        }
      }
    }

    // Ensure Round 2 is unlocked if Round 1 is passed
    if (drive.rounds.round1_aptitude.passed) {
      if (drive.rounds.round2_technical.status === 'locked') {
        drive.rounds.round2_technical.status = 'unlocked';
        drive.currentRound = Math.max(drive.currentRound || 1, 2);
        needsSave = true;
      }
    }

    // Ensure Round 3 is unlocked if Round 2 is passed
    if (drive.rounds.round2_technical.passed) {
      if (drive.rounds.round3_gd.status === 'locked') {
        drive.rounds.round3_gd.status = 'unlocked';
        drive.currentRound = Math.max(drive.currentRound || 1, 3);
        needsSave = true;
      }
    }

    // Ensure Round 4 is unlocked if Round 3 is passed
    if (drive.rounds.round3_gd.passed) {
      if (drive.rounds.round4_resume.status === 'locked') {
        drive.rounds.round4_resume.status = 'unlocked';
        drive.currentRound = Math.max(drive.currentRound || 1, 4);
        needsSave = true;
      }
    }

    if (needsSave) {
      drive = await saveDrive(drive);
    }

    res.json({ drive });
  } catch (error) {
    console.error('[Placement getCurrentDrive Error]', error);
    res.status(500).json({ message: error.message || 'Failed to fetch placement drive' });
  }
};

/**
 * @desc Start fresh or reset placement journey
 * @route POST /api/placement/start
 */
export const startDrive = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { targetRole } = req.body;
    const roleToUse = sanitizeRole(targetRole || req.user.targetRole || 'Full Stack Engineer');

    const newDriveId = new mongoose.Types.ObjectId().toString();
    const driveDoc = {
      _id: newDriveId,
      id: newDriveId,
      user: userId,
      targetRole: roleToUse,
      status: 'in_progress',
      currentRound: 1,
      overallScore: 0,
      rounds: {
        round1_aptitude: {
          status: 'unlocked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          score: 0,
          passed: false,
          breakdown: {
            quantitative: { score: 0, total: 5 },
            logical: { score: 0, total: 5 },
            verbal: { score: 0, total: 5 },
          },
          questions: [],
          feedback: '',
          completedAt: null,
        },
        round2_technical: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          sessionId: null,
          score: 0,
          passed: false,
          categoryBreakdown: [],
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
        round3_gd: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          topic: '',
          discussionContext: '',
          transcript: [],
          score: 0,
          passed: false,
          rubrics: {
            clarityAndArticulation: 0,
            problemSolvingAndIdeas: 0,
            collaborationAndListening: 0,
            persuasionAndConfidence: 0,
          },
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
        round4_resume: {
          status: 'locked',
          attempts: 0,
          maxAttempts: 3,
          passThreshold: 60,
          resumeId: null,
          sessionId: null,
          score: 0,
          passed: false,
          categoryBreakdown: [],
          feedback: { strengths: [], weaknesses: [], summary: '' },
          completedAt: null,
        },
      },
      finalReport: {
        verdict: 'IN_PROGRESS',
        readinessScore: 0,
        hiringRecommendation: '',
        executiveSummary: '',
        roundSummary: [],
        topStrengths: [],
        areasForImprovement: [],
        generatedAt: null,
      },
    };

    const drive = await saveDrive(driveDoc);
    res.status(201).json({ drive });
  } catch (error) {
    console.error('[Placement startDrive Error]', error);
    res.status(500).json({ message: error.message || 'Failed to start placement drive' });
  }
};

/**
 * @desc Update target engineering role for the active placement drive and user profile
 * @route PATCH /api/placement/role
 */
export const updateDriveRole = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { targetRole } = req.body;

    if (!targetRole || typeof targetRole !== 'string' || !targetRole.trim()) {
      return res.status(400).json({ message: 'Target role is required and cannot be empty.' });
    }

    if (targetRole.trim().length > 100) {
      return res.status(400).json({ message: 'Target role must not exceed 100 characters.' });
    }

    const cleanRole = sanitizeRole(targetRole);

    let drive = await findDrive({ user: userId });
    if (drive) {
      drive.targetRole = cleanRole;
      await saveDrive(drive);
    }

    if (mongoose.connection.readyState === 1) {
      try {
        await User.findByIdAndUpdate(userId, { targetRole: cleanRole });
      } catch (e) {}
    }
    const memUser = memoryUsers.find((u) => String(u._id) === String(userId) || String(u.id) === String(userId));
    if (memUser) {
      memUser.targetRole = cleanRole;
    }

    res.json({
      success: true,
      message: 'Target role updated successfully.',
      targetRole: cleanRole,
      drive,
    });
  } catch (error) {
    console.error('[Placement updateDriveRole Error]', error);
    res.status(500).json({ message: error.message || 'Failed to update target role' });
  }
};

/**
 * @desc Get drive by ID with ownership verification
 * @route GET /api/placement/:id
 */
export const getDriveById = async (req, res) => {
  try {
    const { id } = req.params;
    let drive = null;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      try {
        drive = await PlacementDrive.findById(id);
      } catch (e) {
        console.log('[Placement DB Notice] getById fallback:', e.message);
      }
    }

    if (!drive) {
      drive = memoryPlacementDrives.find((d) => String(d._id) === String(id) || String(d.id) === String(id));
    }

    if (!drive) {
      return res.status(404).json({ message: 'Placement drive journey not found' });
    }

    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this placement drive' });
    }

    res.json({ drive });
  } catch (error) {
    console.error('[Placement getDriveById Error]', error);
    res.status(500).json({ message: error.message || 'Failed to fetch drive' });
  }
};

// =========================================================================
// ROUND 1: APTITUDE TEST
// =========================================================================

/**
 * @desc Start Aptitude Test attempt (generates questions sanitized for client)
 * @route POST /api/placement/:id/aptitude/start
 */
export const startAptitudeTest = async (req, res) => {
  try {
    const { id } = req.params;
    const mode = req.body?.mode === 'practice' ? 'practice' : 'official';
    const drive = await findDrive({ _id: id });

    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round1 = drive.rounds.round1_aptitude;

    // Official attempt limit check only applies to official mode
    if (mode === 'official' && round1.attempts >= round1.maxAttempts && !round1.passed) {
      return res.status(400).json({
        message: `Maximum retry limit of ${round1.maxAttempts} attempts reached for Aptitude Test. You may restart the Placement Drive or continue in Practice mode.`,
      });
    }

    // Generate randomized 15-question test
    const { fullQuestions, clientQuestions } = generateAptitudeTest();
    const formattedQuestions = fullQuestions.map((q) => ({
      questionId: q.id,
      section: q.section,
      questionText: q.questionText,
      options: q.options,
      correctOption: q.correctOption,
      explanation: q.explanation,
      userSelectedOption: null,
      isCorrect: false,
    }));

    if (mode === 'practice') {
      drive.practiceSession = drive.practiceSession || {};
      drive.practiceSession.round1_aptitude = {
        questions: formattedQuestions,
        startedAt: new Date(),
      };
    } else {
      round1.mode = 'official';
      round1.status = 'in_progress';
      round1.questions = formattedQuestions;
    }

    await saveDrive(drive);

    res.json({
      message: mode === 'practice' ? 'Practice aptitude test started successfully' : 'Aptitude test started successfully',
      mode,
      currentAttempt: round1.attempts + 1,
      maxAttempts: round1.maxAttempts,
      durationMinutes: 15,
      questions: clientQuestions,
    });
  } catch (error) {
    console.error('[startAptitudeTest Error]', error);
    res.status(500).json({ message: error.message || 'Failed to start aptitude test' });
  }
};

/**
 * @desc Submit Aptitude Test answers, score server-side, unlock Round 2 if official & passed
 * @route POST /api/placement/:id/aptitude/submit
 */
export const submitAptitudeTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { answers = {}, timeSpentSeconds = 0, mode: rawMode } = req.body;
    const mode = rawMode === 'practice' ? 'practice' : 'official';

    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round1 = drive.rounds.round1_aptitude;

    if (mode === 'practice') {
      const practiceQuestions = drive.practiceSession?.round1_aptitude?.questions || [];
      if (practiceQuestions.length === 0) {
        return res.status(400).json({ message: 'No active practice aptitude test found. Please start practice again.' });
      }

      const evaluation = evaluateAptitudeAnswers(practiceQuestions, answers);
      drive.practiceResults = drive.practiceResults || {};
      if (!Array.isArray(drive.practiceResults.round1_aptitude)) {
        drive.practiceResults.round1_aptitude = [];
      }
      drive.practiceResults.round1_aptitude.push({
        mode: 'practice',
        score: evaluation.score,
        totalCorrect: evaluation.totalCorrect,
        totalQuestions: evaluation.totalQuestions,
        completedAt: new Date(),
      });

      const savedDrive = await saveDrive(drive);
      return res.json({
        message: 'Practice aptitude test evaluated.',
        mode: 'practice',
        result: {
          mode: 'practice',
          score: evaluation.score,
          passed: null,
          passThreshold: round1.passThreshold,
          totalCorrect: evaluation.totalCorrect,
          totalQuestions: evaluation.totalQuestions,
          breakdown: evaluation.breakdown,
          feedback: evaluation.feedback,
          questions: evaluation.questions,
        },
        drive: savedDrive,
      });
    }

    // Concurrency guard: reject if already completed in official mode
    if (round1.status === 'completed' && round1.passed) {
      return res.status(400).json({ message: 'Aptitude test has already been passed.' });
    }
    if (round1.attempts >= round1.maxAttempts && !round1.passed) {
      return res.status(400).json({ message: `Maximum retry limit of ${round1.maxAttempts} official attempts reached.` });
    }

    const fullQuestions = round1.questions || [];
    if (fullQuestions.length === 0) {
      return res.status(400).json({ message: 'No active aptitude test found. Please start the test first.' });
    }

    // Evaluate answers server-side
    const evaluation = evaluateAptitudeAnswers(fullQuestions, answers);

    round1.mode = 'official';
    round1.attempts += 1;
    round1.score = evaluation.score;
    round1.passed = evaluation.passed;
    round1.breakdown = evaluation.breakdown;
    round1.questions = evaluation.questions;
    round1.feedback = evaluation.feedback;
    round1.timeSpentSeconds = Number(timeSpentSeconds) || 0;
    round1.completedAt = new Date();

    if (evaluation.passed) {
      round1.status = 'completed';
      drive.currentRound = Math.max(drive.currentRound || 1, 2);
      // Automatically unlock Round 2
      if (drive.rounds.round2_technical.status === 'locked') {
        drive.rounds.round2_technical.status = 'unlocked';
      }
    } else {
      if (round1.attempts >= round1.maxAttempts) {
        round1.status = 'failed';
        drive.status = 'failed';
      } else {
        round1.status = 'unlocked'; // Can retry
      }
    }

    const savedDrive = await saveDrive(drive);

    res.json({
      message: evaluation.passed ? 'Congratulations! You passed the Aptitude Test.' : 'Aptitude test not cleared.',
      mode: 'official',
      result: {
        mode: 'official',
        score: evaluation.score,
        passed: evaluation.passed,
        passThreshold: round1.passThreshold,
        totalCorrect: evaluation.totalCorrect,
        totalQuestions: evaluation.totalQuestions,
        breakdown: evaluation.breakdown,
        attempts: round1.attempts,
        maxAttempts: round1.maxAttempts,
        feedback: evaluation.feedback,
        questions: evaluation.questions,
      },
      drive: savedDrive,
    });
  } catch (error) {
    console.error('[submitAptitudeTest Error]', error);
    res.status(500).json({ message: error.message || 'Failed to submit aptitude test' });
  }
};

// =========================================================================
// ROUND 2: TECHNICAL INTERVIEW INTEGRATION
// =========================================================================

/**
 * @desc Start Round 2 Technical Interview (reuses existing interview engine)
 * @route POST /api/placement/:id/technical/start
 */
export const startTechnicalRound = async (req, res) => {
  try {
    const { id } = req.params;
    const { difficulty = 'mid', companyId: rawCompanyId, mode: rawMode } = req.body || {};
    const mode = rawMode === 'practice' ? 'practice' : 'official';

    if (rawCompanyId !== undefined && rawCompanyId !== null && typeof rawCompanyId !== 'string') {
      return res.status(400).json({ message: 'companyId must be a string when provided.' });
    }

    const validatedCompanyId = normalizeCompanyId(rawCompanyId);
    const companyProfile = getCompanyProfile(validatedCompanyId);

    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round2 = drive.rounds.round2_technical;

    // SERVER-SIDE ROUND UNLOCK & ATTEMPT CHECK: applies strictly to official mode
    if (mode === 'official') {
      if (!drive.rounds.round1_aptitude.passed) {
        return res.status(400).json({
          message: 'Round 1 (Aptitude Test) must be successfully passed before unlocking Round 2 (Technical Interview).',
        });
      }

      if (round2.attempts >= round2.maxAttempts && !round2.passed) {
        return res.status(400).json({
          message: `Maximum retry limit of ${round2.maxAttempts} official attempts reached for Technical Interview. Practice mode remains available.`,
        });
      }
    }

    const targetRole = drive.targetRole || req.user.targetRole || 'Full Stack Engineer';
    const sessionId = new mongoose.Types.ObjectId().toString();
    const userId = req.user._id || req.user.id;
    const expectedTotalQuestions = companyProfile.codingCount + companyProfile.conceptCount;

    // 1. Create linked Session record with explicit validated companyId & mode
    let session = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await Session.create({
          _id: sessionId,
          user: userId,
          targetRole,
          interviewType: 'technical',
          difficulty,
          totalQuestions: expectedTotalQuestions,
          status: 'in_progress',
          focusTopic: `${companyProfile.name} Technical Coding Assessment`,
          companyId: companyProfile.id,
          mode,
          technicalPassed: false,
        });
      } catch (e) {
        console.log('[Technical Session DB Notice]', e.message);
      }
    }

    if (!session) {
      session = {
        _id: sessionId,
        id: sessionId,
        user: userId,
        targetRole,
        interviewType: 'technical',
        difficulty,
        totalQuestions: expectedTotalQuestions,
        status: 'in_progress',
        focusTopic: `${companyProfile.name} Technical Coding Assessment`,
        companyId: companyProfile.id,
        mode,
        technicalPassed: false,
        createdAt: new Date(),
      };
    }
    memorySessions.push(session);

    // Update official drive slot ONLY for official attempts
    if (mode === 'official') {
      round2.mode = 'official';
      round2.sessionId = sessionId;
      round2.status = 'in_progress';
      await saveDrive(drive);
    }

    res.json({
      message: mode === 'practice' ? 'Practice technical round session initialized' : 'Technical round session initialized',
      mode,
      sessionId,
      companyId: companyProfile.id,
      companyProfile,
      session,
      questions: [],
      drive,
    });
  } catch (error) {
    console.error('[startTechnicalRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to start technical round' });
  }
};

/**
 * @desc Sync completed interview session score with Round 2 Technical assessment
 * @route POST /api/placement/:id/technical/sync
 */
export const syncTechnicalRound = async (req, res) => {
  try {
    const { id } = req.params;
    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round2 = drive.rounds.round2_technical;
    if (!round2.sessionId) {
      return res.status(400).json({ message: 'No linked technical session found. Start Round 2 first.' });
    }

    // Lookup session
    let session = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await Session.findById(round2.sessionId);
      } catch (e) {}
    }
    if (!session) {
      session = memorySessions.find((s) => String(s._id) === String(round2.sessionId) || String(s.id) === String(round2.sessionId));
    }

    if (!session) {
      return res.status(404).json({ message: 'Linked technical interview session not found.' });
    }

    if (session.mode === 'practice') {
      return res.status(400).json({
        message: 'Practice sessions are stored separately and cannot be synced as official Round 2 attempts.',
      });
    }

    if (round2.attempts >= round2.maxAttempts && !round2.passed) {
      return res.status(400).json({
        message: `Maximum retry limit of ${round2.maxAttempts} official attempts reached for Round 2.`,
      });
    }

    if (session.evaluationStatus === 'FAILED') {
      round2.evaluationStatus = 'FAILED';
      round2.passed = false;
      await saveDrive(drive);
      return res.status(422).json({
        message: 'Linked technical interview session contains failed AI evaluations. Please retry evaluation before syncing with Placement Drive.',
        evaluationStatus: 'FAILED',
        drive,
      });
    }

    // Check if this is a coding-based TechnicalQuestion session
    let techQuestions = [];
    let techAnswers = [];
    let techFeedbacks = [];
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(round2.sessionId)) {
      try {
        techQuestions = await TechnicalQuestion.find({ session: round2.sessionId }).lean();
        if (techQuestions.length > 0) {
          techAnswers = await Answer.find({ session: round2.sessionId }).lean();
          techFeedbacks = await Feedback.find({ session: round2.sessionId }).lean();
        }
      } catch (e) {}
    }
    if (techQuestions.length === 0) {
      techQuestions = memoryTechnicalQuestions.filter((q) => String(q.session) === String(round2.sessionId));
      if (techQuestions.length > 0) {
        techAnswers = memoryAnswers.filter((a) => String(a.session) === String(round2.sessionId));
        techFeedbacks = memoryFeedback.filter((f) => String(f.session) === String(round2.sessionId));
      }
    }

    let score = Number(session.overallScore) || 0;
    let passed = false;

    if (techQuestions.length > 0) {
      const profile = getCompanyProfile(session.companyId);
      const codingIds = new Set(techQuestions.filter((q) => q.type === 'coding').map((q) => String(q._id)));
      const submittedCoding = new Set(
        techAnswers.map((a) => String(a.question)).filter((qId) => codingIds.has(qId))
      );

      const latestByQuestion = new Map();
      const ansById = new Map(techAnswers.map((a) => [String(a._id), a]));
      for (const fb of techFeedbacks) {
        const a = ansById.get(String(fb.answer));
        if (a) latestByQuestion.set(String(a.question), fb);
      }
      const scores = Array.from(latestByQuestion.values()).map((f) => Number(f.score) || 0);
      const avgScore = scores.length > 0
        ? Number((scores.reduce((s, n) => s + n, 0) / scores.length).toFixed(1))
        : Number(session.overallScore) || 0;

      passed = technicalRoundPassed(session, {
        averageScore: avgScore,
        codingSubmittedCount: submittedCoding.size,
        codingCount: profile.codingCount,
      });
      score = Math.round(avgScore * 10);
    } else {
      if (score <= 10 && score > 0) {
        score = Math.round(score * 10);
      }
      passed = score >= round2.passThreshold;
    }

    round2.mode = 'official';
    round2.attempts += 1;
    round2.score = score;
    round2.passed = passed;
    round2.evaluationStatus = 'COMPLETED';
    round2.evaluationSource = 'openai';
    round2.categoryBreakdown = session.categoryBreakdown || [];
    round2.completedAt = new Date();

    if (passed) {
      round2.status = 'completed';
      drive.currentRound = 3;
      if (drive.rounds.round3_gd.status === 'locked') {
        drive.rounds.round3_gd.status = 'unlocked';
      }
    } else {
      if (round2.attempts >= round2.maxAttempts) {
        round2.status = 'failed';
        drive.status = 'failed';
      } else {
        round2.status = 'unlocked';
      }
    }

    await saveDrive(drive);

    res.json({
      message: passed ? 'Technical Interview passed!' : 'Technical Interview did not meet 60% cutoff.',
      passed,
      score,
      drive,
    });
  } catch (error) {
    console.error('[syncTechnicalRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to sync technical round' });
  }
};

// =========================================================================
// ROUND 3: GROUP DISCUSSION (GD) SIMULATION
// =========================================================================

/**
 * @desc Start Round 3 Group Discussion simulation
 * @route POST /api/placement/:id/gd/start
 */
export const startGDRound = async (req, res) => {
  try {
    const { id } = req.params;
    const { topicIndex = 0, mode: rawMode } = req.body || {};
    const mode = rawMode === 'practice' ? 'practice' : 'official';

    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round3 = drive.rounds.round3_gd;

    // SERVER-SIDE UNLOCK & ATTEMPT CHECK: applies strictly to official mode
    if (mode === 'official') {
      if (!drive.rounds.round2_technical.passed) {
        return res.status(400).json({
          message: 'Round 2 (Technical Interview) must be successfully passed before unlocking Round 3 (Group Discussion).',
        });
      }

      if (round3.attempts >= round3.maxAttempts && !round3.passed) {
        return res.status(400).json({
          message: `Maximum retry limit of ${round3.maxAttempts} attempts reached for Group Discussion.`,
        });
      }
    }

    const initialGD = initializeGDRound(topicIndex);

    if (mode === 'practice') {
      drive.practiceSession = drive.practiceSession || {};
      drive.practiceSession.round3_gd = {
        topic: initialGD.topic,
        discussionContext: initialGD.discussionContext,
        transcript: initialGD.transcript,
      };
    } else {
      round3.mode = 'official';
      round3.status = 'in_progress';
      round3.topic = initialGD.topic;
      round3.discussionContext = initialGD.discussionContext;
      round3.transcript = initialGD.transcript;
    }

    await saveDrive(drive);

    res.json({
      message: mode === 'practice' ? 'Practice group discussion initiated' : 'Group discussion initiated',
      mode,
      topic: initialGD.topic,
      discussionContext: initialGD.discussionContext,
      transcript: initialGD.transcript,
      drive,
    });
  } catch (error) {
    console.error('[startGDRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to start GD round' });
  }
};

/**
 * @desc Add candidate message and generate AI peer responses
 * @route POST /api/placement/:id/gd/message
 */
export const sendGDMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, mode: rawMode } = req.body || {};
    const mode = rawMode === 'practice' ? 'practice' : 'official';

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message text is required.' });
    }

    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    let gdState = drive.rounds.round3_gd;
    if (mode === 'practice') {
      drive.practiceSession = drive.practiceSession || {};
      if (!drive.practiceSession.round3_gd) {
        drive.practiceSession.round3_gd = { topic: '', discussionContext: '', transcript: [] };
      }
      gdState = drive.practiceSession.round3_gd;
    }

    const candidateMsg = {
      speaker: `${req.user.name || 'Candidate'} (You)`,
      role: 'candidate',
      text: message.trim(),
      timestamp: new Date(),
    };

    gdState.transcript.push(candidateMsg);

    // Generate AI peer and moderator responses
    const peerResponses = await generatePeerResponses(
      candidateMsg.text,
      gdState.transcript,
      gdState.topic
    );

    peerResponses.forEach((m) => gdState.transcript.push(m));
    await saveDrive(drive);

    res.json({
      mode,
      candidateMessage: candidateMsg,
      peerResponses,
      transcript: gdState.transcript,
    });
  } catch (error) {
    console.error('[sendGDMessage Error]', error);
    res.status(500).json({ message: error.message || 'Failed to post GD message' });
  }
};

/**
 * @desc Complete & evaluate Group Discussion performance across rubrics
 * @route POST /api/placement/:id/gd/evaluate
 */
export const evaluateGDRound = async (req, res) => {
  try {
    const { id } = req.params;
    const mode = req.body?.mode === 'practice' ? 'practice' : 'official';
    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    if (mode === 'practice') {
      const practiceGD = drive.practiceSession?.round3_gd || { topic: '', transcript: [] };
      const evaluation = await evaluateGDPerformance(practiceGD.transcript, practiceGD.topic);

      if (evaluation.evaluationStatus === 'FAILED') {
        return res.status(422).json({
          message: 'AI evaluation service temporarily unavailable for practice Group Discussion. Please try again.',
          evaluationStatus: 'FAILED',
          mode: 'practice',
          evaluation: { ...evaluation, mode: 'practice' },
          drive,
        });
      }

      drive.practiceResults = drive.practiceResults || {};
      if (!Array.isArray(drive.practiceResults.round3_gd)) {
        drive.practiceResults.round3_gd = [];
      }
      drive.practiceResults.round3_gd.push({
        mode: 'practice',
        topic: practiceGD.topic || '',
        score: evaluation.score,
        rubrics: evaluation.rubrics,
        completedAt: new Date(),
      });

      await saveDrive(drive);

      return res.json({
        message: 'Practice Group Discussion evaluated!',
        mode: 'practice',
        evaluation: { ...evaluation, mode: 'practice', passed: null },
        drive,
      });
    }

    const round3 = drive.rounds.round3_gd;
    const evaluation = await evaluateGDPerformance(round3.transcript, round3.topic);

    if (evaluation.evaluationStatus === 'FAILED') {
      round3.passed = false;
      round3.evaluationStatus = 'FAILED';
      round3.evaluationSource = evaluation.evaluationSource || 'heuristic';
      round3.evaluationError = evaluation.evaluationError || 'AI evaluation service temporarily unavailable';
      round3.status = 'in_progress';
      round3.feedback = evaluation.feedback;
      await saveDrive(drive);
      return res.status(422).json({
        message: 'AI evaluation service temporarily unavailable. Group Discussion cannot be verified or passed without genuine AI evaluation. Please use the retry endpoint.',
        evaluationStatus: 'FAILED',
        evaluation,
        drive,
      });
    }

    round3.mode = 'official';
    round3.attempts += 1;
    round3.score = evaluation.score;
    round3.passed = evaluation.passed;
    round3.evaluationStatus = 'COMPLETED';
    round3.evaluationSource = 'openai';
    round3.evaluationError = '';
    round3.rubrics = evaluation.rubrics;
    round3.feedback = evaluation.feedback;
    round3.completedAt = new Date();

    if (evaluation.passed) {
      round3.status = 'completed';
      drive.currentRound = 4;
      if (drive.rounds.round4_resume.status === 'locked') {
        drive.rounds.round4_resume.status = 'unlocked';
      }
    } else {
      if (round3.attempts >= round3.maxAttempts) {
        round3.status = 'failed';
        drive.status = 'failed';
      } else {
        round3.status = 'unlocked';
      }
    }

    await saveDrive(drive);

    res.json({
      message: evaluation.passed ? 'Group Discussion passed!' : 'Group Discussion communication cutoff not met.',
      evaluation,
      drive,
    });
  } catch (error) {
    console.error('[evaluateGDRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to evaluate GD' });
  }
};

/**
 * @desc Retry failed AI evaluation for Round 3 Group Discussion
 * @route POST /api/placement/:id/gd/retry
 */
export const retryGDRound = async (req, res) => {
  try {
    const { id } = req.params;
    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round3 = drive.rounds.round3_gd;
    const evaluation = await evaluateGDPerformance(round3.transcript, round3.topic);

    if (evaluation.evaluationStatus === 'FAILED') {
      round3.evaluationStatus = 'FAILED';
      round3.evaluationError = evaluation.evaluationError || 'AI evaluation service still unavailable';
      await saveDrive(drive);
      return res.status(422).json({
        message: 'AI evaluation service is still unreachable. Please retry in a few moments.',
        evaluationStatus: 'FAILED',
        evaluation,
        drive,
      });
    }

    round3.score = evaluation.score;
    round3.passed = evaluation.passed;
    round3.evaluationStatus = 'COMPLETED';
    round3.evaluationSource = 'openai';
    round3.evaluationError = '';
    round3.rubrics = evaluation.rubrics;
    round3.feedback = evaluation.feedback;
    round3.completedAt = new Date();

    if (evaluation.passed) {
      round3.status = 'completed';
      drive.currentRound = 4;
      if (drive.rounds.round4_resume.status === 'locked') {
        drive.rounds.round4_resume.status = 'unlocked';
      }
    } else {
      round3.status = round3.attempts >= round3.maxAttempts ? 'failed' : 'unlocked';
    }

    await saveDrive(drive);

    res.json({
      message: evaluation.passed ? 'Group Discussion passed via AI re-evaluation!' : 'Group Discussion communication cutoff not met.',
      evaluationStatus: 'COMPLETED',
      evaluation,
      drive,
    });
  } catch (error) {
    console.error('[evaluateGDRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to evaluate GD' });
  }
};

// =========================================================================
// ROUND 4: RESUME-BASED INTERVIEW INTEGRATION
// =========================================================================

/**
 * @desc Start Round 4 Resume-based interview (extracts candidate projects/skills)
 * @route POST /api/placement/:id/resume-round/start
 */
export const startResumeRound = async (req, res) => {
  try {
    const { id } = req.params;
    const { resumeId, mode: rawMode } = req.body || {};
    const mode = rawMode === 'practice' ? 'practice' : 'official';

    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round4 = drive.rounds.round4_resume;

    // SERVER-SIDE UNLOCK & ATTEMPT CHECK: applies strictly to official mode
    if (mode === 'official') {
      if (!drive.rounds.round3_gd.passed) {
        return res.status(400).json({
          message: 'Round 3 (Group Discussion) must be successfully passed before unlocking Round 4 (Resume-Based Interview).',
        });
      }

      if (round4.attempts >= round4.maxAttempts && !round4.passed) {
        return res.status(400).json({
          message: `Maximum retry limit of ${round4.maxAttempts} attempts reached for Resume-Based Interview.`,
        });
      }
    }

    const userId = req.user._id || req.user.id;

    // Fetch candidate resume
    let targetResume = null;
    if (resumeId && mongoose.Types.ObjectId.isValid(resumeId)) {
      try {
        targetResume = await Resume.findById(resumeId);
      } catch (e) {}
    }
    if (!targetResume) {
      // Find latest resume for user
      if (mongoose.connection.readyState === 1) {
        try {
          targetResume = await Resume.findOne({ user: userId }).sort({ createdAt: -1 });
        } catch (e) {}
      }
    }
    if (!targetResume) {
      targetResume = memoryResumes.find((r) => String(r.user) === String(userId));
    }

    const parsedData = targetResume?.parsedData || {
      skills: ['JavaScript', 'React', 'Node.js', 'Express', 'MongoDB'],
      projects: [{ name: 'Full Stack Web Platform', description: 'Interactive application with REST API' }],
      experience: [{ title: 'Software Engineering Project', company: 'Academic / Internship' }],
    };

    const targetRole = drive.targetRole || targetResume?.parsedData?.targetRole || 'Full Stack Engineer';
    const sessionId = new mongoose.Types.ObjectId().toString();

    // Create session
    let session = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await Session.create({
          _id: sessionId,
          user: userId,
          resume: targetResume?._id || null,
          targetRole,
          interviewType: 'technical',
          difficulty: 'mid',
          totalQuestions: 5,
          status: 'in_progress',
          mode,
          focusTopic: 'Resume Deep Dive: Projects, Architecture & Personal Contributions',
        });
      } catch (e) {
        console.log('[Resume Session DB Notice]', e.message);
      }
    }

    if (!session) {
      session = {
        _id: sessionId,
        id: sessionId,
        user: userId,
        resume: targetResume?._id || null,
        targetRole,
        interviewType: 'technical',
        difficulty: 'mid',
        totalQuestions: 5,
        status: 'in_progress',
        mode,
        focusTopic: 'Resume Deep Dive: Projects, Architecture & Personal Contributions',
        createdAt: new Date(),
      };
    }
    memorySessions.push(session);

    // Generate resume-focused questions
    const projectNames = (parsedData.projects || []).map((p) => p.name).join(', ') || 'your primary engineering project';
    const skillsList = (parsedData.skills || []).slice(0, 8).join(', ') || 'core stack technologies';

    const resumePrompt = `
You are an expert interviewer conducting a Round 4 Resume-Based Final Interview for the role of ${targetRole}.
Candidate's parsed resume projects: ${projectNames}
Candidate's listed skills: ${skillsList}

Generate exactly 5 deep, personalized interview questions probing their listed projects, architecture decisions, trade-offs, and internship/academic achievements.

Format strictly as JSON:
{
  "questions": [
    {
      "questionNumber": 1,
      "questionText": "...",
      "category": "Project Architecture",
      "expectedKeyPoints": ["...", "..."],
      "hints": ["..."]
    }
  ]
}
`;

    let rawQuestions = [];
    try {
      const llmResult = await generateLLMJson(resumePrompt, 'You are an executive hiring interviewer.');
      rawQuestions = Array.isArray(llmResult.questions) ? llmResult.questions : [];
    } catch (llmErr) {
      console.warn('[Resume LLM Warning]', llmErr.message);
    }

    if (!rawQuestions || rawQuestions.length === 0) {
      const primaryProject = parsedData.projects?.[0]?.name || 'your major project';
      rawQuestions = [
        {
          questionNumber: 1,
          questionText: `On your resume, you highlighted "${primaryProject}". Walk me through the architecture and why you selected your tech stack over alternatives.`,
          category: 'Project Architecture',
          expectedKeyPoints: ['System overview', 'Technology selection rationale', 'Personal engineering contribution'],
          hints: ['Detail database schema and data flow.'],
        },
        {
          questionNumber: 2,
          questionText: `What was the most challenging technical obstacle or bug you encountered in "${primaryProject}", and how did you resolve it?`,
          category: 'Problem Solving & Resilience',
          expectedKeyPoints: ['Obstacle diagnosis', 'Root cause', 'Resolution steps & validation'],
          hints: ['Highlight debugging tools or Profiling.'],
        },
        {
          questionNumber: 3,
          questionText: `How did you handle security, authentication, and user data privacy across the projects listed on your resume?`,
          category: 'Security & Quality',
          expectedKeyPoints: ['JWT/Session security', 'Input validation', 'Sanitization & OWASP defense'],
          hints: ['Mention CORS, encryption, and token handling.'],
        },
        {
          questionNumber: 4,
          questionText: `Given your skills in ${skillsList}, how do you evaluate performance bottlenecks when scaling APIs to thousands of concurrent users?`,
          category: 'Scalability & Engineering Depth',
          expectedKeyPoints: ['Query optimization', 'Indexing', 'Caching layer and async workers'],
          hints: ['Use quantitative benchmarks.'],
        },
        {
          questionNumber: 5,
          questionText: 'Looking back at the projects on your resume, if you had to rebuild one from scratch today, what architectural decisions would you change?',
          category: 'Reflection & Engineering Maturity',
          expectedKeyPoints: ['Architectural trade-offs', 'Lessons learned', 'Modern best practices'],
          hints: ['Demonstrate critical thinking and continuous learning.'],
        },
      ];
    }

    const questionsToSave = rawQuestions.map((q, idx) => {
      const qId = new mongoose.Types.ObjectId().toString();
      return {
        _id: qId,
        id: qId,
        session: sessionId,
        questionNumber: q.questionNumber || idx + 1,
        questionText: q.questionText,
        category: q.category || 'Resume Assessment',
        expectedKeyPoints: q.expectedKeyPoints || [],
        hints: q.hints || [],
      };
    });

    if (mongoose.connection.readyState === 1) {
      try {
        await Question.insertMany(questionsToSave);
      } catch (e) {}
    }
    questionsToSave.forEach((q) => memoryQuestions.push(q));

    if (mode === 'official') {
      round4.mode = 'official';
      round4.sessionId = sessionId;
      round4.resumeId = targetResume?._id || null;
      round4.status = 'in_progress';
      await saveDrive(drive);
    }

    res.json({
      message: mode === 'practice' ? 'Practice resume-based interview session initiated' : 'Resume-based interview session initiated',
      mode,
      sessionId,
      session,
      resume: targetResume,
      questions: questionsToSave,
      drive,
    });
  } catch (error) {
    console.error('[startResumeRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to start resume round' });
  }
};

/**
 * @desc Sync completed interview session score with Round 4 Resume assessment
 * @route POST /api/placement/:id/resume-round/sync
 */
export const syncResumeRound = async (req, res) => {
  try {
    const { id } = req.params;
    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    const round4 = drive.rounds.round4_resume;
    if (!round4.sessionId) {
      return res.status(400).json({ message: 'No linked resume interview session found. Start Round 4 first.' });
    }

    let session = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await Session.findById(round4.sessionId);
      } catch (e) {}
    }
    if (!session) {
      session = memorySessions.find((s) => String(s._id) === String(round4.sessionId) || String(s.id) === String(round4.sessionId));
    }

    if (!session) {
      return res.status(404).json({ message: 'Linked resume session not found.' });
    }

    if (session.mode === 'practice') {
      return res.status(400).json({
        message: 'Practice sessions are stored separately and cannot be synced as official Round 4 attempts.',
      });
    }

    if (session.evaluationStatus === 'FAILED') {
      round4.evaluationStatus = 'FAILED';
      round4.passed = false;
      await saveDrive(drive);
      return res.status(422).json({
        message: 'Linked resume interview session contains failed AI evaluations. Please retry evaluation before syncing with Placement Drive.',
        evaluationStatus: 'FAILED',
        drive,
      });
    }

    let score = Number(session.overallScore) || 0;
    if (score <= 10 && score > 0) {
      score = Math.round(score * 10);
    }

    if (round4.attempts >= round4.maxAttempts && !round4.passed) {
      return res.status(400).json({
        message: `Maximum retry limit of ${round4.maxAttempts} official attempts reached for Resume-Based Interview.`,
      });
    }

    const passed = score >= round4.passThreshold;
    round4.mode = 'official';
    round4.attempts += 1;
    round4.score = score;
    round4.passed = passed;
    round4.evaluationStatus = 'COMPLETED';
    round4.evaluationSource = 'openai';
    round4.categoryBreakdown = session.categoryBreakdown || [];
    round4.completedAt = new Date();

    if (passed) {
      round4.status = 'completed';
      drive.currentRound = 5;
      drive.status = 'completed';

      // Compute final 4-round report
      await generateFinalReportHelper(drive);
    } else {
      if (round4.attempts >= round4.maxAttempts) {
        round4.status = 'failed';
        drive.status = 'failed';
      } else {
        round4.status = 'unlocked';
      }
    }

    await saveDrive(drive);

    res.json({
      message: passed ? 'Resume-Based Interview cleared!' : 'Resume Interview did not meet cutoff.',
      passed,
      score,
      drive,
    });
  } catch (error) {
    console.error('[syncResumeRound Error]', error);
    res.status(500).json({ message: error.message || 'Failed to sync resume round' });
  }
};

// =========================================================================
// FINAL 4-ROUND COMPREHENSIVE REPORT
// =========================================================================

/**
 * Helper to calculate aggregate weighted readiness score and compile final report
 */
const generateFinalReportHelper = async (drive) => {
  const r1 = drive.rounds.round1_aptitude.score || 0;
  const r2 = drive.rounds.round2_technical.score || 0;
  const r3 = drive.rounds.round3_gd.score || 0;
  const r4 = drive.rounds.round4_resume.score || 0;

  // Weighted formulation: Aptitude 20%, Technical 35%, GD 20%, Resume 25%
  const readinessScore = Math.round(r1 * 0.2 + r2 * 0.35 + r3 * 0.2 + r4 * 0.25);
  drive.overallScore = readinessScore;

  let verdict = 'IN_PROGRESS';
  let hiringRecommendation = '';
  let executiveSummary = '';

  const allPassed =
    drive.rounds.round1_aptitude.passed &&
    drive.rounds.round2_technical.passed &&
    drive.rounds.round3_gd.passed &&
    drive.rounds.round4_resume.passed;

  if (allPassed) {
    if (readinessScore >= 85) {
      verdict = 'SELECTED';
      hiringRecommendation = 'Strong Hire - Top Tier Candidate with elite technical depth and high communication agility.';
      executiveSummary = `The candidate demonstrated outstanding proficiency across all 4 stages of the placement drive. Scored exceptionally high in technical architecture (${r2}/100) and resume validation (${r4}/100). Ready for senior technical responsibilities and high-impact project ownership.`;
    } else if (readinessScore >= 65) {
      verdict = 'RECOMMENDED';
      hiringRecommendation = 'Hire - Solid Candidate meeting industry engineering benchmarks.';
      executiveSummary = `The candidate cleared all 4 rounds successfully with a composite readiness score of ${readinessScore}%. Showed reliable analytical abilities in Aptitude (${r1}/100), sound fundamentals in Technical (${r2}/100), collaborative presence in Group Discussion (${r3}/100), and credible hands-on experience in Resume-based questioning (${r4}/100).`;
    } else {
      verdict = 'RECOMMENDED';
      hiringRecommendation = 'Conditional Hire - Recommend targeted onboarding mentorship in core systems.';
      executiveSummary = `The candidate successfully met the passing thresholds across each round with an aggregate score of ${readinessScore}%. Recommended for placement with mentorship in advanced distributed concepts.`;
    }
  } else {
    verdict = drive.status === 'failed' ? 'FAILED' : 'NEEDS_REFINEMENT';
    hiringRecommendation = 'Did not clear all 4 rounds. Further practice recommended.';
    executiveSummary = `The candidate completed part of the placement drive with a current composite score of ${readinessScore}%. Certain rounds require further review before meeting placement benchmarks.`;
  }

  const topStrengths = [
    r1 >= 70 ? 'High quantitative precision & logical reasoning under strict time limits.' : 'Consistent problem-solving attitude in aptitude benchmarks.',
    r2 >= 70 ? 'Deep grasp of backend architecture, API resilience, and async runtimes.' : 'Clear structured answers during technical questioning.',
    r3 >= 70 ? 'Constructive collaborative voice and active listening in group discussion.' : 'Engaged participation with diverse team perspectives.',
    r4 >= 70 ? 'Comprehensive mastery of personal projects and architectural trade-offs.' : 'Familiarity with core tech stack components.',
  ];

  const areasForImprovement = [
    r1 < 75 ? 'Sharpen speed-math shortcuts and syllogism deduction strategies.' : 'Maintain practice on complex permutation-combination problems.',
    r2 < 75 ? 'Elaborate on production failure modes, concurrency, and DB indexing.' : 'Include more live metric benchmarks during architecture discussions.',
    r3 < 75 ? 'Increase frequency of intervention and cite industry data in group discussions.' : 'Take proactive leadership roles in steering discussion consensus.',
    r4 < 75 ? 'Quantify business impacts and latency reductions in resume project explanations.' : 'Deepen familiarity with edge-case scalability in listed projects.',
  ];

  drive.finalReport = {
    verdict,
    readinessScore,
    hiringRecommendation,
    executiveSummary,
    roundSummary: [
      {
        roundName: 'Round 1: Aptitude Test',
        score: r1,
        status: drive.rounds.round1_aptitude.status,
        passed: drive.rounds.round1_aptitude.passed,
      },
      {
        roundName: 'Round 2: Technical Interview',
        score: r2,
        status: drive.rounds.round2_technical.status,
        passed: drive.rounds.round2_technical.passed,
      },
      {
        roundName: 'Round 3: Group Discussion',
        score: r3,
        status: drive.rounds.round3_gd.status,
        passed: drive.rounds.round3_gd.passed,
      },
      {
        roundName: 'Round 4: Resume-Based Interview',
        score: r4,
        status: drive.rounds.round4_resume.status,
        passed: drive.rounds.round4_resume.passed,
      },
    ],
    topStrengths,
    areasForImprovement,
    generatedAt: new Date(),
  };

  return drive.finalReport;
};

/**
 * @desc Explicitly compile / refresh Final Report
 * @route GET /api/placement/:id/report
 */
export const getFinalReport = async (req, res) => {
  try {
    const { id } = req.params;
    const drive = await findDrive({ _id: id });
    if (!drive) return res.status(404).json({ message: 'Placement drive not found' });
    if (!checkOwnership(drive, req.user)) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this drive' });
    }

    await generateFinalReportHelper(drive);
    await saveDrive(drive);

    res.json({
      finalReport: drive.finalReport,
      overallScore: drive.overallScore,
      drive,
    });
  } catch (error) {
    console.error('[getFinalReport Error]', error);
    res.status(500).json({ message: error.message || 'Failed to generate final report' });
  }
};
