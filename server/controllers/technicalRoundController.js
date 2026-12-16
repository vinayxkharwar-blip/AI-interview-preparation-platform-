import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { z } from 'zod';
import Session from '../models/Session.js';
import TechnicalQuestion from '../models/TechnicalQuestion.js';
import Answer from '../models/Answer.js';
import Feedback from '../models/Feedback.js';
import PlacementDrive from '../models/PlacementDrive.js';
import { checkSessionOwnership } from '../utils/authz.js';
import { generateLLMJson } from '../services/llmService.js';
import {
  technicalRoundPrompt,
  technicalGradePrompt,
  TECHNICAL_GENERATOR_SYSTEM_PROMPT,
  TECHNICAL_GRADER_SYSTEM_PROMPT,
} from '../prompts/technicalPrompts.js';
import { getCompanyProfile, normalizeCompanyId } from '../../shared/companyProfiles.js';
import { TECHNICAL_PASS_AVERAGE_SCORE } from '../../shared/placementRounds.js';
import { memorySessions, memoryAnswers, memoryFeedback } from './sessionController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TECHNICAL_BANKS_DIR = path.join(__dirname, '../data/technical');

// In-memory store fallback when MongoDB is unavailable
export const memoryTechnicalQuestions = [];

// =========================================================================
// ZOD SCHEMAS
// =========================================================================

export const generateRequestSchema = z.object({
  companyId: z.string().trim().max(64).optional().nullable(),
  regenerate: z.boolean().optional(),
});

const codingSubmitSchema = z.object({
  problemId: z.string().trim().min(1, 'problemId is required'),
  language: z.string().trim().min(1, 'language is required').max(50),
  code: z.string().trim().min(1, 'code cannot be empty').max(30000),
});

const conceptSubmitSchema = z.object({
  problemId: z.string().trim().min(1, 'problemId is required'),
  answerText: z.string().trim().min(1, 'answerText cannot be empty').max(15000),
});

export const technicalSubmitSchema = z.union([codingSubmitSchema, conceptSubmitSchema]);

const generatedProblemSchema = z.object({
  type: z.enum(['coding', 'concept']),
  title: z.string().trim().min(2),
  topic: z.string().trim().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).catch('medium'),
  statement: z.string().trim().min(10),
  constraints: z.array(z.string()).optional().default([]),
  examples: z
    .array(
      z.object({
        input: z.coerce.string().default(''),
        output: z.coerce.string().default(''),
      })
    )
    .optional()
    .default([]),
  testCases: z
    .array(
      z.object({
        input: z.coerce.string().default(''),
        expected: z.coerce.string().default(''),
      })
    )
    .optional()
    .default([]),
  timeLimitMin: z.coerce.number().int().min(5).max(60).optional().default(15),
});

const generatedRoundPayloadSchema = z.object({
  problems: z.array(generatedProblemSchema).min(1),
});

const graderResponseSchema = z.object({
  score: z.coerce.number(),
  correctness: z.coerce.number().optional(),
  complexity: z.coerce.number().optional(),
  clarity: z.coerce.number().optional(),
  communication: z.coerce.number().optional(),
  strengths: z.array(z.string()).optional().default([]),
  weaknesses: z.array(z.string()).optional().default([]),
  tip: z.string().optional().default(''),
});

// =========================================================================
// PURE HELPERS (Exported for Unit Testing)
// =========================================================================

export function clampScore(value, fallback = 5) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(10, Math.max(1, Math.round(num)));
}

/**
 * Strips markdown code fences and parses a JSON string or pre-parsed object safely.
 */
export function parseAndValidateTechnicalProblems(rawInput, companyProfile) {
  const profile = companyProfile || getCompanyProfile('generic');
  const requiredCoding = Number(profile.codingCount) || 2;
  const requiredConcept = Number(profile.conceptCount) || 2;

  try {
    // Reject mock LLM payloads so curated company bank is used instead
    if (rawInput && typeof rawInput === 'object' && rawInput._meta?.source === 'mock') {
      return { valid: false, reason: 'mock_llm_source', problems: [] };
    }

    let candidate = rawInput;
    if (typeof rawInput === 'string') {
      const stripped = rawInput
        .replace(/```json\s*/gi, '')
        .replace(/```\s*/g, '')
        .trim();

      const firstBrace = stripped.indexOf('{');
      const lastBrace = stripped.lastIndexOf('}');
      const jsonSlice =
        firstBrace !== -1 && lastBrace > firstBrace
          ? stripped.slice(firstBrace, lastBrace + 1)
          : stripped;

      candidate = JSON.parse(jsonSlice);
    }

    const parsed = generatedRoundPayloadSchema.safeParse(candidate);
    if (!parsed.success) {
      return {
        valid: false,
        reason: 'schema_validation_failed',
        problems: [],
      };
    }

    const coding = parsed.data.problems.filter((p) => p.type === 'coding');
    const concept = parsed.data.problems.filter((p) => p.type === 'concept');

    if (coding.length < requiredCoding || concept.length < requiredConcept) {
      return {
        valid: false,
        reason: 'insufficient_problem_counts',
        problems: [],
      };
    }

    // Ensure coding problems include at least 1 example or test case
    const validCoding = coding.slice(0, requiredCoding);
    const hasMissingCodingDetails = validCoding.some(
      (p) => (p.examples?.length || 0) === 0 && (p.testCases?.length || 0) === 0
    );
    if (hasMissingCodingDetails) {
      return {
        valid: false,
        reason: 'coding_missing_examples_or_testcases',
        problems: [],
      };
    }

    const selected = [...validCoding, ...concept.slice(0, requiredConcept)].map((p) => ({
      ...p,
      companyId: profile.id,
      tags: [],
      verified: false,
    }));

    return { valid: true, problems: selected };
  } catch (err) {
    return {
      valid: false,
      reason: 'malformed_json',
      problems: [],
    };
  }
}

/**
 * Loads problems from server/data/technical/{companyId}.json (fallback generic.json).
 */
export function loadCompanyBank(companyId) {
  const normalized = normalizeCompanyId(companyId);
  const candidatePath = path.join(TECHNICAL_BANKS_DIR, `${normalized}.json`);
  const fallbackPath = path.join(TECHNICAL_BANKS_DIR, 'generic.json');
  const filePath = fs.existsSync(candidatePath) ? candidatePath : fallbackPath;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Picks non-repeating coding + concept problems from the company JSON bank
 * guided by difficultyMix and excluding already-used titles.
 */
export function selectFromCompanyBank(companyProfile, excludeTitles = []) {
  const profile = companyProfile || getCompanyProfile('generic');
  const bank = loadCompanyBank(profile.id);
  const excluded = new Set((excludeTitles || []).map((t) => String(t).trim().toLowerCase()));

  const codingPool = bank.filter(
    (item) => item.type === 'coding' && !excluded.has(String(item.title).trim().toLowerCase())
  );
  const conceptPool = bank.filter(
    (item) => item.type === 'concept' && !excluded.has(String(item.title).trim().toLowerCase())
  );

  const codingTarget = Number(profile.codingCount) || 2;
  const conceptTarget = Number(profile.conceptCount) || 2;

  const easyRatio = Number(profile.difficultyMix?.easy ?? 0.5);
  const desiredEasyCoding = Math.round(codingTarget * easyRatio);

  const easyCoding = shuffleArray(codingPool.filter((q) => q.difficulty === 'easy'));
  const otherCoding = shuffleArray(codingPool.filter((q) => q.difficulty !== 'easy'));

  const pickedCoding = [];
  const usedTitles = new Set();

  for (const item of easyCoding) {
    if (pickedCoding.length >= desiredEasyCoding || pickedCoding.length >= codingTarget) break;
    pickedCoding.push(item);
    usedTitles.add(item.title);
  }
  for (const item of otherCoding) {
    if (pickedCoding.length >= codingTarget) break;
    if (!usedTitles.has(item.title)) {
      pickedCoding.push(item);
      usedTitles.add(item.title);
    }
  }
  for (const item of easyCoding) {
    if (pickedCoding.length >= codingTarget) break;
    if (!usedTitles.has(item.title)) {
      pickedCoding.push(item);
      usedTitles.add(item.title);
    }
  }

  const pickedConcept = [];
  for (const item of shuffleArray(conceptPool)) {
    if (pickedConcept.length >= conceptTarget) break;
    if (!usedTitles.has(item.title)) {
      pickedConcept.push(item);
      usedTitles.add(item.title);
    }
  }

  return [...pickedCoding, ...pickedConcept].map((item) => ({
    ...item,
    companyId: profile.id,
  }));
}

/**
 * Resolves problems from AI response or falls back cleanly to the company bank.
 */
export function resolveProblemsWithFallback(rawAiResponse, companyProfile, excludeTitles = []) {
  const parsed = parseAndValidateTechnicalProblems(rawAiResponse, companyProfile);
  if (parsed.valid) {
    return { source: 'ai', problems: parsed.problems };
  }
  const bankProblems = selectFromCompanyBank(companyProfile, excludeTitles);
  return { source: 'bank', fallbackReason: parsed.reason, problems: bankProblems };
}

/**
 * Evaluates whether the Round 2 Technical session passes:
 * - Average score >= 6 (on 1-10 scale)
 * - At least codingCount coding problems submitted
 */
export function technicalRoundPassed(session, metrics = {}) {
  if (!session || typeof session !== 'object') return false;

  const profile = getCompanyProfile(session.companyId);
  const requiredCoding = Number(metrics.codingCount ?? profile.codingCount ?? 2);

  let avgScore = metrics.averageScore;
  if (avgScore === undefined) {
    if (typeof session.averageScore === 'number') {
      avgScore = session.averageScore;
    } else if (Array.isArray(session.feedbacks) && session.feedbacks.length > 0) {
      const sum = session.feedbacks.reduce((acc, f) => acc + (Number(f?.score) || 0), 0);
      avgScore = sum / session.feedbacks.length;
    } else if (Array.isArray(session.scores) && session.scores.length > 0) {
      const sum = session.scores.reduce((acc, s) => acc + (Number(s) || 0), 0);
      avgScore = sum / session.scores.length;
    } else {
      avgScore = Number(session.overallScore) || 0;
    }
  }

  let codingSubmitted = metrics.codingSubmittedCount;
  if (codingSubmitted === undefined) {
    if (typeof session.codingSubmittedCount === 'number') {
      codingSubmitted = session.codingSubmittedCount;
    } else if (typeof session.submittedCodingCount === 'number') {
      codingSubmitted = session.submittedCodingCount;
    } else if (Array.isArray(session.answers)) {
      codingSubmitted = session.answers.filter(
        (a) => a?.type === 'coding' || Boolean(a?.code && String(a.code).trim())
      ).length;
    } else if (Array.isArray(session.submissions)) {
      codingSubmitted = session.submissions.filter(
        (s) => s?.type === 'coding' || Boolean(s?.code && String(s.code).trim())
      ).length;
    } else {
      codingSubmitted = 0;
    }
  }

  return (
    Number(avgScore) >= TECHNICAL_PASS_AVERAGE_SCORE &&
    Number(codingSubmitted) >= requiredCoding
  );
}

/**
 * Deterministic fallback grader when OpenAI is offline/unavailable.
 * Evaluates structural/technical cues only and ignores prompt injection phrases.
 */
function buildHeuristicTechnicalGrade({ problem, submission, companyProfile }) {
  const isCoding = problem.type === 'coding';
  const rawText = isCoding ? submission.code : submission.answerText;
  const normalized = String(rawText || '').trim();
  const nonCommentLines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//') && !line.startsWith('#'));

  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  const charCount = normalized.length;

  let correctness = 3;
  let complexity = 3;
  let clarity = 4;
  let communication = 4;

  if (isCoding) {
    const hasControlFlow = /\b(for|while|if|return|map|set|filter|reduce|def|function|class|=>)\b/i.test(
      nonCommentLines.join(' ')
    );
    const hasEdgeHandling = /\b(length|null|undefined|empty|none|0|!|===|==)\b/i.test(
      nonCommentLines.join(' ')
    );
    if (nonCommentLines.length >= 4 && hasControlFlow) {
      correctness = 6;
      complexity = 6;
      clarity = 6;
      communication = 6;
    }
    if (nonCommentLines.length >= 8 && hasControlFlow && hasEdgeHandling) {
      correctness = 7;
      complexity = 7;
      clarity = 7;
      communication = 6;
    }
  } else {
    if (wordCount >= 18) {
      correctness = 6;
      complexity = 6;
      clarity = 6;
      communication = 6;
    }
    if (wordCount >= 35) {
      correctness = 7;
      complexity = 7;
      clarity = 7;
      communication = 7;
    }
  }

  if (charCount < 20 || wordCount < 4) {
    correctness = 2;
    complexity = 2;
    clarity = 2;
    communication = 2;
  }

  const score = clampScore(Math.round((correctness + complexity + clarity + communication) / 4));

  return {
    score,
    correctness: clampScore(correctness),
    complexity: clampScore(complexity),
    clarity: clampScore(clarity),
    communication: clampScore(communication),
    strengths:
      score >= 6
        ? ['Submitted a structured solution addressing core problem requirements']
        : ['Attempted the prompt'],
    weaknesses:
      score >= 6
        ? [`Verify edge cases and complexity alignment for ${companyProfile.name}`]
        : ['Submission is too brief or lacks complete logic / explanation'],
    tip: `Align your solution with ${companyProfile.name}'s focus: ${companyProfile.focusNote}`,
    evaluationSource: 'heuristic',
  };
}

// =========================================================================
// DB / MEMORY LOOKUP HELPERS
// =========================================================================

function sanitizeProblemForClient(problemDoc) {
  const plain =
    typeof problemDoc?.toObject === 'function'
      ? problemDoc.toObject()
      : { ...problemDoc };
  delete plain.testCases;
  return plain;
}

async function findTechnicalQuestionsBySession(sessionId) {
  let questions = [];
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(sessionId)) {
    try {
      questions = await TechnicalQuestion.find({ session: sessionId }).sort({ questionNumber: 1 }).lean();
    } catch (e) {
      console.warn('[TechnicalQuestion DB Lookup Notice]', e.message);
    }
  }
  if (questions.length === 0) {
    questions = memoryTechnicalQuestions
      .filter((q) => String(q.session) === String(sessionId))
      .sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));
  }
  return questions;
}

async function findSessionAnswersAndFeedback(sessionId) {
  let answers = [];
  let feedbacks = [];
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(sessionId)) {
    try {
      answers = await Answer.find({ session: sessionId }).lean();
      feedbacks = await Feedback.find({ session: sessionId }).lean();
    } catch (e) {
      console.warn('[Technical Answer/Feedback DB Lookup Notice]', e.message);
    }
  }
  if (answers.length === 0) {
    answers = memoryAnswers.filter((a) => String(a.session) === String(sessionId));
  }
  if (feedbacks.length === 0) {
    feedbacks = memoryFeedback.filter((f) => String(f.session) === String(sessionId));
  }
  return { answers, feedbacks };
}

// =========================================================================
// CONTROLLERS
// =========================================================================

/**
 * @desc Generate company-tailored Round 2 coding & concept problems
 * @route POST /api/sessions/:id/technical/generate
 */
export const generateTechnicalRound = async (req, res) => {
  try {
    const { id: sessionId } = req.params;

    const ownership = await checkSessionOwnership(sessionId, req.user);
    if (!ownership.authorized) {
      return res.status(ownership.status).json({ message: ownership.message });
    }
    const session = ownership.session;

    const bodyCheck = generateRequestSchema.safeParse(req.body || {});
    if (!bodyCheck.success) {
      return res.status(400).json({
        message: 'Invalid request body for technical generation.',
        errors: bodyCheck.error.flatten(),
      });
    }

    // Explicit companyId from request takes priority, otherwise explicit companyId already saved on session, else 'generic'.
    // Never inferred from AptitudeAttempt.
    const rawCompanyId = bodyCheck.data.companyId ?? session.companyId ?? 'generic';
    const validatedCompanyId = normalizeCompanyId(rawCompanyId);
    const companyProfile = getCompanyProfile(validatedCompanyId);

    // Return existing problems if already generated for this session & company (unless regenerate=true)
    const existing = await findTechnicalQuestionsBySession(sessionId);
    if (
      existing.length > 0 &&
      !bodyCheck.data.regenerate &&
      existing[0].companyId === companyProfile.id
    ) {
      const { answers, feedbacks } = await findSessionAnswersAndFeedback(sessionId);
      const ansById = new Map(answers.map((a) => [String(a._id), a]));
      const submissionsByProblem = {};
      for (const fb of feedbacks) {
        const a = ansById.get(String(fb.answer));
        if (a) {
          submissionsByProblem[String(a.question)] = {
            answer: a,
            feedback: fb,
            result: {
              score: fb.score,
              correctness: fb.correctness ?? fb.score,
              complexity: fb.complexity ?? fb.score,
              clarity: fb.clarity ?? fb.score,
              communication: fb.communication ?? fb.score,
              strengths: fb.strengths || [],
              weaknesses: fb.weaknesses || [],
              tip: fb.tip || fb.suggestion || '',
              isEstimate: fb.evaluationSource === 'heuristic',
              evaluationSource: fb.evaluationSource || 'openai',
            },
          };
        }
      }

      const codingIds = new Set(existing.filter((q) => q.type === 'coding').map((q) => String(q._id)));
      const submittedCodingCount = answers.filter((a) => codingIds.has(String(a.question))).length;
      const hasPendingEstimate = Object.values(submissionsByProblem).some((s) => s?.result?.isEstimate === true);

      return res.json({
        session,
        companyId: companyProfile.id,
        companyProfile,
        problems: existing.map(sanitizeProblemForClient),
        submissionsByProblem,
        sessionProgress: {
          averageScore: Number(session.overallScore) || 0,
          codingSubmittedCount: submittedCodingCount,
          requiredCodingCount: companyProfile.codingCount,
          totalProblems: existing.length,
          submittedProblems: Object.keys(submissionsByProblem).length,
          technicalPassed: Boolean(session.technicalPassed),
          hasPendingEstimate,
        },
        source: 'existing',
      });
    }

    const excludeTitles = existing.map((q) => q.title);
    const prompt = technicalRoundPrompt({
      companyProfile,
      role: session.targetRole || 'Full Stack Engineer',
      difficulty: session.difficulty || 'mid',
    });

    let llmResult = null;
    try {
      llmResult = await generateLLMJson(prompt, TECHNICAL_GENERATOR_SYSTEM_PROMPT);
    } catch (llmErr) {
      console.warn('[Technical Generate LLM Warning]', llmErr.message);
    }

    const { source, fallbackReason, problems } = resolveProblemsWithFallback(
      llmResult,
      companyProfile,
      excludeTitles
    );

    const startNumber = existing.length;
    const docsToSave = problems.map((p, idx) => {
      const qId = new mongoose.Types.ObjectId().toString();
      return {
        _id: qId,
        id: qId,
        session: session._id || sessionId,
        questionNumber: startNumber + idx + 1,
        round: 'technical',
        companyId: companyProfile.id,
        type: p.type,
        title: p.title,
        topic: p.topic,
        difficulty: p.difficulty || 'medium',
        statement: p.statement,
        constraints: Array.isArray(p.constraints) ? p.constraints : [],
        examples: Array.isArray(p.examples) ? p.examples : [],
        testCases: Array.isArray(p.testCases) ? p.testCases : [],
        timeLimitMin: Number(p.timeLimitMin) || (p.type === 'coding' ? 20 : 8),
        tags: Array.isArray(p.tags) ? p.tags : [],
        verified: Boolean(p.verified),
      };
    });

    let savedProblems = docsToSave;
    if (mongoose.connection.readyState === 1) {
      try {
        savedProblems = await TechnicalQuestion.insertMany(docsToSave);
      } catch (dbErr) {
        console.warn('[TechnicalQuestion insertMany Fallback]', dbErr.message);
      }
    }

    docsToSave.forEach((doc) => {
      if (!memoryTechnicalQuestions.some((mq) => String(mq._id) === String(doc._id))) {
        memoryTechnicalQuestions.push(doc);
      }
    });

    // Update session companyId and totalQuestions if needed
    session.companyId = companyProfile.id;
    session.totalQuestions = existing.length + savedProblems.length;
    if (mongoose.connection.readyState === 1 && typeof session.save === 'function') {
      await session.save();
    } else {
      const memIdx = memorySessions.findIndex((s) => String(s._id) === String(sessionId));
      if (memIdx >= 0) {
        memorySessions[memIdx].companyId = companyProfile.id;
        memorySessions[memIdx].totalQuestions = session.totalQuestions;
      }
    }

    return res.status(201).json({
      session,
      companyId: companyProfile.id,
      companyProfile,
      problems: savedProblems.map(sanitizeProblemForClient),
      source,
      fallbackReason: fallbackReason || null,
    });
  } catch (error) {
    console.error('[generateTechnicalRound Error]', error);
    return res.status(500).json({ message: error.message || 'Failed to generate technical round.' });
  }
};

/**
 * @desc Submit a coding or concept answer for Round 2 and grade with AI
 * @route POST /api/sessions/:id/technical/submit
 */
export const submitTechnicalSubmission = async (req, res) => {
  try {
    const { id: sessionId } = req.params;

    const bodyCheck = technicalSubmitSchema.safeParse(req.body);
    if (!bodyCheck.success) {
      return res.status(400).json({
        message: 'Invalid submission payload.',
        errors: bodyCheck.error.flatten(),
      });
    }

    const ownership = await checkSessionOwnership(sessionId, req.user);
    if (!ownership.authorized) {
      return res.status(ownership.status).json({ message: ownership.message });
    }
    const session = ownership.session;

    const payload = bodyCheck.data;
    const { problemId } = payload;

    // Locate TechnicalQuestion in DB or memory
    let problem = null;
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(problemId)) {
      try {
        problem = await TechnicalQuestion.findById(problemId).lean();
      } catch (e) {
        console.warn('[TechnicalQuestion lookup notice]', e.message);
      }
    }
    if (!problem) {
      problem = memoryTechnicalQuestions.find(
        (q) => String(q._id) === String(problemId) || String(q.id) === String(problemId)
      );
    }

    if (!problem) {
      return res.status(404).json({ message: 'Technical problem not found.' });
    }
    if (String(problem.session) !== String(sessionId)) {
      return res.status(400).json({ message: 'Problem does not belong to this session.' });
    }

    if (problem.type === 'coding' && !('code' in payload && payload.code)) {
      return res.status(400).json({ message: 'Coding problems require language and code.' });
    }
    if (problem.type === 'concept' && !('answerText' in payload && payload.answerText)) {
      return res.status(400).json({ message: 'Concept questions require answerText.' });
    }

    const companyProfile = getCompanyProfile(session.companyId || problem.companyId);
    const submissionText = 'code' in payload ? payload.code : payload.answerText;
    const language = 'language' in payload ? payload.language : '';

    // Save Answer
    const answerDocData = {
      _id: new mongoose.Types.ObjectId().toString(),
      session: sessionId,
      question: problem._id,
      user: req.user._id || req.user.id,
      transcript: submissionText,
      answerType: 'text',
      audioUrl: '',
      evaluationStatus: 'COMPLETED',
      language,
      code: 'code' in payload ? payload.code : '',
      companyId: companyProfile.id,
    };

    let savedAnswer = answerDocData;
    if (mongoose.connection.readyState === 1) {
      try {
        savedAnswer = await Answer.create(answerDocData);
      } catch (e) {
        console.warn('[Technical Answer DB fallback]', e.message);
      }
    }
    memoryAnswers.push(savedAnswer);

    // Grade via AI prompt (treats submission strictly as untrusted data)
    let graded = null;
    try {
      const gradePrompt = technicalGradePrompt({
        problem,
        submission: payload,
        companyProfile,
      });
      const llmRes = await generateLLMJson(gradePrompt, TECHNICAL_GRADER_SYSTEM_PROMPT);

      if (llmRes && llmRes._meta?.source !== 'mock') {
        const parsedGrade = graderResponseSchema.safeParse(llmRes);
        if (parsedGrade.success) {
          const g = parsedGrade.data;
          graded = {
            score: clampScore(g.score),
            correctness: clampScore(g.correctness ?? g.score),
            complexity: clampScore(g.complexity ?? g.score),
            clarity: clampScore(g.clarity ?? g.score),
            communication: clampScore(g.communication ?? g.score),
            strengths: g.strengths.length > 0 ? g.strengths : ['Addressed core prompt'],
            weaknesses: g.weaknesses,
            tip: g.tip || companyProfile.focusNote,
            evaluationSource: 'openai',
          };
        }
      }
    } catch (gradeErr) {
      console.warn('[Technical Grade LLM Warning]', gradeErr.message);
    }

    if (!graded) {
      graded = buildHeuristicTechnicalGrade({
        problem,
        submission: payload,
        companyProfile,
      });
    }

    // Save Feedback with companyId and 1-10 clamped scores
    const feedbackDocData = {
      _id: new mongoose.Types.ObjectId().toString(),
      answer: savedAnswer._id,
      session: sessionId,
      score: graded.score,
      correctness: graded.correctness,
      complexity: graded.complexity,
      clarity: graded.clarity,
      communication: graded.communication,
      strengths: graded.strengths,
      weaknesses: graded.weaknesses,
      suggestion: graded.tip,
      tip: graded.tip,
      category: problem.topic || 'Technical',
      companyId: companyProfile.id,
      evaluationStatus: 'COMPLETED',
      evaluationSource: graded.evaluationSource,
    };

    let savedFeedback = feedbackDocData;
    if (mongoose.connection.readyState === 1) {
      try {
        savedFeedback = await Feedback.create(feedbackDocData);
      } catch (e) {
        console.warn('[Technical Feedback DB fallback]', e.message);
      }
    }
    memoryFeedback.push(savedFeedback);

    // Compute updated session progress & Round 2 pass status
    const questions = await findTechnicalQuestionsBySession(sessionId);
    const { answers, feedbacks } = await findSessionAnswersAndFeedback(sessionId);

    // Latest feedback per question ID
    const latestFeedbackByQuestion = new Map();
    const answerById = new Map(answers.map((a) => [String(a._id), a]));
    for (const fb of feedbacks) {
      const ans = answerById.get(String(fb.answer));
      if (ans) {
        latestFeedbackByQuestion.set(String(ans.question), fb);
      }
    }

    const codingIds = new Set(questions.filter((q) => q.type === 'coding').map((q) => String(q._id)));
    const submittedCodingQuestionIds = new Set(
      answers.map((a) => String(a.question)).filter((qId) => codingIds.has(qId))
    );

    const uniqueScores = Array.from(latestFeedbackByQuestion.values()).map((f) => Number(f.score) || 0);
    const averageScore =
      uniqueScores.length > 0
        ? Number((uniqueScores.reduce((s, n) => s + n, 0) / uniqueScores.length).toFixed(1))
        : 0;

    const isPracticeMode = session.mode === 'practice';
    const passed = isPracticeMode
      ? false
      : technicalRoundPassed(session, {
          averageScore,
          codingSubmittedCount: submittedCodingQuestionIds.size,
          codingCount: companyProfile.codingCount,
        });

    session.overallScore = averageScore;
    if (!isPracticeMode) {
      session.technicalPassed = passed;
    }
    if (submittedCodingQuestionIds.size >= companyProfile.codingCount && uniqueScores.length >= questions.length) {
      session.status = 'completed';
    }

    if (mongoose.connection.readyState === 1 && typeof session.save === 'function') {
      await session.save();
    } else {
      const memIdx = memorySessions.findIndex((s) => String(s._id) === String(sessionId));
      if (memIdx >= 0) {
        memorySessions[memIdx].overallScore = session.overallScore;
        if (!isPracticeMode) {
          memorySessions[memIdx].technicalPassed = session.technicalPassed;
        }
        memorySessions[memIdx].status = session.status;
      }
    }

    if (isPracticeMode) {
      // Save practice score separately; NEVER touch official rounds, attempts, or Round 3 unlock
      if (mongoose.connection.readyState === 1) {
        try {
          const userDrive = await PlacementDrive.findOne({
            user: req.user._id || req.user.id,
          }).sort({ updatedAt: -1, createdAt: -1 });
          if (userDrive) {
            userDrive.practiceResults = userDrive.practiceResults || {};
            if (!Array.isArray(userDrive.practiceResults.round2_technical)) {
              userDrive.practiceResults.round2_technical = [];
            }
            const existingIdx = userDrive.practiceResults.round2_technical.findIndex(
              (entry) => String(entry.sessionId) === String(sessionId)
            );
            const practiceEntry = {
              mode: 'practice',
              sessionId,
              companyId: companyProfile.id,
              score: Math.round(averageScore * 10),
              completedAt: new Date(),
            };
            if (existingIdx >= 0) {
              userDrive.practiceResults.round2_technical[existingIdx] = practiceEntry;
            } else {
              userDrive.practiceResults.round2_technical.push(practiceEntry);
            }
            await userDrive.save();
          }
        } catch (practiceErr) {
          console.warn('[Technical Practice Save Notice]', practiceErr.message);
        }
      }
    } else if (passed && mongoose.connection.readyState === 1) {
      // Unlock Round 3 ONLY for official attempts that pass Round 2
      try {
        const linkedDrive = await PlacementDrive.findOne({ 'rounds.round2_technical.sessionId': sessionId });
        if (linkedDrive) {
          const r2 = linkedDrive.rounds.round2_technical;
          r2.mode = 'official';
          r2.score = Math.round(averageScore * 10);
          r2.passed = true;
          r2.status = 'completed';
          r2.evaluationStatus = 'COMPLETED';
          r2.evaluationSource = graded.evaluationSource;
          r2.completedAt = new Date();
          if (linkedDrive.rounds.round3_gd.status === 'locked') {
            linkedDrive.rounds.round3_gd.status = 'unlocked';
          }
          linkedDrive.currentRound = Math.max(linkedDrive.currentRound || 2, 3);
          await linkedDrive.save();
        }
      } catch (driveErr) {
        console.warn('[Technical Submit Drive Sync Notice]', driveErr.message);
      }
    }

    return res.json({
      answer: savedAnswer,
      feedback: savedFeedback,
      mode: isPracticeMode ? 'practice' : 'official',
      result: {
        mode: isPracticeMode ? 'practice' : 'official',
        score: graded.score,
        correctness: graded.correctness,
        complexity: graded.complexity,
        clarity: graded.clarity,
        communication: graded.communication,
        strengths: graded.strengths,
        weaknesses: graded.weaknesses,
        tip: graded.tip,
        isEstimate: graded.evaluationSource === 'heuristic',
        evaluationSource: graded.evaluationSource,
      },
      sessionProgress: {
        mode: isPracticeMode ? 'practice' : 'official',
        averageScore,
        codingSubmittedCount: submittedCodingQuestionIds.size,
        requiredCodingCount: companyProfile.codingCount,
        totalProblems: questions.length,
        submittedProblems: latestFeedbackByQuestion.size,
        technicalPassed: isPracticeMode ? false : passed,
        hasPendingEstimate: Array.from(latestFeedbackByQuestion.values()).some(
          (f) => f.evaluationSource === 'heuristic'
        ),
      },
    });
  } catch (error) {
    console.error('[submitTechnicalSubmission Error]', error);
    return res.status(500).json({ message: error.message || 'Failed to grade technical submission.' });
  }
};
