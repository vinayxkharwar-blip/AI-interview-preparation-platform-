import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.TEST_MODE = 'true';
process.env.DISABLE_RATE_LIMIT = 'true';
process.env.NO_AUTO_START = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_super_secure_key_1234567890';

const { default: app } = await import('../server.js');
const { memoryUsers, generateToken } = await import('../controllers/authController.js');
const { memoryAptitudeQuestions, memoryAptitudeAttempts } = await import('../services/aptitudePYQService.js');
const { memoryPlacementDrives } = await import('../controllers/placementController.js');

describe('Placement Area Analytics Update Suite', () => {
  let candidateAId;
  let candidateAToken;
  let candidateBId;
  let candidateBToken;

  beforeAll(() => {
    candidateAId = new mongoose.Types.ObjectId().toString();
    candidateBId = new mongoose.Types.ObjectId().toString();

    const userA = {
      _id: candidateAId,
      id: candidateAId,
      name: 'Placement Candidate A',
      email: `placement_a_${Date.now()}@example.com`,
      role: 'user',
      targetRole: 'Full Stack Engineer',
    };
    const userB = {
      _id: candidateBId,
      id: candidateBId,
      name: 'Placement Candidate B',
      email: `placement_b_${Date.now()}@example.com`,
      role: 'user',
      targetRole: 'Backend Engineer',
    };

    memoryUsers.push(userA, userB);
    candidateAToken = `Bearer ${generateToken(candidateAId, userA.name, userA.email, userA.targetRole, 'user')}`;
    candidateBToken = `Bearer ${generateToken(candidateBId, userB.name, userB.email, userB.targetRole, 'user')}`;

    memoryAptitudeAttempts.length = 0;
    memoryPlacementDrives.length = 0;

    memoryAptitudeQuestions.push({
      _id: new mongoose.Types.ObjectId().toString(),
      company: 'TCS',
      examName: 'TCS NQT',
      examYear: 2024,
      topic: 'Quantitative Aptitude',
      subtopic: 'Percentages',
      difficulty: 'Medium',
      questionText: 'What is 25% of 400?',
      options: ['50', '100', '150', '200'],
      correctAnswer: '100',
      explanation: '25% of 400 = 100.',
      verificationStatus: 'verified',
      isActive: true,
    });
  });

  test('completing a Placement PYQ test updates both /api/aptitude/analytics and /api/analytics/dashboard immediately', async () => {
    // 1. Start PYQ test
    const startRes = await request(app)
      .post('/api/aptitude/tests/start')
      .set('Authorization', candidateAToken)
      .send({ company: 'TCS', questionCount: 1 });

    expect(startRes.status).toBe(201);
    const { testId, questions } = startRes.body;
    expect(questions.length).toBeGreaterThanOrEqual(1);

    const serverAttempt = memoryAptitudeAttempts.find((a) => String(a._id) === String(testId));
    const firstQId = String(questions[0].questionId);
    const serverQ = serverAttempt?.questions?.find((q) => String(q.questionId) === firstQId);
    const expectedTopic = serverQ?.topic || questions[0].topic;

    const answers = {};
    answers[firstQId] = serverQ?.correctAnswer || '100';

    // 2. Submit PYQ test
    const submitRes = await request(app)
      .post(`/api/aptitude/tests/${testId}/submit`)
      .set('Authorization', candidateAToken)
      .send({ answers, timeSpentSeconds: 45 });

    expect(submitRes.status).toBe(200);
    expect(submitRes.body.passed).toBe(true);
    expect(submitRes.body.percentage).toBe(100);

    // 3. Verify Placement Aptitude Analytics updates (including categoryStats from topicBreakdown)
    const aptAnalyticsRes = await request(app)
      .get('/api/aptitude/analytics')
      .set('Authorization', candidateAToken);

    expect(aptAnalyticsRes.status).toBe(200);
    expect(aptAnalyticsRes.body.analytics.totalTests).toBe(1);
    expect(aptAnalyticsRes.body.analytics.averageScore).toBe(100);
    expect(aptAnalyticsRes.body.analytics.categoryStats[expectedTopic]).toEqual({
      total: 1,
      correct: 1,
      incorrect: 0,
      accuracy: 100,
    });

    // 4. Verify Main Dashboard Analytics (/api/analytics/dashboard) updates with Placement result
    const dashboardRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', candidateAToken);

    expect(dashboardRes.status).toBe(200);
    expect(dashboardRes.body.summary.totalSessions).toBe(1);
    expect(dashboardRes.body.summary.avgScore).toBe(10);
    expect(dashboardRes.body.summary.totalAnswers).toBe(1);
    expect(dashboardRes.body.scoreTrend.length).toBe(1);
    expect(dashboardRes.body.scoreTrend[0].type).toBe('aptitude');
    expect(dashboardRes.body.skillScores.some((s) => s.skill === expectedTopic && s.score === 10)).toBe(true);
  });

  test('completing a Diagnostic Placement Aptitude test updates /api/analytics/dashboard and preserves user isolation', async () => {
    const startDriveRes = await request(app)
      .post('/api/placement/start')
      .set('Authorization', candidateAToken)
      .send({ targetRole: 'Full Stack Engineer' });

    expect(startDriveRes.status).toBe(201);
    const driveId = startDriveRes.body.drive._id;

    const startAptRes = await request(app)
      .post(`/api/placement/${driveId}/aptitude/start`)
      .set('Authorization', candidateAToken);

    expect(startAptRes.status).toBe(200);

    const submitDiagRes = await request(app)
      .post(`/api/placement/${driveId}/aptitude/submit`)
      .set('Authorization', candidateAToken)
      .send({ answers: {}, timeSpentSeconds: 60 });

    expect(submitDiagRes.status).toBe(200);

    const dashboardResA = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', candidateAToken);

    expect(dashboardResA.status).toBe(200);
    expect(dashboardResA.body.summary.totalSessions).toBe(2);
    expect(dashboardResA.body.scoreTrend.some((t) => t.type === 'placement_aptitude')).toBe(true);

    // User B remains strictly isolated with empty analytics
    const dashboardResB = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', candidateBToken);

    expect(dashboardResB.status).toBe(200);
    expect(dashboardResB.body.summary.totalSessions).toBe(0);
    expect(dashboardResB.body.summary.totalAnswers).toBe(0);
    expect(dashboardResB.body.scoreTrend).toEqual([]);
  });
});

