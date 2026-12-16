import mongoose from 'mongoose';
import Session from '../models/Session.js';
import Feedback from '../models/Feedback.js';
import Answer from '../models/Answer.js';
import AptitudeAttempt from '../models/AptitudeAttempt.js';
import PlacementDrive from '../models/PlacementDrive.js';
import { memorySessions, memoryAnswers, memoryFeedback } from './sessionController.js';
import { memoryAptitudeAttempts } from '../services/aptitudePYQService.js';
import { memoryPlacementDrives } from './placementController.js';

const toTenScale = (pctScore) => {
  const num = Number(pctScore) || 0;
  return Number((num > 10 ? num / 10 : num).toFixed(1));
};

const addSkillMetric = (skillMap, name, scoreOnTenScale) => {
  const key = String(name || 'General').trim() || 'General';
  if (!skillMap[key]) {
    skillMap[key] = { sum: 0, count: 0 };
  }
  skillMap[key].sum += Number(scoreOnTenScale) || 0;
  skillMap[key].count += 1;
};

const addWeaknessMetric = (weaknessMap, topic, scoreOnTenScale) => {
  const key = String(topic || '').trim();
  if (!key) return;
  if (!weaknessMap[key]) {
    weaknessMap[key] = { frequency: 0, sum: 0 };
  }
  weaknessMap[key].frequency += 1;
  weaknessMap[key].sum += Number(scoreOnTenScale) || 0;
};

// @desc Get aggregated user analytics metrics for dashboard charts
// @route GET /api/analytics/dashboard
export const getDashboardAnalytics = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');

    const userId = req.user._id || req.user.id;
    const objectUserId = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;

    const trendEntries = [];
    const skillMap = {};
    const weaknessMap = {};
    let totalAnswers = 0;

    // -------------------------------------------------------------------
    // 1. Interview Sessions (Mock, Live, Resume, & Technical Round 2)
    // -------------------------------------------------------------------
    let userSessions = [];
    let completedSessionIds = new Set();

    if (mongoose.connection.readyState === 1) {
      try {
        userSessions = await Session.find({ user: objectUserId })
          .select('_id status overallScore targetRole interviewType createdAt')
          .lean();

        const completedSessions = userSessions.filter((s) => s.status === 'completed');
        completedSessionIds = new Set(completedSessions.map((s) => String(s._id)));

        completedSessions.forEach((s) => {
          const ts = s.createdAt ? new Date(s.createdAt).getTime() : 0;
          trendEntries.push({
            _ts: ts,
            date: s.createdAt ? new Date(s.createdAt).toISOString().split('T')[0] : 'N/A',
            score: Number(s.overallScore || 0),
            role: s.targetRole || 'Software Engineer',
            type: s.interviewType || 'technical',
          });
        });

        const sessionIds = userSessions.map((s) => s._id);
        if (sessionIds.length > 0) {
          const categoryAggregation = await Feedback.aggregate([
            { $match: { session: { $in: sessionIds }, answered: { $ne: false }, score: { $gt: 0 } } },
            {
              $group: {
                _id: '$category',
                avgCategoryScore: { $avg: '$score' },
                count: { $sum: 1 },
              },
            },
          ]);

          categoryAggregation.forEach((item) => {
            const key = item._id || 'General';
            skillMap[key] = {
              sum: Number(item.avgCategoryScore || 0) * (item.count || 1),
              count: item.count || 1,
            };
          });

          const weaknessAggregation = await Feedback.aggregate([
            { $match: { session: { $in: sessionIds } } },
            { $unwind: '$weaknesses' },
            {
              $group: {
                _id: '$weaknesses',
                frequency: { $sum: 1 },
                avgScore: { $avg: '$score' },
              },
            },
          ]);

          weaknessAggregation.forEach((item) => {
            if (!item._id) return;
            weaknessMap[item._id] = {
              frequency: item.frequency || 1,
              sum: Number(item.avgScore || 0) * (item.frequency || 1),
            };
          });
        }

        totalAnswers += await Answer.countDocuments({ user: objectUserId });
      } catch (dbErr) {
        console.log('[Analytics Aggregation DB Fallback]', dbErr.message);
      }
    }

    // In-memory fallback for interview sessions when DB is unavailable or empty
    if (userSessions.length === 0) {
      const memUserSessions = memorySessions.filter((s) => String(s.user) === String(userId));
      const memCompletedSessions = memUserSessions.filter((s) => s.status === 'completed');
      completedSessionIds = new Set(memCompletedSessions.map((s) => String(s._id || s.id)));

      memCompletedSessions.forEach((s, idx) => {
        const ts = s.createdAt ? new Date(s.createdAt).getTime() : idx;
        trendEntries.push({
          _ts: ts,
          date: s.createdAt ? new Date(s.createdAt).toISOString().split('T')[0] : `Session ${idx + 1}`,
          score: Number(s.overallScore || 0),
          role: s.targetRole || 'Software Engineer',
          type: s.interviewType || 'technical',
        });
      });

      const userMemAnswers = memoryAnswers.filter((a) => String(a.user) === String(userId));
      totalAnswers += userMemAnswers.length;

      const userMemSessionIds = new Set(memUserSessions.map((s) => String(s._id || s.id)));
      const userMemFeedback = memoryFeedback.filter((f) => userMemSessionIds.has(String(f.session)));
      userMemFeedback.forEach((fb) => {
        if (fb.answered !== false && (fb.score || 0) > 0) {
          addSkillMetric(skillMap, fb.category || 'General', fb.score || 0);
        }
        if (Array.isArray(fb.weaknesses)) {
          fb.weaknesses.forEach((w) => addWeaknessMetric(weaknessMap, w, fb.score || 0));
        }
      });
    }

    // -------------------------------------------------------------------
    // 2. Placement PYQ & Topic Aptitude Tests (AptitudeAttempt)
    // -------------------------------------------------------------------
    let aptitudeAttempts = [];
    if (mongoose.connection.readyState === 1) {
      try {
        aptitudeAttempts = await AptitudeAttempt.find({
          user: objectUserId,
          status: 'completed',
        })
          .select('company scorePercentage percentage totalQuestions totalAttempted topicBreakdown weakTopics completedAt createdAt startedAt')
          .lean();
      } catch (err) {
        console.warn('[Analytics AptitudeAttempt Fallback]', err.message);
      }
    }
    if (aptitudeAttempts.length === 0) {
      aptitudeAttempts = memoryAptitudeAttempts.filter(
        (a) => String(a.user) === String(userId) && a.status === 'completed'
      );
    }

    aptitudeAttempts.forEach((att) => {
      const pct = att.scorePercentage ?? att.percentage ?? 0;
      const scoreTen = Number((Number(pct) / 10).toFixed(1));
      const completedAt = att.completedAt || att.createdAt || att.startedAt;
      const ts = completedAt ? new Date(completedAt).getTime() : 0;

      trendEntries.push({
        _ts: ts,
        date: completedAt ? new Date(completedAt).toISOString().split('T')[0] : 'Recent',
        score: scoreTen,
        role: att.company || 'Placement Aptitude',
        type: 'aptitude',
      });

      totalAnswers += Number(att.totalAttempted || att.totalQuestions || 0);

      const breakdownList = Array.isArray(att.topicBreakdown)
        ? att.topicBreakdown
        : Array.isArray(att.evaluation?.topicBreakdown)
        ? att.evaluation.topicBreakdown
        : [];

      breakdownList.forEach((tb) => {
        if ((tb.total || 0) > 0) {
          addSkillMetric(skillMap, tb.topic || 'Aptitude', Number(((tb.accuracy || 0) / 10).toFixed(1)));
        }
      });

      if (Array.isArray(att.weakTopics)) {
        att.weakTopics.forEach((wt) => addWeaknessMetric(weaknessMap, wt, scoreTen));
      }
    });

    // -------------------------------------------------------------------
    // 3. Placement Drive Rounds (Diagnostic Aptitude, GD, Synced Rounds)
    // -------------------------------------------------------------------
    let userDrives = [];
    if (mongoose.connection.readyState === 1) {
      try {
        userDrives = await PlacementDrive.find({ user: objectUserId }).lean();
      } catch (err) {
        console.warn('[Analytics PlacementDrive Fallback]', err.message);
      }
    }
    if (userDrives.length === 0) {
      userDrives = memoryPlacementDrives.filter((d) => String(d.user) === String(userId));
    }

    userDrives.forEach((drive) => {
      const rounds = drive.rounds || {};
      const r1 = rounds.round1_aptitude;
      const r2 = rounds.round2_technical;
      const r3 = rounds.round3_gd;
      const r4 = rounds.round4_resume;

      // Round 1 Diagnostic Aptitude (avoid double-counting PYQ attempts already tallied above)
      const isDiagnosticAttempt =
        r1 &&
        r1.completedAt &&
        ((Array.isArray(r1.questions) && r1.questions.length > 0) || aptitudeAttempts.length === 0);

      if (isDiagnosticAttempt) {
        const scoreTen = toTenScale(r1.score || 0);
        const ts = new Date(r1.completedAt).getTime();
        trendEntries.push({
          _ts: ts,
          date: new Date(r1.completedAt).toISOString().split('T')[0],
          score: scoreTen,
          role: drive.targetRole || 'Placement Aptitude',
          type: 'placement_aptitude',
        });

        const qCount = Array.isArray(r1.questions) && r1.questions.length > 0 ? r1.questions.length : 15;
        totalAnswers += qCount;

        if (r1.breakdown) {
          const sections = [
            ['Quantitative Aptitude', r1.breakdown.quantitative],
            ['Logical Reasoning', r1.breakdown.logical],
            ['Verbal Ability', r1.breakdown.verbal],
          ];
          sections.forEach(([label, sec]) => {
            if (sec && (sec.total || 0) > 0) {
              const accTen = Number((((sec.score || 0) / sec.total) * 10).toFixed(1));
              addSkillMetric(skillMap, label, accTen);
            }
          });
        }
      }

      // Round 2 Technical (only if not already counted via a completed Session)
      if (r2 && r2.completedAt && (!r2.sessionId || !completedSessionIds.has(String(r2.sessionId)))) {
        const scoreTen = toTenScale(r2.score || 0);
        const ts = new Date(r2.completedAt).getTime();
        trendEntries.push({
          _ts: ts,
          date: new Date(r2.completedAt).toISOString().split('T')[0],
          score: scoreTen,
          role: drive.targetRole || 'Technical Round',
          type: 'placement_technical',
        });
        if (Array.isArray(r2.feedback?.weaknesses)) {
          r2.feedback.weaknesses.forEach((w) => addWeaknessMetric(weaknessMap, w, scoreTen));
        }
      }

      // Round 3 Group Discussion
      if (r3 && r3.completedAt) {
        const scoreTen = toTenScale(r3.score || 0);
        const ts = new Date(r3.completedAt).getTime();
        trendEntries.push({
          _ts: ts,
          date: new Date(r3.completedAt).toISOString().split('T')[0],
          score: scoreTen,
          role: r3.topic || drive.targetRole || 'Group Discussion',
          type: 'placement_gd',
        });
        const candidateTurns = Array.isArray(r3.transcript)
          ? r3.transcript.filter((m) => m.role === 'candidate').length
          : 0;
        totalAnswers += candidateTurns || 1;
        addSkillMetric(skillMap, 'Group Discussion', scoreTen);
        if (Array.isArray(r3.feedback?.weaknesses)) {
          r3.feedback.weaknesses.forEach((w) => addWeaknessMetric(weaknessMap, w, scoreTen));
        }
      }

      // Round 4 Resume Interview (only if not already counted via a completed Session)
      if (r4 && r4.completedAt && (!r4.sessionId || !completedSessionIds.has(String(r4.sessionId)))) {
        const scoreTen = toTenScale(r4.score || 0);
        const ts = new Date(r4.completedAt).getTime();
        trendEntries.push({
          _ts: ts,
          date: new Date(r4.completedAt).toISOString().split('T')[0],
          score: scoreTen,
          role: drive.targetRole || 'Resume Interview',
          type: 'placement_resume',
        });
        if (Array.isArray(r4.feedback?.weaknesses)) {
          r4.feedback.weaknesses.forEach((w) => addWeaknessMetric(weaknessMap, w, scoreTen));
        }
      }
    });

    // If candidate has completed 0 sessions/tests, return genuine empty metrics
    if (trendEntries.length === 0) {
      return res.json({
        summary: {
          totalSessions: 0,
          avgScore: 0,
          totalAnswers: 0,
          readinessLevel: 'Not Started',
        },
        scoreTrend: [],
        skillScores: [],
        weakTopics: [],
      });
    }

    const scoreTrend = trendEntries
      .sort((a, b) => a._ts - b._ts)
      .map(({ date, score, role, type }) => ({ date, score, role, type }));

    const totalSessions = scoreTrend.length;
    const scoreSum = scoreTrend.reduce((acc, item) => acc + (Number(item.score) || 0), 0);
    const avgScore = Number((scoreSum / totalSessions).toFixed(1));

    const skillScores = Object.entries(skillMap)
      .map(([skill, stats]) => ({
        skill,
        score: Number((stats.sum / stats.count).toFixed(1)),
        fullMark: 10,
      }))
      .sort((a, b) => b.score - a.score);

    const weakTopics = Object.entries(weaknessMap)
      .map(([topic, stats]) => ({
        topic,
        frequency: stats.frequency,
        avgScore: Number((stats.sum / stats.frequency).toFixed(1)),
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 6);

    return res.json({
      summary: {
        totalSessions,
        avgScore,
        totalAnswers,
        readinessLevel:
          avgScore >= 8 ? 'Interview Ready' : avgScore >= 6.5 ? 'Proficient' : 'Needs Practice',
      },
      scoreTrend,
      skillScores,
      weakTopics,
    });
  } catch (error) {
    console.error('[Analytics Error]', error);
    return res.status(500).json({ message: error.message || 'Failed to generate analytics dashboard.' });
  }
};
