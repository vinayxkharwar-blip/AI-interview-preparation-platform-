import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    answer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Answer',
      required: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    answered: {
      type: Boolean,
      default: true,
    },
    subScores: {
      clarity: { type: Number, min: 0, max: 100, default: null },
      depth: { type: Number, min: 0, max: 100, default: null },
      star: { type: Number, min: 0, max: 100, default: null },
      confidence: { type: Number, min: 0, max: 100, default: null },
    },
    summary: {
      type: String,
      default: '',
    },
    rawModelOutput: {
      type: String,
      default: '',
    },
    validatedResult: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    evaluationStatus: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED'],
      default: 'COMPLETED',
      index: true,
    },
    evaluationSource: {
      type: String,
      enum: ['openai', 'mock', 'heuristic', 'none'],
      default: 'openai',
    },
    evaluationError: {
      type: String,
      default: '',
    },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    suggestion: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: 'General',
    },
    companyId: {
      type: String,
      default: null,
      index: true,
    },
    correctness: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    complexity: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    clarity: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    communication: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    tip: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ session: 1 });
feedbackSchema.index({ answer: 1 });

export default mongoose.model('Feedback', feedbackSchema);
