import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
    },
    targetRole: {
      type: String,
      required: true,
    },
    interviewType: {
      type: String,
      enum: ['technical', 'hr', 'behavioral'],
      default: 'technical',
    },
    difficulty: {
      type: String,
      enum: ['junior', 'mid', 'senior', 'lead'],
      default: 'mid',
    },
    totalQuestions: {
      type: Number,
      default: 5,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
    overallScore: {
      type: Number,
      default: 0,
    },
    categoryBreakdown: [
      {
        category: String,
        score: Number,
      },
    ],
    focusTopic: {
      type: String,
      default: null,
    },
    previousScore: {
      type: Number,
      default: null,
    },
    companyId: {
      type: String,
      default: null,
    },
    mode: {
      type: String,
      enum: ['official', 'practice'],
      default: 'official',
    },
    technicalPassed: {
      type: Boolean,
      default: false,
    },
    cameraOffSeconds: {
      type: Number,
      default: 0,
    },
    totalDurationSeconds: {
      type: Number,
      default: 0,
    },
    allUnanswered: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ user: 1, createdAt: -1 });
sessionSchema.index({ user: 1, status: 1 });

export default mongoose.model('Session', sessionSchema);
