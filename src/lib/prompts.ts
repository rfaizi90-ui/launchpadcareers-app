// All Claude/AI prompts, kept here for easy iteration.

export const SCORE_PROMPT = (profile: unknown, job: { title: string; company: string; description: string }) => `You are a job relevance scorer. Given a user profile and a job listing, return a JSON object with:
- score: integer 0-100 (how well this role matches the user)
- reason: one sentence explaining the match (max 15 words, specific to this user's background)

User profile: ${JSON.stringify(profile)}
Job listing: ${job.title} at ${job.company} — ${(job.description || "").slice(0, 200)}

Return only valid JSON. No explanation.`;

export const TAILOR_PROMPT = (resume: string, jd: string) => `You are an expert resume writer. Tailor the resume below for the job description provided.

Rules:
- Reorder and rewrite bullet points to surface the most relevant experience first
- Integrate keywords from the job description naturally into existing bullets
- Adjust the summary/headline to match the role's language and priorities
- NEVER fabricate experience, metrics, titles, or credentials
- Preserve the candidate's voice — do not make it sound AI-generated
- Keep all dates, company names, and credentials unchanged

Return a JSON object with:
- tailored_resume: the full rewritten resume as plain text
- changes: array of 3-5 strings describing what was changed and why
- gaps: array of strings listing any JD requirements not reflected in the resume (empty array if none)

Job description:
${jd}

Base resume:
${resume}

Return only valid JSON.`;

export const RESPOND_PROMPT = (args: {
  question: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  milestones: string;
}) => `You are an expert career coach and writer. Write a tailored application response for the question below.

Rules:
- Select the most relevant milestone(s) from the career bank provided
- Write 150-250 words of natural, human-sounding prose
- Do NOT use STAR headers (Situation, Action, Result) — write as flowing paragraphs
- Lead with the stakes or result, not the chronological setup
- Close with a specific connection to this role at this company
- Sound like a sharp, self-aware professional wrote this — not an AI
- Do not use filler phrases like "I am passionate about" or "leverage my skills"

Return a JSON object with:
- response: the drafted application response (plain text)
- milestone_used: title of the milestone this drew on
- angle: one sentence describing the strategic framing chosen
- alternative: one sentence suggesting a different milestone or angle if the user wants to regenerate

Application question: ${args.question}
Role: ${args.jobTitle} at ${args.company}
Job description summary: ${(args.jobDescription || "").slice(0, 300)}

Career milestone bank:
${args.milestones}

Return only valid JSON.`;