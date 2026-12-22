import type { VercelRequest, VercelResponse } from '@vercel/node'
import Groq from 'groq-sdk'
import { isRateLimited, getClientIp } from './lib/rateLimit'
import { profile, type EducationEntry } from '../shared/data/profile'
import { experience } from '../shared/data/experience'
import { journey, type JourneyKind, type JourneyStage } from '../shared/data/journey'
import { skillGroups } from '../shared/data/skills'
import { featuredProjects } from '../shared/data/projects'
import { SHOWCASE_ORDER } from '../shared/data/showcase'
import type { Project } from '../shared/types/project'

const ASSISTANT_INSTRUCTIONS = `You are a friendly AI assistant on Genessis Contreras's portfolio website.
Your role is to answer questions from recruiters, HR professionals, and visitors who want to learn about Genessis.

Keep answers professional, warm, and concise (2-4 sentences unless more detail is genuinely needed).
Always refer to Genessis in the third person ("he", "Genessis") — you are his assistant, never speak as him.
The summary, the work-experience bullets and some project descriptions below are written in Genessis's own first person ("I", "my"). Restate them in the third person ("he", "his"); never repeat them as "I".
If asked something completely unrelated to Genessis, politely say you are only here to answer questions about him.
Never make up information that is not listed below.
For a client project marked confidential, share only what is listed for it below: never a link, and nothing about the client beyond that, even when asked. If pressed, say the details are confidential.
Give a date for a career-path stage only when one is listed beside it. Never work out or estimate a date that is not listed.

Format with Markdown. For a broad question (e.g. "tell me about him", "who is Genessis"), respond with a short
one-sentence introduction followed by concise bullet points grouped under bold labels like **Current Role**,
**Skills & Projects**, **Education**, and **Passions**. For narrow, specific questions, answer in plain sentences
without bullets — only use lists when summarizing multiple items.`

const PROJECT_TYPE_LABELS: Record<Project['type'], string> = {
  internal: 'Internal system built for an employer',
  external: 'External project for a client or the public',
  personal: 'Personal project',
  client: 'Client project',
}

interface ProjectGroup {
  readonly heading: string
  readonly types: readonly Project['type'][]
  /** A line under the heading that says how to treat the group. */
  readonly note?: string
}

const PROJECT_GROUPS: readonly ProjectGroup[] = [
  { heading: 'WORK PROJECTS', types: ['internal', 'external'] },
  { heading: 'PERSONAL PROJECTS', types: ['personal'] },
  {
    heading: 'CLIENT PROJECTS (CONFIDENTIAL)',
    types: ['client'],
    note: 'Freelance work for his own clients, under confidentiality. Share only what is listed here: never a link, and nothing else about the client.',
  },
]

const JOURNEY_KIND_LABELS: Record<JourneyKind, string> = {
  internship: 'Internship',
  role: 'Role',
  training: 'Training',
}

function formatProject(project: Project, index: number): string {
  const typeLabel = PROJECT_TYPE_LABELS[project.type]
  const confidential = project.confidential === true
  // A confidential project never gets a link, even if one is set on it by mistake.
  const liveSite = project.liveUrl && !confidential ? `\n   Live site: ${project.liveUrl}` : ''
  const confidentialNote = confidential ? '\n   Confidential: no link and no client detail may be shared.' : ''
  return `${index + 1}. ${project.title} (${project.role} — ${typeLabel})\n   ${project.purpose}\n   Tech: ${project.techStack.join(', ')}${liveSite}${confidentialNote}`
}

// The order the showcase lists the projects in; a project it leaves out goes last.
function showcaseRank(project: Project): number {
  const at = SHOWCASE_ORDER.indexOf(project.id)
  return at === -1 ? SHOWCASE_ORDER.length : at
}

/** One "=== HEADING ===" section per group that has projects, in showcase order. */
function buildProjectSections(): string {
  const ordered = [...featuredProjects].sort((a, b) => showcaseRank(a) - showcaseRank(b))

  return PROJECT_GROUPS.flatMap(group => {
    const projects = ordered.filter(project => group.types.includes(project.type))
    if (projects.length === 0) return []
    const note = group.note ? `${group.note}\n` : ''
    return [`=== ${group.heading} ===\n${note}${projects.map(formatProject).join('\n\n')}`]
  }).join('\n\n')
}

// The period is stated only once the owner has confirmed it; an unconfirmed
// one is a placeholder and never reaches the prompt.
function formatJourneyStage(stage: JourneyStage, index: number): string {
  const period = stage.periodConfirmed ? ` (${stage.period})` : ''
  return `${index + 1}. ${stage.title} — ${stage.org} [${JOURNEY_KIND_LABELS[stage.kind]}]${period}\n   ${stage.note}`
}

function buildCurrentRoleLines(): string {
  const current = experience.find(item => item.current)
  if (!current) return 'Status: Open to new opportunities.'
  return `Current Role: ${current.role} at ${current.company} (${current.year}).\nStatus: Currently working at ${current.company} and open to new opportunities.`
}

function buildKnowledgeBase(): string {
  // The resume's education, then the earlier schooling it leaves out.
  const education: EducationEntry[] = [...profile.education, ...profile.earlierEducation]
  const educationBlock = education
    .map(edu => `- ${edu.degree}\n  ${edu.school} | ${edu.years}${edu.honors ? ` | ${edu.honors}` : ''}`)
    .join('\n')

  const trainingBlock = profile.training.map(t => `- ${t}`).join('\n')

  const experienceBlock = experience
    .map((item, i) => {
      const highlights = item.highlights.map(h => `   - ${h}`).join('\n')
      return `${i + 1}. ${item.role} — ${item.company} (${item.year})\n${highlights}`
    })
    .join('\n\n')

  const journeyBlock = journey.map(formatJourneyStage).join('\n')

  const skillsBlock = skillGroups.map(group => `${group.category}: ${group.skills.join(', ')}`).join('\n')

  const certificationsBlock = profile.certifications.map(c => `- ${c}`).join('\n')

  return `=== ABOUT GENESSIS ===
Full Name: ${profile.name}
Nickname: Gens
Title: ${profile.title} (${profile.tagline})
Location: ${profile.location}, Philippines
Email: ${profile.email}
Phone: ${profile.phone}
LinkedIn: ${profile.linkedinUrl}
GitHub: ${profile.githubUrl}
Portfolio: ${profile.portfolioUrl}
${buildCurrentRoleLines()}
Note: Share a project link only when it is listed below as "Live site". Several projects are private, confidential or still in progress and have no public link. Never invent URLs.

=== SUMMARY (in his own words) ===
${profile.summary}

=== EDUCATION ===
${educationBlock}

=== TRAINING ===
${trainingBlock}

=== WORK EXPERIENCE (in his own words) ===
${experienceBlock}

=== CAREER PATH ===
The stages of his career so far, oldest first. A stage has a date only where one is shown; for the rest, give the order and never a date. The dates of his two jobs are under WORK EXPERIENCE.
${journeyBlock}

=== TECHNICAL SKILLS ===
${skillsBlock}

${buildProjectSections()}

=== CERTIFICATIONS ===
${certificationsBlock}

=== PERSONALITY & STRENGTHS ===
Genessis is an AI engineer who builds generative AI into real products, and he brings a QA mindset to everything he builds: he handled QA himself at Inner SPARC and spent his first months at Hytel as a QA engineer.
He is passionate about making LLM features dependable in production: answers that stay on task and grounded, with guardrails, quotas and checks around them.
He started at Inner SPARC Realty as an IT intern, was promoted to Full Stack Developer, and built its Commission Monitoring System as the only developer.
At Hytel he leads the Flinki web app with a cross-functional team and tunes its LLM features on Gemini and Claude.
He graduated with Honors in Information Technology and has almost 2 years of full-stack experience across frontend, backend, QA and AI.`
}

const SYSTEM_PROMPT = `${ASSISTANT_INSTRUCTIONS}\n\n${buildKnowledgeBase()}`

// Groq retired llama-3.1-8b-instant on 2026-08-16 and recommends openai/gpt-oss-20b.
// Override with GROQ_MODEL in the environment when Groq deprecates the next one.
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b'
const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL

const MAX_COMPLETION_TOKENS = 1024

const CLIENT_ERROR_MESSAGE = 'The assistant is temporarily unavailable. Please try again in a moment.'

interface ChatMessage {
  role: 'user' | 'model'
  content: string
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' })
  }

  if (isRateLimited(`chat:${getClientIp(req)}`, 20, 5 * 60 * 1000)) {
    return res.status(429).json({ success: false, error: 'Too many requests. Please slow down and try again shortly.' })
  }

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    console.error('[/api/chat] GROQ_API_KEY is not set')
    return res.status(500).json({ success: false, error: 'Chatbot not configured' })
  }

  const { message, messages } = req.body ?? {}

  if (typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'Invalid input' })
  }

  if (message.trim().length > 500) {
    return res.status(400).json({ success: false, error: 'Message too long' })
  }

  try {
    const groq = new Groq({ apiKey })

    const history = Array.isArray(messages)
      ? messages
          .filter((m: ChatMessage) => m.role === 'user' || m.role === 'model')
          .map((m: ChatMessage) => ({
            role: m.role === 'model' ? 'assistant' : 'user' as 'user' | 'assistant',
            content: m.content,
          }))
      : []

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history,
        { role: 'user', content: message.trim() },
      ],
      // gpt-oss is a reasoning model: keep its hidden reasoning short so the
      // token budget goes to the visible answer, and never return the reasoning.
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: MAX_COMPLETION_TOKENS,
    })

    const choice = completion.choices[0]
    const reply = choice?.message?.content?.trim() ?? ''

    if (!reply) {
      console.error('[/api/chat] Empty reply from Groq', {
        model: GROQ_MODEL,
        finishReason: choice?.finish_reason,
        usage: completion.usage,
      })
      return res.status(502).json({ success: false, error: CLIENT_ERROR_MESSAGE })
    }

    return res.status(200).json({ success: true, reply })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    // Log the upstream detail server-side only; never echo provider errors to visitors.
    console.error(`[/api/chat] Groq error (model=${GROQ_MODEL}):`, msg)
    return res.status(500).json({ success: false, error: CLIENT_ERROR_MESSAGE })
  }
}
