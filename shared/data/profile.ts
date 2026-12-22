export interface EducationEntry {
  degree: string
  school: string
  years: string
  honors?: string
}

// The owner's AI Engineer resume (2026-12-18) is the source for this file and
// for skills.ts, experience.ts and resume.ts: the site, the chatbot and the
// resume page all read them, so the wording here is the resume's own.
export const profile = {
  name: 'Genessis S. Contreras',
  title: 'AI Engineer',
  /** The line beside the title in the resume's header. */
  tagline: 'Generative AI, LLM Apps & Full Stack',
  /** The resume's summary, word for word (first person). */
  summary:
    'AI engineer who builds generative AI into real products, with almost 2 years of full-stack experience in TypeScript, React, Node.js and Python. At Hytel I lead the Flinki web app and tune its LLM features on Gemini and Claude: prompts, context, tool calling, grounding and the checks around them. I also built a RAG pipeline on Vertex AI.',
  location: 'Bacoor City, Cavite',
  email: 'genesis060102@gmail.com',
  phone: '+63 991 397 4400',
  linkedinUrl: 'https://www.linkedin.com/in/genessis-contreras-28320a375/',
  githubUrl: 'https://github.com/soominjo',
  portfolioUrl: 'https://genessis-contreras.vercel.app',
  /** What the resume lists under Education. */
  education: [
    {
      degree: 'Bachelor of Science in Information Technology',
      school: 'Cavite State University - Bacoor City Campus',
      years: '2021 - 2025',
      honors: 'Graduated with Honors',
    },
  ] satisfies EducationEntry[],
  /** Left off the resume; the chatbot can still answer about it. */
  earlierEducation: [
    {
      degree: 'Information Communications Technology',
      school: 'Theresian School of Cavite',
      years: '2019 - 2021',
    },
  ] satisfies EducationEntry[],
  training: ['Software Engineering Bootcamp', 'AI Enablement Bootcamp', 'Odoo Seminar'],
  certifications: ['Introduction to Cybersecurity (Cisco)', 'Endpoint Security (Cisco)'],
}
