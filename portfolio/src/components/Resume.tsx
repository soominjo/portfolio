import { useEffect, type ReactNode } from 'react'
import { profile } from '../../../shared/data/profile'
import { RESUME_CERTIFICATIONS, RESUME_PDF_PATH, resumeKeyProjects } from '../../../shared/data/resume'
import { skillGroups } from '../../../shared/data/skills'
import { useExperience } from '../hooks/useExperience'

// The resume PDF's navy: its name, section headings, project titles and links.
const NAVY_TEXT = 'text-[#1b3a5c]'
const LINK = 'text-[#1b3a5c] hover:underline'
// A bold title on the left with its dates or context on the right.
const TITLE_ROW = 'flex flex-wrap items-baseline justify-between gap-x-3'

/** A link the way the resume prints it: no scheme, no "www.", no trailing slash. */
function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

interface SectionProps {
  title: string
  children: ReactNode
}

function Section({ title, children }: SectionProps) {
  return (
    <section className="mb-5 last:mb-0">
      <h2
        className={`mb-2 border-b border-[#1b3a5c]/40 pb-0.5 text-sm font-bold uppercase tracking-wide ${NAVY_TEXT}`}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

interface ResumeLinkProps {
  href: string
}

/** An outside link, shown as its bare address. */
function ResumeLink({ href }: ResumeLinkProps) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`whitespace-nowrap ${LINK}`}>
      {displayUrl(href)}
    </a>
  )
}

/**
 * The /resume page: the same sections, order and wording as the resume PDF,
 * read from the shared data. It opens the print dialog once it has rendered;
 * the toolbar also offers the PDF itself.
 */
export function Resume() {
  const { experience } = useExperience()

  useEffect(() => {
    const timer = setTimeout(() => window.print(), 400)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen bg-white text-[#1a1a1a]" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <style>{`
        @page { size: A4; margin: 14mm; }
        @media print {
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Three buttons wrap to two rows on a phone, too tall to keep pinned there. */}
      <div className="no-print flex flex-wrap justify-center gap-3 border-b border-slate-200 bg-slate-100 px-4 py-4 sm:sticky sm:top-0">
        <button
          onClick={() => window.print()}
          className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors"
        >
          Print / Save as PDF
        </button>
        <a
          href={RESUME_PDF_PATH}
          download
          className="px-5 py-2 rounded-lg border border-indigo-600 text-indigo-700 font-semibold text-sm hover:bg-white transition-colors"
        >
          Download PDF
        </a>
        <a
          href="/"
          className="px-5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-white transition-colors"
        >
          Back to Portfolio
        </a>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10 print:px-0 print:py-0">
        {/* Header */}
        <header className="mb-5">
          <h1 className={`text-3xl font-bold uppercase tracking-wide ${NAVY_TEXT}`}>{profile.name}</h1>
          <p className="mt-1 text-base">
            {profile.title} | {profile.tagline}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            <span className="whitespace-nowrap">{profile.location}, Philippines</span> |{' '}
            <span className="whitespace-nowrap">{profile.phone}</span> |{' '}
            <a href={`mailto:${profile.email}`} className={`whitespace-nowrap ${LINK}`}>
              {profile.email}
            </a>
          </p>
          <p className="text-xs leading-relaxed text-slate-600">
            <ResumeLink href={profile.linkedinUrl} /> | <ResumeLink href={profile.githubUrl} /> |{' '}
            <ResumeLink href={profile.portfolioUrl} />
          </p>
        </header>

        <Section title="Summary">
          <p className="text-sm leading-relaxed">{profile.summary}</p>
        </Section>

        <Section title="Technical Skills">
          <ul className="space-y-0.5 text-sm leading-relaxed">
            {skillGroups.map(group => (
              <li key={group.category}>
                <strong>{group.category}:</strong> {group.skills.join(', ')}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Experience">
          <div className="space-y-3">
            {experience.map(item => (
              <div key={item.id}>
                <div className={TITLE_ROW}>
                  <h3 className="text-sm font-bold">{item.role}</h3>
                  <span className="text-sm text-slate-600">{item.year}</span>
                </div>
                <p className="mb-1 text-sm italic text-slate-600">{item.company}</p>
                <ul className="list-disc space-y-0.5 pl-5 text-sm leading-relaxed">
                  {item.highlights.map(highlight => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Key Projects">
          <div className="space-y-2">
            {resumeKeyProjects.map(project => (
              <div key={project.id} className="break-inside-avoid">
                <div className={TITLE_ROW}>
                  <h3 className={`text-sm font-bold ${NAVY_TEXT}`}>{project.title}</h3>
                  <span className="text-sm italic text-slate-600">{project.context}</span>
                </div>
                <p className="text-sm leading-relaxed">{project.description}</p>
                <p className="text-sm leading-relaxed text-slate-600">
                  <strong className="text-[#1a1a1a]">Stack:</strong> {project.stack.join(', ')}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm leading-relaxed">
            More of my projects, including client work, are on my portfolio:{' '}
            <ResumeLink href={profile.portfolioUrl} />
          </p>
        </Section>

        <Section title="Education & Training">
          {profile.education.map(edu => (
            <div key={edu.school} className="break-inside-avoid">
              <div className={TITLE_ROW}>
                <h3 className="text-sm font-bold">{edu.degree}</h3>
                <span className="text-sm text-slate-600">{edu.years}</span>
              </div>
              <p className="text-sm italic text-slate-600">
                {edu.school}
                {edu.honors && <span> | {edu.honors}</span>}
              </p>
            </div>
          ))}
          <p className="mt-1.5 text-sm leading-relaxed">
            <strong>Training:</strong> {profile.training.join(', ')}
          </p>
          <p className="text-sm leading-relaxed">
            <strong>Certifications:</strong> {RESUME_CERTIFICATIONS}
          </p>
        </Section>
      </div>
    </div>
  )
}
