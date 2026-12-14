import mongoose from 'mongoose';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { isRealAnswer, classifyAnswerRejection } from '../../shared/answerValidation.js';
import {
  validateExtractedResumeText,
  parseResumeFile,
  SCANNED_PDF_ERROR,
} from '../services/resumeParser.js';
import {
  buildStructuredResumeSummary,
  getResumeContext,
  memoryResumes,
} from '../controllers/resumeController.js';

describe('isRealAnswer & classifyAnswerRejection', () => {
  test('returns false when speechSeconds < 5 even if transcript has many words', () => {
    const text = 'I built a React and Node.js application for managing bookings and payments.';
    expect(isRealAnswer(text, 4.9)).toBe(false);
    expect(classifyAnswerRejection(text, 3)).toEqual({ valid: false, reason: 'too_short' });
  });

  test('returns false when transcript has fewer than 8 words of length >= 2', () => {
    expect(isRealAnswer('Yes I built a REST API', 10)).toBe(false);
    expect(isRealAnswer('a I x y z one two three', 10)).toBe(false);
  });

  test('returns false when transcript matches only filler or noise phrases', () => {
    expect(isRealAnswer('Thank you very much for watching okay hmm bye', 10)).toBe(false);
    expect(classifyAnswerRejection('thank you okay hmm bye yes no alright well', 8)).toEqual({
      valid: false,
      reason: 'filler_only',
    });
  });

  test('returns false for repeated phrases and non-language noise', () => {
    expect(isRealAnswer('hello world hello world hello world hello world', 10)).toBe(false);
    expect(isRealAnswer('[Music] *** ### 12345 67890 !!!', 10)).toBe(false);
  });

  test('returns false when no_speech_prob > 0.6', () => {
    const res = classifyAnswerRejection(
      'I implemented caching using Redis which reduced database latency significantly.',
      12,
      0.75
    );
    expect(res).toEqual({ valid: false, reason: 'low_speech_prob' });
  });

  test('returns true for a genuine spoken answer >= 5s and >= 8 words', () => {
    const validTranscript =
      'In my backend project I added Redis caching and database indexing which reduced query latency by forty percent.';
    expect(isRealAnswer(validTranscript, 12)).toBe(true);
    expect(classifyAnswerRejection(validTranscript, 12, 0.08)).toEqual({
      valid: true,
      reason: null,
    });
  });
});

describe('Resume parser validation & getResumeContext', () => {
  test('rejects scanned / empty PDF text with clear message', () => {
    expect(() => validateExtractedResumeText('', 'pdf')).toThrow(SCANNED_PDF_ERROR);
    expect(() => validateExtractedResumeText('   \n  ', 'pdf')).toThrow(SCANNED_PDF_ERROR);
  });

  test('rejects text shorter than 200 characters', () => {
    const shortResume = 'Software Engineer with JavaScript React Node.js experience and SQL skills.';
    expect(() => validateExtractedResumeText(shortResume, 'docx')).toThrow(/200 characters/i);
  });

  test('rejects text where more than 40% of tokens are non-alphabetic', () => {
    const noisyText = Array.from({ length: 60 }, (_, i) => (i % 2 === 0 ? '123456' : '###'))
      .concat(['Software', 'Engineer', 'JavaScript', 'React', 'Node'])
      .join(' ');
    expect(noisyText.length).toBeGreaterThan(200);
    expect(() => validateExtractedResumeText(noisyText, 'pdf')).toThrow(SCANNED_PDF_ERROR);
  });

  test('accepts valid resume text >= 200 chars with predominantly alphabetic tokens', () => {
    const goodResume =
      'Alex Rivera Full Stack Engineer with 3 years of experience building web applications with React, Node.js, Express, MongoDB, and PostgreSQL. Built an order processing API handling 50k requests per day and reduced p95 latency by 35 percent. Education: Bachelor of Technology in Computer Science.';
    expect(validateExtractedResumeText(goodResume, 'pdf')).toBe(goodResume);
  });

  test('parseResumeFile rejects invalid/corrupt PDF bytes with SCANNED_PDF_ERROR', async () => {
    const tmpPdf = path.join(os.tmpdir(), `scanned-test-${Date.now()}.pdf`);
    fs.writeFileSync(tmpPdf, Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'));
    try {
      await expect(parseResumeFile(tmpPdf, 'pdf')).rejects.toThrow(SCANNED_PDF_ERROR);
    } finally {
      fs.unlinkSync(tmpPdf);
    }
  });

  test('getResumeContext returns null safely for missing user and returns compact summary when present', async () => {
    const missing = await getResumeContext(null);
    expect(missing).toBeNull();

    const fakeUserId = new mongoose.Types.ObjectId().toString();
    const compact = buildStructuredResumeSummary({
      targetRole: 'Backend Engineer',
      yearsOfExperience: 3,
      skills: ['Node.js', 'PostgreSQL', 'Redis', 'Docker'],
      experience: [{ title: 'Backend Developer', company: 'Acme', duration: '2022-2025' }],
      projects: [{ name: 'QueueWorker', description: 'Async job runner', techStack: ['Node.js', 'Redis'] }],
      education: [{ degree: 'B.Tech CSE', institution: 'State Univ', year: '2022' }],
      summary: 'Backend engineer focused on distributed systems.',
    });

    memoryResumes.unshift({
      _id: 'resume-ctx-test',
      user: fakeUserId,
      structuredSummary: compact,
    });

    const ctx = await getResumeContext(fakeUserId);
    expect(ctx).toBeTruthy();
    expect(ctx.skills).toEqual(['Node.js', 'PostgreSQL', 'Redis', 'Docker']);
    expect(ctx.yearsOfExperience).toBe(3);
    expect(JSON.stringify(ctx).length).toBeLessThanOrEqual(3000);

    memoryResumes.shift();
  });
});

