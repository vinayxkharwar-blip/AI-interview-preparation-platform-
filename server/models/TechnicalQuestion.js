import mongoose from 'mongoose';

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    output: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    expected: { type: String, default: '' },
  },
  { _id: false }
);

const technicalQuestionSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    questionNumber: {
      type: Number,
      required: true,
    },
    round: {
      type: String,
      default: 'technical',
    },
    companyId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['coding', 'concept'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    topic: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    statement: {
      type: String,
      required: true,
    },
    constraints: [{ type: String }],
    examples: [exampleSchema],
    testCases: [testCaseSchema],
    timeLimitMin: {
      type: Number,
      default: 20,
    },
    tags: [{ type: String }],
    verified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

technicalQuestionSchema.index({ session: 1, questionNumber: 1 });

export default mongoose.model('TechnicalQuestion', technicalQuestionSchema);

