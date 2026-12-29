/** GitHub's five shades for a day: 0 for none, then its four quartiles. */
export type ContributionLevel = 0 | 1 | 2 | 3 | 4

export interface ContributionDay {
  /** The day, as `YYYY-MM-DD`. */
  readonly date: string
  readonly count: number
  readonly level: ContributionLevel
}

/** A year of contributions, as the graph on a GitHub profile shows it. */
export interface GitHubActivity {
  readonly login: string
  /** The year's contributions, as GitHub totals them. */
  readonly total: number
  /** True when the owner lets GitHub count private work (profile, Contribution settings). */
  readonly includesPrivate: boolean
  /** One list of days per week, Sunday first. The first and last weeks may be short. */
  readonly weeks: readonly (readonly ContributionDay[])[]
  /** When this was read from GitHub, as an ISO date and time in UTC. */
  readonly fetchedAt: string
}
