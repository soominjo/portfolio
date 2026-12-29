import {
  siClaude,
  siClaudecode,
  siCss,
  siDart,
  siDjango,
  siDocker,
  siExpo,
  siExpress,
  siFastify,
  siFigma,
  siFirebase,
  siFlutter,
  siFramer,
  siGit,
  siGithub,
  siGithubactions,
  siGooglecloud,
  siGooglegemini,
  siHtml5,
  siHuggingface,
  siJavascript,
  siLaravel,
  siMapbox,
  siMysql,
  siNextdotjs,
  siNodedotjs,
  siPandas,
  siPhp,
  siPnpm,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siReactquery,
  siSanity,
  siSentry,
  siShadcnui,
  siSqlite,
  siStripe,
  siSupabase,
  siTailwindcss,
  siTestinglibrary,
  siTrpc,
  siTurborepo,
  siTypescript,
  siVercel,
  siVite,
  siVitest,
  siZod,
  type SimpleIcon,
} from 'simple-icons'

/** A brand mark from Simple Icons (CC0): a 24×24 SVG path and its brand colour. */
export interface TechIcon {
  readonly title: string
  /** Brand colour as six hex digits, without the leading #. */
  readonly hex: string
  /** SVG path data for a 0 0 24 24 viewBox. */
  readonly path: string
}

// Names exactly as shared/data writes them, the resume's spellings included
// ("shadcn/ui", "Google Cloud (GCP)"). Simple Icons has no mark for Playwright,
// Zustand, Genkit, Codex or Google Stitch, and SQL and concepts such as "RAG"
// have none either, so those names return null.
const MARKS: ReadonlyArray<readonly [name: string, icon: SimpleIcon]> = [
  // Web and mobile
  ['React', siReact],
  ['React Native', siReact],
  ['Expo', siExpo],
  ['Next.js', siNextdotjs],
  ['Flutter', siFlutter],
  ['Dart', siDart],
  ['TanStack Query', siReactquery],
  ['Shadcn UI', siShadcnui],
  ['shadcn/ui', siShadcnui],
  ['TypeScript', siTypescript],
  ['JavaScript', siJavascript],
  ['Tailwind CSS', siTailwindcss],
  ['Framer Motion', siFramer],
  ['Vite', siVite],
  ['HTML', siHtml5],
  ['CSS', siCss],
  // Back end and data
  ['Node.js', siNodedotjs],
  ['Fastify', siFastify],
  ['Express', siExpress],
  ['tRPC', siTrpc],
  ['Zod', siZod],
  ['Prisma', siPrisma],
  ['PostgreSQL', siPostgresql],
  ['Supabase', siSupabase],
  ['Firebase', siFirebase],
  ['Firebase / Firestore', siFirebase],
  ['Firestore (Firebase)', siFirebase],
  ['Firebase CLI', siFirebase],
  ['MySQL', siMysql],
  ['MySQL / Cloud SQL', siMysql],
  ['Cloud SQL', siGooglecloud],
  ['SQLite', siSqlite],
  ['Python', siPython],
  ['pandas', siPandas],
  ['Django', siDjango],
  ['Django REST Framework', siDjango],
  ['Laravel', siLaravel],
  ['PHP', siPhp],
  ['Sanity', siSanity],
  ['Mapbox', siMapbox],
  ['Stripe', siStripe],
  // AI
  ['Gemini', siGooglegemini],
  ['Gemini LLMs', siGooglegemini],
  ['Claude', siClaude],
  ['Claude (Anthropic API)', siClaude],
  ['Claude Code', siClaudecode],
  ['Hugging Face', siHuggingface],
  ['Vertex AI', siGooglecloud],
  ['Google Vertex AI', siGooglecloud],
  ['Cloud Vision OCR', siGooglecloud],
  // Tooling, cloud and delivery
  ['Google Cloud', siGooglecloud],
  ['Google Cloud (GCP)', siGooglecloud],
  ['Docker', siDocker],
  ['Turborepo', siTurborepo],
  ['pnpm', siPnpm],
  ['Git', siGit],
  ['GitHub', siGithub],
  ['GitHub Actions', siGithubactions],
  ['GitHub Actions CI/CD', siGithubactions],
  ['GitHub Desktop', siGithub],
  ['Sentry', siSentry],
  ['Vitest', siVitest],
  ['React Testing Library', siTestinglibrary],
  ['Figma', siFigma],
  ['Vercel', siVercel],
]

function normalizeName(name: string): string {
  return name.trim().toLowerCase()
}

const LOOKUP: ReadonlyMap<string, TechIcon> = new Map(
  MARKS.map(([name, icon]) => [
    normalizeName(name),
    Object.freeze({ title: icon.title, hex: icon.hex, path: icon.path }),
  ]),
)

/** The brand mark for a tool or service name, or null when there is none. */
export function getTechIcon(name: string): TechIcon | null {
  return LOOKUP.get(normalizeName(name)) ?? null
}
