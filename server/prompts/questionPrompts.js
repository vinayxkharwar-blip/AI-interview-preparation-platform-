export const buildQuestionGenerationPrompt = ({ parsedResume, targetRole, interviewType, difficulty, count = 5, focusTopic }) => {
  let resumeSummary = 'No resume provided. Generate standard role-focused questions.';
  if (parsedResume) {
    const compact = {
      skills: Array.isArray(parsedResume.skills) ? parsedResume.skills.slice(0, 20) : [],
      roles: Array.isArray(parsedResume.roles) ? parsedResume.roles.slice(0, 4) : [],
      projects: Array.isArray(parsedResume.projects) ? parsedResume.projects.slice(0, 3) : [],
      education: Array.isArray(parsedResume.education) ? parsedResume.education.slice(0, 2) : [],
      yearsOfExperience: parsedResume.yearsOfExperience ?? 0,
      summary: parsedResume.summaryText || parsedResume.summary || '',
    };
    const serialized = JSON.stringify(compact, null, 2);
    resumeSummary = serialized.length > 3000 ? serialized.slice(0, 3000) : serialized;
  }

  const focusInstruction = focusTopic
    ? `\nCRITICAL FOCUS REQUIREMENT:\n- Weak Topic Focus: "${focusTopic}"\n- ALL ${count} questions MUST strictly center around testing, probing, and improving candidate proficiency in "${focusTopic}". Do NOT generate unrelated general questions.\n`
    : '';

  return `You are a Senior Technical Interviewer and Hiring Manager.
Generate ${count} personalized interview questions for a candidate based on the parameters below.

Parameters:
- Target Role: ${targetRole}
- Interview Type: ${interviewType} (technical, hr, or behavioral)
- Difficulty Level: ${difficulty} (junior, mid, senior, lead)${focusInstruction}

Candidate Resume Context:
${resumeSummary}

Requirements:
1. Generate exactly ${count} questions.
2. Tailor questions to the candidate's actual skills, experience, or role expectations.${focusTopic ? ` All questions must focus on "${focusTopic}".` : ''}
3. For technical interviews, include coding/architecture/system design/problem-solving questions.
4. For behavioral interviews, use the STAR format framework.
5. Return ONLY a valid JSON object with the following schema:
{
  "questions": [
    {
      "questionNumber": 1,
      "questionText": "string",
      "category": "string",
      "expectedKeyPoints": ["string"],
      "hints": ["string"]
    }
  ]
}`;
};
