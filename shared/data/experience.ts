import type { Experience } from '../types/experience'

// Roles, dates and bullets are the resume's, word for word and in its order.
// The bullets are in the first person; the chatbot restates them in the third.
export const experience: Experience[] = [
  {
    id: 'hytel',
    year: 'March 2026 - Present',
    role: 'Software Engineer (Lead, Flinki)',
    company: 'Hytel Pte. Ltd.',
    current: true,
    highlights: [
      'Lead the Flinki web app (flinki.co), a sports achievement platform, with a cross-functional team in Agile sprints: planning, daily stand-ups, backlog refinement and code reviews.',
      'The client picked my prototype over the ones other developers built, which helped the company sign Flinki, now its largest project. I later migrated it into the production monorepo (pnpm, Turborepo).',
      "Tune the prompts, context and tool calling behind Flinki's AI chatbot and LLM-powered features, so responses stay on task and grounded in each user's own data.",
      'Built CV Studio, a chat-based AI CV builder, and started the AI chat that turns text, photos and voice notes into achievement posts, tuning their output for quality, safety and cost.',
      'Kept the AI features reliable in production with usage quotas, a kill switch, retries for rate-limit and capacity errors, and logging for failures that used to go unnoticed.',
      'Built Premium billing on Stripe: embedded checkout, webhooks that keep subscriptions in sync through renewals, failed payments and cancellations, plus trials, referrals and admin tools.',
      'Collaborated across the full software development life cycle (SDLC) in a fast-paced startup, delivering features from requirements gathering through release and post-release maintenance.',
      'Spent my first months as a QA engineer on 5 products (CADpractice, Switchboard, Reviva, Mythica and Talent Management System): functional, regression and responsive testing.',
    ],
    techStack: ['React', 'TypeScript', 'Node.js', 'Fastify', 'PostgreSQL', 'Prisma', 'Gemini', 'Claude', 'Genkit', 'Stripe'],
  },
  {
    id: 'inner-sparc-realty',
    year: 'March 2025 - March 2026',
    role: 'Full Stack Developer (promoted from IT Intern)',
    company: 'Inner SPARC Realty Corporation',
    current: false,
    highlights: [
      'As the only developer, built the Commission Monitoring System: sales records, commission computation, tranche invoices, receivables tracking and a top-sellers board.',
      "Migrated the company's sales and commission records from Excel and rolled the system out to 100+ users; automating invoices and commissions improved operational efficiency by 30%.",
      'Built role-based access for every level from sales agents to the CEO, so each person sees only what they need.',
      'Trained sales managers, team leaders and agents to use the system.',
      'Handled QA myself, testing each feature and release before it reached users.',
      "Served as the company's in-house IT consultant and support.",
      'Contributed to a Leads Management System for tracking buyers through the sales pipeline.',
    ],
    techStack: ['Python', 'Django', 'SQLite', 'Tailwind CSS', 'pandas'],
  },
]
