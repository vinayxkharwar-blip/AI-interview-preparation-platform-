import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    transcript: {
      type: String,
      required: true,
    },
    audioUrl: {
      type: String,
      default: '',
    },
    answerType: {
      type: String,
      enum: ['text', 'audio'],
      default: 'text',
    },
    status: {
      type: String,
      enum: ['answered', 'no_answer'],
      default: 'answered',
    },
    speechSeconds: {
      type: Number,
      default: null,
    },
    noSpeechProb: {
      type: Number,
      default: null,
    },
    avgLogprob: {
      type: Number,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    evaluationStatus: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED'],
      default: 'PENDING',
    },
    language: {
      type: String,
      default: '',
    },
    code: {
      type: String,
      default: '',
    },
    companyId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

answerSchema.index({ session: 1, question: 1 });
answerSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Answer', answerSchema);
