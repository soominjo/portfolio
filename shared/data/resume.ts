// What the resume page shows that the rest of the site words differently: the
// resume's own Key Projects and its one-line certifications, word for word.

export interface ResumeKeyProject {
  /** The project's id in projects.ts. */
  id: string
  title: string
  /** Where it was built, shown beside the title. */
  context: string
  description: string
  stack: string[]
}

export const resumeKeyProjects: ResumeKeyProject[] = [
  {
    id: 'flinki',
    title: 'Flinki',
    context: 'Hytel',
    description:
      'AI-powered sports platform where athletes log achievements and workouts, sync their wearables and build a shareable sports CV.',
    stack: ['React', 'TypeScript', 'Node.js', 'Fastify', 'PostgreSQL', 'Prisma', 'Gemini', 'Claude', 'Genkit', 'Stripe'],
  },
  {
    id: 'commission-monitoring-system',
    title: 'Commission Monitoring System',
    context: 'Inner SPARC Realty, sole developer',
    description:
      "Internal platform that computes agent commissions, generates tranche invoices and tracks receivables for a realty company's 100+ users.",
    stack: ['Python', 'Django', 'SQLite', 'Tailwind CSS', 'pandas'],
  },
]

/** The resume's Certifications line; profile.ts lists the same two one by one. */
export const RESUME_CERTIFICATIONS = 'Introduction to Cybersecurity and Endpoint Security (Cisco)'

/** The resume PDF itself, served from the app's public folder for the Download button. */
export const RESUME_PDF_PATH = '/Genessis_Contreras_AI_Engineer_Resume.pdf'
