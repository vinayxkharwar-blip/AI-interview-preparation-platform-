import Answer from '../models/Answer.js';
import Question from '../models/Question.js';
import Feedback from '../models/Feedback.js';
import { transcribeAudioDetailed } from '../services/sttService.js';
import { evaluateAnswerStructured } from '../services/llmService.js';
import {
  ANSWER_EVALUATION_SYSTEM_PROMPT,
  buildAnswerFeedbackPrompt,
} from '../prompts/feedbackPrompts.js';
import { getResumeContext } from './resumeController.js';
import { classifyAnswerRejection } from '../../shared/answerValidation.js';
import { memoryQuestions, memoryAnswers, memoryFeedback } from './sessionController.js';
import { checkSessionOwnership } from '../utils/authz.js';
import fs from 'fs';

// @desc Transcribe audio before user confirmation
// @route POST /api/answers/transcribe
export const transcribeAnswerAudio = async (req, res) => {
  const tempPath = req.file?.path;
  try {
    if (!req.file || !tempPath) {
      return res.status(400).json({ message: 'No audio file provided for transcription.' });
    }

    const result = await transcribeAudioDetailed(tempPath);

    // Audio file is ephemeral and deleted after transcription to protect candidate privacy.
    // We explicitly return audioUrl: null rather than a dead/404 URL.
    return res.json({
      transcript: result.transcript || '',
      audioUrl: null,
      noSpeechProb: result.noSpeechProb ?? null,
      avgLogprob: result.avgLogprob ?? null,
      discarded: Boolean(result.discarded),
      rejectionReason: result.rejectionReason || null,
    });
  } catch (error) {
    console.error('[Transcribe Error]', error);
    return res.status(500).json({ message: error.message || 'Failed to transcribe audio file.' });
  } finally {
    if (tempPath) {
      fs.promises.unlink(tempPath).catch((cleanupErr) => {
        if (cleanupErr.code !== 'ENOENT') {
          console.warn('[Audio Cleanup Warning]', cleanupErr.message);
        }
      });
    }
  }
};

// @desc Submit answer & trigger LLM feedback grading
// @route POST /api/answers/submit
export const submitAnswer = async (req, res) => {
  try {
    const {
      sessionId,
      questionId,
      transcript = '',
      answerType = 'text',
      audioUrl = null,
      speechSeconds = null,
      noSpeechProb = null,
      avgLogprob = null,
    } = req.body;

    if (!sessionId || !questionId) {
      return res.status(400).json({ message: 'Session ID and Question ID are required.' });
    }

    const rawTranscript = typeof transcript === 'string' ? transcript.trim() : '';
    if (rawTranscript.length > 8000) {
      return res.status(400).json({ message: 'Transcript exceeds maximum allowed length of 8000 characters.' });
    }

    // Verify session ownership
    const ownership = await checkSessionOwnership(sessionId, req.user);
    if (!ownership.authorized) {
      return res.status(ownership.status).json({ message: ownership.message });
    }

    // 1. Fetch Question details and verify existence
    let question = null;
    try {
      question = await Question.findById(questionId);
    } catch (e) {
      console.log('[Answer Controller DB Notice] Question lookup fallback:', e.message);
    }

    if (!question) {
      question = memoryQuestions.find((q) => String(q._id) === String(questionId) || String(q.id) === String(questionId));
    }

    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    if (question.session && String(question.session) !== String(sessionId)) {
      return res.status(400).json({ message: 'Question does not belong to this session.' });
    }

    const questionText = question.questionText || 'Interview Question';
    const category = question.category || 'General';
    const expectedKeyPoints = question.expectedKeyPoints || [];

    // Check answer validity with shared isRealAnswer rules (backend source of truth)
    const effectiveSpeechSecs =
      speechSeconds !== null && speechSeconds !== undefined
        ? Number(speechSeconds)
        : answerType === 'text'
        ? 5
        : 0;
    const validation = classifyAnswerRejection(rawTranscript, effectiveSpeechSecs, noSpeechProb);

    const parsedSpeechSecs = Number.isFinite(Number(speechSeconds)) ? Number(speechSeconds) : null;
    const parsedNoSpeechProb = Number.isFinite(Number(noSpeechProb)) ? Number(noSpeechProb) : null;
    const parsedAvgLogprob = Number.isFinite(Number(avgLogprob)) ? Number(avgLogprob) : null;

    if (!validation.valid) {
      console.warn('[Answer Rejection]', {
        reason: validation.reason,
        sessionId,
        questionId,
        answerType,
        speechSeconds: parsedSpeechSecs,
        noSpeechProb: parsedNoSpeechProb,
      });

      let noAnswerDoc;
      try {
        noAnswerDoc = await Answer.create({
          session: sessionId,
          question: questionId,
          user: req.user._id,
          transcript: rawTranscript || '[No answer detected]',
          answerType,
          audioUrl: audioUrl || null,
          status: 'no_answer',
          speechSeconds: parsedSpeechSecs,
          noSpeechProb: parsedNoSpeechProb,
          avgLogprob: parsedAvgLogprob,
          rejectionReason: validation.reason,
          evaluationStatus: 'COMPLETED',
        });
      } catch {
        noAnswerDoc = {
          _id: 'ans-' + Date.now(),
          session: sessionId,
          question: questionId,
          user: req.user._id,
          transcript: rawTranscript || '[No answer detected]',
          answerType,
          audioUrl: audioUrl || null,
          status: 'no_answer',
          speechSeconds: parsedSpeechSecs,
          noSpeechProb: parsedNoSpeechProb,
          avgLogprob: parsedAvgLogprob,
          rejectionReason: validation.reason,
          evaluationStatus: 'COMPLETED',
          createdAt: new Date(),
        };
      }
      if (memoryAnswers.length >= 200) memoryAnswers.shift();
      memoryAnswers.push(noAnswerDoc);

      let noAnswerFeedback;
      const zeroSubScores = { clarity: 0, depth: 0, star: 0, confidence: 0 };
      const rejectMsg = 'We did not catch a full answer. Try again or type your answer.';
      try {
        noAnswerFeedback = await Feedback.create({
          answer: noAnswerDoc._id,
          session: sessionId,
          score: 0,
          answered: false,
          subScores: zeroSubScores,
          summary: rejectMsg,
          evaluationStatus: 'COMPLETED',
          evaluationSource: 'none',
          strengths: [],
          weaknesses: [],
          suggestion: rejectMsg,
          category,
        });
      } catch {
        noAnswerFeedback = {
          _id: 'fb-' + Date.now(),
          answer: noAnswerDoc._id,
          session: sessionId,
          score: 0,
          answered: false,
          subScores: zeroSubScores,
          summary: rejectMsg,
          evaluationStatus: 'COMPLETED',
          evaluationSource: 'none',
          strengths: [],
          weaknesses: [],
          suggestion: rejectMsg,
          category,
        };
      }
      if (memoryFeedback.length >= 200) memoryFeedback.shift();
      memoryFeedback.push(noAnswerFeedback);

      return res.status(201).json({
        answer: noAnswerDoc,
        feedback: noAnswerFeedback,
        status: 'no_answer',
        rejectionReason: validation.reason,
        message: rejectMsg,
        evaluationStatus: 'COMPLETED',
      });
    }

    // 2. Save Validated Answer
    let savedAnswer;
    try {
      savedAnswer = await Answer.create({
        session: sessionId,
        question: questionId,
        user: req.user._id,
        transcript: rawTranscript,
        answerType,
        audioUrl: audioUrl || null,
        status: 'answered',
        speechSeconds: parsedSpeechSecs,
        noSpeechProb: parsedNoSpeechProb,
        avgLogprob: parsedAvgLogprob,
      });
    } catch {
      savedAnswer = {
        _id: 'ans-' + Date.now(),
        session: sessionId,
        question: questionId,
        user: req.user._id,
        transcript: rawTranscript,
        answerType,
        audioUrl: audioUrl || null,
        status: 'answered',
        speechSeconds: parsedSpeechSecs,
        noSpeechProb: parsedNoSpeechProb,
        avgLogprob: parsedAvgLogprob,
        createdAt: new Date(),
      };
    }

    if (memoryAnswers.length >= 200) {
      memoryAnswers.shift();
    }
    memoryAnswers.push(savedAnswer);

    // 3. Call OpenAI Structured Outputs Evaluation (question + transcript + compact resume summary only)
    const resumeSummary = await getResumeContext(req.user?._id || req.user?.id);
    const feedbackPrompt = buildAnswerFeedbackPrompt({
      questionText,
      category,
      expectedKeyPoints,
      candidateAnswer: rawTranscript,
      resumeSummary,
    });

    const evalResult = await evaluateAnswerStructured({
      prompt: feedbackPrompt,
      systemMessage: ANSWER_EVALUATION_SYSTEM_PROMPT,
    });

    const isAiSuccess = Boolean(evalResult.meta?.source === 'openai' && evalResult.validatedResult);
    const evaluationStatus = isAiSuccess ? 'COMPLETED' : 'FAILED';
    const evaluationSource = isAiSuccess ? 'openai' : (evalResult.meta?.source || 'mock');
    const evaluationError = isAiSuccess ? '' : (evalResult.meta?.reason || 'AI evaluation service temporarily unavailable');

    const validated = evalResult.validatedResult;
    let finalAnswerStatus = 'answered';
    let scoreToSave = null;
    let subScoresToSave = null;
    let strengthsToSave = [];
    let weaknessesToSave = [];
    let suggestionToSave =
      'AI grading could not be completed. Your answer is safely saved. Please click "Retry Evaluation" to re-evaluate with the AI grading engine.';
    let summaryToSave = '';

    if (isAiSuccess && validated) {
      subScoresToSave = validated.scores;
      summaryToSave = validated.summary || '';
      if (!validated.answered) {
        finalAnswerStatus = 'no_answer';
        scoreToSave = 0;
        strengthsToSave = [];
        weaknessesToSave = validated.improvements;
        suggestionToSave =
          validated.improvements[0] ||
          'We did not catch a full answer. Try again or type your answer.';
      } else {
        const avg100 =
          (validated.scores.clarity +
            validated.scores.depth +
            validated.scores.star +
            validated.scores.confidence) /
          4;
        scoreToSave = Math.min(10, Math.max(1, Math.round((avg100 / 10) * 10) / 10));
        strengthsToSave = validated.strengths;
        weaknessesToSave = validated.improvements;
        suggestionToSave =
          validated.improvements[0] ||
          validated.summary ||
          'Practice structured communication using concrete examples.';
      }
    } else {
      weaknessesToSave = ['AI evaluation service was temporarily unavailable. Answer preserved for retry.'];
    }

    // Update answer status & evaluationStatus
    try {
      if (savedAnswer && savedAnswer._id) {
        await Answer.findByIdAndUpdate(savedAnswer._id, {
          evaluationStatus,
          status: finalAnswerStatus,
        });
      }
    } catch {
      // Memory fallback
    }
    if (savedAnswer) {
      savedAnswer.evaluationStatus = evaluationStatus;
      savedAnswer.status = finalAnswerStatus;
    }

    // 4. Save Feedback (storing rawModelOutput and validatedResult separately)
    let savedFeedback;
    try {
      savedFeedback = await Feedback.create({
        answer: savedAnswer._id,
        session: sessionId,
        score: scoreToSave,
        answered: finalAnswerStatus === 'answered',
        subScores: subScoresToSave || { clarity: null, depth: null, star: null, confidence: null },
        summary: summaryToSave,
        rawModelOutput: evalResult.rawModelOutput || '',
        validatedResult: validated || null,
        evaluationStatus,
        evaluationSource,
        evaluationError,
        strengths: strengthsToSave,
        weaknesses: weaknessesToSave,
        suggestion: suggestionToSave,
        category,
      });
    } catch {
      savedFeedback = {
        _id: 'fb-' + Date.now(),
        answer: savedAnswer._id,
        session: sessionId,
        score: scoreToSave,
        answered: finalAnswerStatus === 'answered',
        subScores: subScoresToSave || { clarity: null, depth: null, star: null, confidence: null },
        summary: summaryToSave,
        rawModelOutput: evalResult.rawModelOutput || '',
        validatedResult: validated || null,
        evaluationStatus,
        evaluationSource,
        evaluationError,
        strengths: strengthsToSave,
        weaknesses: weaknessesToSave,
        suggestion: suggestionToSave,
        category,
      };
    }

    if (memoryFeedback.length >= 200) {
      memoryFeedback.shift();
    }
    memoryFeedback.push(savedFeedback);

    res.status(201).json({
      answer: savedAnswer,
      feedback: savedFeedback,
      status: finalAnswerStatus,
      evaluationStatus,
    });
  } catch (error) {
    console.error('[Submit Answer Error]', error);
    res.status(500).json({ message: error.message || 'Failed to analyze candidate answer.' });
  }
};
