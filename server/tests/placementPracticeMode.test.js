import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.TEST_MODE = 'true';
process.env.DISABLE_RATE_LIMIT = 'true';
process.env.NO_AUTO_START = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_super_secure_key_1234567890';

const { default: app } = await import('../server.js');
const { memoryUsers, generateToken } = await import('../controllers/authController.js');
const { memoryPlacementDrives } = await import('../controllers/placementController.js');
const { memorySessions } = await import('../controllers/sessionController.js');

describe('Placement Drive Practice Mode vs Official Mode Suite', () => {
  let candidateId;
  let candidateToken;
  let driveId;

  beforeAll(async () => {
    candidateId = new mongoose.Types.ObjectId().toString();
    const user = {
      _id: candidateId,
      id: candidateId,
      name: 'Practice Mode Candidate',
      email: `practice_mode_${Date.now()}@example.com`,
      role: 'user',
      targetRole: 'Full Stack Engineer',
    };
    memoryUsers.push(user);
    candidateToken = `Bearer ${generateToken(candidateId, user.name, user.email, user.targetRole, 'user')}`;
    memoryPlacementDrives.length = 0;

    const startRes = await request(app)
      .post('/api/placement/start')
      .set('Authorization', candidateToken)
      .send({ targetRole: 'Full Stack Engineer' });

    expect(startRes.status).toBe(201);
    driveId = startRes.body.drive._id;
  });

  test('locked Round 2, 3, and 4 reject official starts but allow Practice mode without touching unlock state', async () => {
    // Official starts on locked Round 2, 3, 4 must fail with 400
    const r2Official = await request(app)
      .post(`/api/placement/${driveId}/technical/start`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs', mode: 'official' });
    expect(r2Official.status).toBe(400);

    const r3Official = await request(app)
      .post(`/api/placement/${driveId}/gd/start`)
      .set('Authorization', candidateToken)
      .send({ mode: 'official' });
    expect(r3Official.status).toBe(400);

    const r4Official = await request(app)
      .post(`/api/placement/${driveId}/resume-round/start`)
      .set('Authorization', candidateToken)
      .send({ mode: 'official' });
    expect(r4Official.status).toBe(400);

    // Practice starts on locked Round 1, 2, 3, 4 must succeed
    const r1Practice = await request(app)
      .post(`/api/placement/${driveId}/aptitude/start`)
      .set('Authorization', candidateToken)
      .send({ mode: 'practice' });
    expect(r1Practice.status).toBe(200);
    expect(r1Practice.body.mode).toBe('practice');

    const r2Practice = await request(app)
      .post(`/api/placement/${driveId}/technical/start`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs', mode: 'practice' });
    expect(r2Practice.status).toBe(200);
    expect(r2Practice.body.mode).toBe('practice');
    expect(r2Practice.body.session.mode).toBe('practice');

    const r3Practice = await request(app)
      .post(`/api/placement/${driveId}/gd/start`)
      .set('Authorization', candidateToken)
      .send({ mode: 'practice' });
    expect(r3Practice.status).toBe(200);
    expect(r3Practice.body.mode).toBe('practice');

    const r4Practice = await request(app)
      .post(`/api/placement/${driveId}/resume-round/start`)
      .set('Authorization', candidateToken)
      .send({ mode: 'practice' });
    expect(r4Practice.status).toBe(200);
    expect(r4Practice.body.mode).toBe('practice');
    expect(r4Practice.body.session.mode).toBe('practice');

    // Verify official drive progression remained locked and untouched
    const driveRes = await request(app)
      .get(`/api/placement/${driveId}`)
      .set('Authorization', candidateToken);
    expect(driveRes.status).toBe(200);
    expect(driveRes.body.drive.rounds.round1_aptitude.attempts).toBe(0);
    expect(driveRes.body.drive.rounds.round2_technical.status).toBe('locked');
    expect(driveRes.body.drive.rounds.round3_gd.status).toBe('locked');
    expect(driveRes.body.drive.rounds.round4_resume.status).toBe('locked');
  });

  test('Practice Round 1 & Round 2 submissions save mode="practice" separately and never unlock next rounds or set technicalPassed', async () => {
    // Submit Round 1 practice
    const r1Submit = await request(app)
      .post(`/api/placement/${driveId}/aptitude/submit`)
      .set('Authorization', candidateToken)
      .send({ answers: {}, timeSpentSeconds: 30, mode: 'practice' });

    expect(r1Submit.status).toBe(200);
    expect(r1Submit.body.mode).toBe('practice');
    expect(r1Submit.body.result.mode).toBe('practice');
    expect(r1Submit.body.drive.practiceResults.round1_aptitude.length).toBe(1);
    expect(r1Submit.body.drive.rounds.round1_aptitude.attempts).toBe(0);
    expect(r1Submit.body.drive.rounds.round1_aptitude.passed).toBe(false);
    expect(r1Submit.body.drive.rounds.round2_technical.status).toBe('locked');

    // Start Practice Round 2, generate & submit coding answers
    const r2Practice = await request(app)
      .post(`/api/placement/${driveId}/technical/start`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs', mode: 'practice' });
    const practiceSessionId = r2Practice.body.sessionId;

    const genRes = await request(app)
      .post(`/api/sessions/${practiceSessionId}/technical/generate`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs' });
    expect(genRes.status).toBe(201);
    const firstProblem = genRes.body.problems[0];

    const subRes = await request(app)
      .post(`/api/sessions/${practiceSessionId}/technical/submit`)
      .set('Authorization', candidateToken)
      .send({
        problemId: firstProblem._id,
        language: 'javascript',
        code: 'function solve(arr) { return arr.slice().reverse(); }',
      });
    expect(subRes.status).toBe(200);
    expect(subRes.body.mode).toBe('practice');
    expect(subRes.body.sessionProgress.technicalPassed).toBe(false);

    const practiceSessionObj = memorySessions.find((s) => String(s._id) === String(practiceSessionId));
    expect(practiceSessionObj.technicalPassed).toBe(false);
  });

  test('exhausted official attempts disable official Round 2 while Practice mode remains open', async () => {
    const drive = memoryPlacementDrives.find((d) => String(d._id) === String(driveId));
    drive.rounds.round1_aptitude.passed = true;
    drive.rounds.round1_aptitude.status = 'completed';
    drive.rounds.round2_technical.status = 'unlocked';
    drive.rounds.round2_technical.attempts = 3;
    drive.rounds.round2_technical.maxAttempts = 3;
    drive.rounds.round2_technical.passed = false;

    const officialBlocked = await request(app)
      .post(`/api/placement/${driveId}/technical/start`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs', mode: 'official' });
    expect(officialBlocked.status).toBe(400);
    expect(officialBlocked.body.message).toMatch(/Maximum retry limit/i);

    const practiceAllowed = await request(app)
      .post(`/api/placement/${driveId}/technical/start`)
      .set('Authorization', candidateToken)
      .send({ companyId: 'tcs', mode: 'practice' });
    expect(practiceAllowed.status).toBe(200);
    expect(practiceAllowed.body.mode).toBe('practice');
  });
});

