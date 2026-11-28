// `npm run stills`: renders the still of every featured project on its two
// devices into public/projects/devices/<id>.webp (see docs/DESIGN.md, Projects
// Showcase, "Stills"). Re-run it whenever a project's screenshots, pair or
// finish change. It serves stills.html with Vite and saves what that page draws
// in headless Edge on the GPU; set BROWSER_PATH to use another Chromium browser.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { launchHeadless } from './headlessEdge.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAGE = 'stills.html'
const PREFERRED_PORT = 5190
const WEBP_PREFIX = 'data:image/webp;base64,'

interface RenderedStill {
  readonly path: string
  readonly dataUrl: string
}

const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: '127.0.0.1', port: PREFERRED_PORT } })
await server.listen()
const browser = await launchHeadless()
try {
  const base = server.resolvedUrls?.local[0]
  if (!base) throw new Error('Vite did not say where it is serving.')
  const page = await browser.newPage({ width: 1440, height: 1000 })
  await page.goto(new URL(PAGE, base).href)
  await page.waitFor('window.deviceStills !== undefined')
  const ids = await page.evaluate<string[]>('window.deviceStills.ids')
  for (const id of ids) {
    const still = await page.evaluate<RenderedStill>(`window.deviceStills.render(${JSON.stringify(id)})`)
    if (!still.dataUrl.startsWith(WEBP_PREFIX)) throw new Error(`${id}: the browser did not encode a WebP.`)
    const bytes = Buffer.from(still.dataUrl.slice(WEBP_PREFIX.length), 'base64')
    const file = join(ROOT, 'public', still.path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
    console.log(`${still.path}  ${Math.round(bytes.length / 1024)} KB`)
  }
  if (page.errors.length > 0) throw new Error(`The page reported errors:\n${page.errors.join('\n')}`)
  console.log(`Rendered ${ids.length} stills.`)
} finally {
  await browser.close()
  await server.close()
}
