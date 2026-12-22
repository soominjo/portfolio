export interface SkillGroup {
  category: string
  icon: string
  skills: string[]
}

// The resume's seven Technical Skills lines, word for word and in its order.
// The Tech Stack block draws a logo for a name techIcons.ts knows and shows
// the rest by name, so a renamed skill needs its name added there too.
export const skillGroups: SkillGroup[] = [
  {
    category: 'AI & LLM',
    icon: '◎',
    skills: [
      'Generative AI',
      'LLM integration',
      'Gemini',
      'Claude (Anthropic API)',
      'Vertex AI',
      'Genkit',
      'prompt engineering',
      'tool/function calling',
      'structured outputs (Zod)',
      'RAG',
      'embeddings',
      'vector search',
      'Cloud Vision OCR',
    ],
  },
  {
    category: 'AI Quality & Safety',
    icon: '◉',
    skills: [
      'grounding',
      'guardrails',
      'prompt regression tests',
      'output validation and retries',
      'HTML/CSS sanitization',
      'sandboxed rendering',
      'quotas and kill switches',
    ],
  },
  {
    category: 'Languages',
    icon: '◬',
    skills: ['TypeScript', 'JavaScript', 'Python', 'SQL', 'PHP', 'Dart', 'HTML', 'CSS'],
  },
  {
    category: 'Frontend',
    icon: '⬡',
    skills: ['React', 'Next.js', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'TanStack Query', 'Zustand', 'Flutter'],
  },
  {
    category: 'Backend & Data',
    icon: '◈',
    skills: [
      'Node.js',
      'Fastify',
      'Express',
      'tRPC',
      'Django',
      'Laravel',
      'REST APIs',
      'Prisma',
      'PostgreSQL',
      'MySQL',
      'SQLite',
      'Supabase',
      'Firebase',
      'pandas',
      'Stripe',
    ],
  },
  {
    category: 'Cloud & DevOps',
    icon: '△',
    skills: ['Google Cloud (GCP)', 'Docker', 'Vercel', 'GitHub Actions CI/CD', 'Sentry', 'Git'],
  },
  {
    category: 'Testing & Process',
    icon: '◇',
    skills: [
      'Vitest',
      'React Testing Library',
      'Playwright',
      'manual QA',
      'Agile/Scrum',
      'Claude Code',
      'Codex',
    ],
  },
]
