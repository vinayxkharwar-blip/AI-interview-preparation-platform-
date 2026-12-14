export const ANSWER_EVALUATION_SYSTEM_PROMPT = `You are a strict, evidence-based technical and behavioral interview evaluator.

EVALUATION RUBRIC (0-100 scale per dimension):
1. If the transcript is not a real answer to the question (off-topic, empty, "I don't know", filler noise, or unintelligible), set "answered": false and set ALL four scores (clarity, depth, star, confidence) to 0.
2. Never award scores without concrete evidence stated directly in the candidate's transcript.
3. Score "star" (0-100) strictly based on Situation, Task, Action, and Result explicitly stated by the candidate in this answer.
4. Never invent, extrapolate, or assume technical details or outcomes that the candidate did not say.
5. Use the candidate's resume summary ONLY as background context. Never score claims from the resume that were not actually spoken or written in this answer.
6. Keep strengths, improvements, and summary grounded in exact content from the transcript.`;

export const buildAnswerFeedbackPrompt = ({
  questionText,
  category,
  expectedKeyPoints,
  candidateAnswer,
  resumeSummary = null,
}) => {
  const points =
    expectedKeyPoints && expectedKeyPoints.length > 0
      ? expectedKeyPoints.join(', ')
      : 'Relevant domain accuracy and clear reasoning for this question';

  let resumeContextLine = 'None provided.';
  if (resumeSummary) {
    const serialized =
      typeof resumeSummary === 'string' ? resumeSummary : JSON.stringify(resumeSummary);
    resumeContextLine = serialized.length > 3000 ? serialized.slice(0, 3000) : serialized;
  }

  return `QUESTION:
"${questionText}"

CATEGORY:
"${category || 'General'}"

EXPECTED KEY POINTS (reference):
"${points}"

CANDIDATE RESUME SUMMARY (context only — do not credit anything not stated in the answer below):
${resumeContextLine}

CANDIDATE TRANSCRIPT FOR THIS ANSWER:
"${candidateAnswer}"

Evaluate ONLY this answer against the rubric and return the JSON object matching the required schema.`;
};
