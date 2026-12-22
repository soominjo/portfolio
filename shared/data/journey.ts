// The career path, oldest stage first: what the chatbot tells today and what
// the journey graph will draw later.
//
// Every period marked `periodConfirmed: false` is a placeholder the owner will
// correct. Until he does, it must not be stated as fact: the chatbot leaves
// those periods out and gives only the stage and its note.

export type JourneyKind = 'internship' | 'role' | 'training'

export interface JourneyStage {
  id: string
  title: string
  org: string
  kind: JourneyKind
  /** When the stage ran. A placeholder unless `periodConfirmed` is true. */
  period: string
  /** True once the owner has confirmed `period`; only then may it be shown as fact. */
  periodConfirmed: boolean
  note: string
}

export const journey: JourneyStage[] = [
  {
    id: 'it-intern',
    title: 'IT Intern',
    org: 'Inner SPARC Realty Corporation',
    kind: 'internship',
    period: 'Mar 2025 – May 2025',
    periodConfirmed: false,
    note: 'Started as an IT intern and was promoted to Full Stack Developer.',
  },
  {
    id: 'full-stack-developer',
    title: 'Full Stack Developer',
    org: 'Inner SPARC Realty Corporation',
    kind: 'role',
    period: 'Jun 2025 – Mar 2026',
    periodConfirmed: false,
    note: 'Only developer of the Commission Monitoring System, rolled out to 100+ users.',
  },
  {
    id: 'software-engineering-bootcamp',
    title: 'Software Engineering Bootcamp',
    org: 'Hytel',
    kind: 'training',
    period: 'Feb 2026',
    periodConfirmed: false,
    note: 'About one month, before joining Hytel. Built the RAG pipeline and ticket OCR for Maneho.ai.',
  },
  {
    id: 'qa-engineer',
    title: 'QA Engineer',
    org: 'Hytel Pte. Ltd.',
    kind: 'role',
    period: 'Mar 2026 – May 2026',
    periodConfirmed: false,
    note: 'First months at Hytel: functional, regression and responsive testing on 5 products.',
  },
  {
    id: 'ai-enablement-bootcamp',
    title: 'AI Enablement Bootcamp',
    org: 'Hytel',
    kind: 'training',
    period: '2026',
    periodConfirmed: true,
    note: 'Taken after joining Hytel.',
  },
  {
    id: 'lead-flinki',
    title: 'Software Engineer (Lead, Flinki)',
    org: 'Hytel Pte. Ltd.',
    kind: 'role',
    period: 'Jun 2026 – Present',
    periodConfirmed: false,
    note: 'Leads the Flinki web app and tunes its LLM features.',
  },
]
