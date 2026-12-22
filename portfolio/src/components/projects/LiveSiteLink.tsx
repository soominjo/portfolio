import type { Project } from '../../../../shared/types/project'

interface LiveSiteLinkProps {
  readonly project: Pick<Project, 'title' | 'liveUrl' | 'confidential'>
  /** Spacing and padding for where the link sits. */
  readonly className?: string
}

// Sized like "Visit site", but dashed and muted: it says why there is no link, and does nothing.
// Under 360px wide it is tighter, so it still shares a 272px row with "View more".
const CONFIDENTIAL_PILL =
  'inline-flex cursor-default items-center gap-2 max-[359px]:gap-1.5 rounded-lg border border-dashed border-slate-600 px-5 max-[359px]:px-2.5 text-sm font-semibold text-slate-400 select-none light:border-slate-400 light:text-slate-600'

/**
 * "Visit site ↗": opens the project's public site in a new tab. A confidential
 * client project gets a lock pill that says so instead, and never a link, even
 * if it has a site on record. Renders nothing for any other project without a site.
 */
export function LiveSiteLink({ project, className = '' }: LiveSiteLinkProps) {
  if (project.confidential) {
    return (
      <span role="img" aria-label="Confidential client project, no public link" className={`${CONFIDENTIAL_PILL} ${className}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
        Confidential
      </span>
    )
  }
  if (!project.liveUrl) return null

  return (
    <a
      href={project.liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit site for ${project.title} (opens in a new tab)`}
      className={`inline-flex items-center gap-2 rounded-lg border border-slate-600 px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 light:border-slate-300 light:text-slate-700 light:hover:border-cyan-700 light:hover:text-cyan-700 ${className}`}
    >
      Visit site <span aria-hidden="true">&#8599;</span>
    </a>
  )
}
