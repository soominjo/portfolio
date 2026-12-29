import { describe, expect, it } from 'vitest'
import { featuredProjects } from '../../../../shared/data/projects'
import type { DevicePair, ProjectType } from '../../../../shared/types/project'
import { stillPath } from '../../stills/stillSpec'
import { pairHas } from '../three/devices/devicePairs'
import { SHOWCASE_ORDER } from '../../../../shared/data/showcase'
import { orderForShowcase } from './showcaseOrder'

// The order the user chose on 2026-12-22: work first, from the first project on,
// then personal projects, then client work. BrighterMind, the capstone, went on
// the end on 2026-12-24 (the user's call). One list, 01 to 15.
const SHOWCASE_IDS = [
  'commission-monitoring-system',
  'flinki',
  'switchboard',
  'cadpractice',
  'tms',
  'mythica',
  'reviva',
  'leads-management-system',
  'unwnd-cafe',
  'maneho-ai',
  'flux-fitness-tracker',
  'jungfps',
  'carmel-coffee-pos',
  'dental-ioulios',
  'brightermind',
]

// The live sites the user listed on 2026-11-15. CMS and Leads have none, and
// TMS sits behind a company login, so it has none either. Client work has
// no public link, and neither does the capstone: the link saved on its
// repository answered "Not Found" on 2026-12-24.
const LIVE_URLS: Readonly<Record<string, string>> = {
  flinki: 'https://flinki.co/',
  'unwnd-cafe': 'https://unwnd-cafe.vercel.app/',
  'maneho-ai': 'https://maneho-ai.web.app/',
  'flux-fitness-tracker': 'https://flux-59eeb.web.app/',
  cadpractice: 'https://www.cadpractice.com/',
  switchboard: 'https://www.switchboardpm.ai/',
  mythica: 'https://exploremythica.org/',
  reviva: 'https://reviva-dev-9b77d.web.app/',
}

// Internal systems ran inside an employer; external projects were built for a
// client or the public; personal ones are side projects (the user counts
// unwnd.cafe among them, 2026-12-22); client ones are freelance work; the
// capstone is the university project, BrighterMind.
const PROJECT_TYPES: Readonly<Record<string, ProjectType>> = {
  flinki: 'external',
  'commission-monitoring-system': 'internal',
  'unwnd-cafe': 'personal',
  'leads-management-system': 'internal',
  'maneho-ai': 'personal',
  'flux-fitness-tracker': 'personal',
  jungfps: 'client',
  'carmel-coffee-pos': 'client',
  'dental-ioulios': 'client',
  brightermind: 'capstone',
  cadpractice: 'external',
  switchboard: 'external',
  tms: 'internal',
  mythica: 'external',
  reviva: 'external',
}

// The pairs in the redesign plan the user approved on 2026-11-27. Commission,
// Leads and TMS have no live site, so their tablets show a crop of the desktop
// screenshot; the user decided that crop is final. BrighterMind (2026-12-24)
// takes a laptop and phone, since Dental Ioúlios before it is on a PC and phone.
const DEVICE_PAIRS: Readonly<Record<string, DevicePair>> = {
  flinki: 'laptop+phone',
  'commission-monitoring-system': 'laptop+tablet',
  'unwnd-cafe': 'tablet+phone',
  'leads-management-system': 'laptop+tablet',
  'maneho-ai': 'pc+phone',
  'flux-fitness-tracker': 'tablet+phone',
  jungfps: 'laptop+phone',
  'carmel-coffee-pos': 'laptop+tablet',
  'dental-ioulios': 'pc+phone',
  brightermind: 'laptop+phone',
  cadpractice: 'laptop+phone',
  switchboard: 'pc+phone',
  tms: 'laptop+tablet',
  mythica: 'tablet+phone',
  reviva: 'pc+phone',
}

// Phone and tablet screenshots taken from the live sites (project-screens,
// 2026-11-28): phones at 351 x 752, tablets at 1440 x 1080. Flux's are the
// user's own shots from inside the app (its live site shows visitors only a
// sign-in form); its tablet is a 4:3 crop of a desktop-width shot.
// BrighterMind's (2026-12-24) are of the rebuild running on this machine with
// its sample data, so no real student's entries are in them.
const PHONE_SHOTS: Readonly<Record<string, string>> = {
  flinki: '/projects/flinki-mobile.webp',
  'unwnd-cafe': '/projects/unwnd-cafe-mobile.webp',
  'maneho-ai': '/projects/maneho-ai-mobile.webp',
  'flux-fitness-tracker': '/projects/flux-fitness-tracker-mobile.webp',
  jungfps: '/projects/jungfps-mobile.webp',
  'dental-ioulios': '/projects/dental-ioulios-mobile.webp',
  brightermind: '/projects/brightermind-mobile.webp',
  cadpractice: '/projects/cadpractice-mobile.webp',
  switchboard: '/projects/switchboard-mobile.webp',
  mythica: '/projects/mythica-mobile.webp',
  reviva: '/projects/reviva-mobile.webp',
}

const TABLET_SHOTS: Readonly<Record<string, string>> = {
  'unwnd-cafe': '/projects/unwnd-cafe-tablet.webp',
  'flux-fitness-tracker': '/projects/flux-fitness-tracker-tablet.webp',
  'carmel-coffee-pos': '/projects/carmel-coffee-pos-tablet.webp',
  mythica: '/projects/mythica-tablet.webp',
}

// Which part of each wide desktop shot the screens keep; the rest use the
// default centre. CADpractice moved to 0 and Reviva to the centre when their
// desktop shots were retaken on 2026-11-29: CADpractice's new headline starts
// further left, and Reviva's redesign is centred. The three client shots
// (2026-12-22) keep their left-hand text: Carmel's side menu, and the headlines
// of JungFPS and Dental Ioúlios.
const SCREEN_FOCUS: Readonly<Record<string, number>> = {
  'unwnd-cafe': 0,
  jungfps: 0.4,
  'carmel-coffee-pos': 0,
  'dental-ioulios': 0.3,
  cadpractice: 0,
  switchboard: 0.3,
}

// The database behind each project that has one, by the name its stack gives
// it (the owner asked for the databases to be named, 2026-12-24). Maneho.ai and
// Flux keep theirs in Firestore, JungFPS's Supabase is PostgreSQL, and
// BrighterMind runs on SQLite under Django, as a capstone and in the rebuild.
// Left out: the QA projects, the two prototypes with no database (Carmel
// Coffee POS, Dental Ioúlios), and Leads, whose database the owner has yet to
// confirm.
const DATABASES: Readonly<Record<string, string>> = {
  flinki: 'PostgreSQL',
  'commission-monitoring-system': 'SQLite',
  'unwnd-cafe': 'Sanity',
  'maneho-ai': 'Firestore (Firebase)',
  'flux-fitness-tracker': 'Firestore (Firebase)',
  jungfps: 'PostgreSQL',
  brightermind: 'SQLite',
}

// A lazy glob lists the images under public/ without importing any of them.
// (node:fs would fail the app type-check, which covers test files too.)
const PUBLIC_FILES = new Set(Object.keys(import.meta.glob('/public/**/*.{webp,png,jpg,jpeg}')))

function publicFileExists(url: string): boolean {
  return PUBLIC_FILES.has(`/public${url}`)
}

describe('project data', () => {
  const ordered = orderForShowcase(featuredProjects)
  const featuredIds = featuredProjects.map((p) => p.id)

  it('follows the agreed showcase order', () => {
    expect(ordered.map((p) => p.id)).toEqual(SHOWCASE_IDS)
  })

  it('lists every featured project in the showcase order once, and nothing else', () => {
    expect([...SHOWCASE_ORDER].sort()).toEqual([...featuredIds].sort())
    expect(new Set(SHOWCASE_ORDER).size).toBe(SHOWCASE_ORDER.length)
  })

  it('gives every project a one-line tagline', () => {
    for (const project of featuredProjects) {
      expect(project.tagline, project.id).not.toMatch(/\n/)
      expect(project.tagline.length, project.id).toBeGreaterThanOrEqual(20)
      expect(project.tagline.length, project.id).toBeLessThanOrEqual(90)
    }
  })

  it('gives each project the device pair from the plan', () => {
    expect(Object.fromEntries(featuredProjects.map((p) => [p.id, p.devices]))).toEqual(DEVICE_PAIRS)
  })

  it('never puts the same device pair on neighbouring projects', () => {
    ordered.slice(1).forEach((project, i) => {
      expect(project.devices, project.id).not.toBe(ordered[i].devices)
    })
  })

  it('keeps every screenshot crop focus between the left and right edges', () => {
    for (const project of featuredProjects) {
      const focus = project.screenFocusX ?? 0.5
      expect(focus, project.id).toBeGreaterThanOrEqual(0)
      expect(focus, project.id).toBeLessThanOrEqual(1)
    }
  })

  it('sets the crop focus the screenshots were checked with', () => {
    const focused = featuredProjects.filter((p) => p.screenFocusX !== undefined).map((p) => [p.id, p.screenFocusX])
    expect(Object.fromEntries(focused)).toEqual(SCREEN_FOCUS)
  })

  it('shows each phone the screenshot taken for it', () => {
    const phones = featuredProjects.filter((p) => p.mobileImageUrl).map((p) => [p.id, p.mobileImageUrl])
    expect(Object.fromEntries(phones)).toEqual(PHONE_SHOTS)
  })

  it('shows each tablet the screenshot taken for it', () => {
    const tablets = featuredProjects.filter((p) => p.tabletImageUrl).map((p) => [p.id, p.tabletImageUrl])
    expect(Object.fromEntries(tablets)).toEqual(TABLET_SHOTS)
  })

  it('gives phone screenshots only to projects with a phone', () => {
    const misplaced = featuredProjects.filter((p) => p.mobileImageUrl && !pairHas(p.devices, 'phone')).map((p) => p.id)
    expect(misplaced).toEqual([])
  })

  it('gives tablet screenshots only to projects with a tablet', () => {
    const misplaced = featuredProjects.filter((p) => p.tabletImageUrl && !pairHas(p.devices, 'tablet')).map((p) => p.id)
    expect(misplaced).toEqual([])
  })

  it('marks every project as an internal system, an external project, a personal one, client work or the capstone', () => {
    expect(Object.fromEntries(featuredProjects.map((p) => [p.id, p.type]))).toEqual(PROJECT_TYPES)
  })

  it("names each project's database in its stack", () => {
    const stacks = Object.fromEntries(featuredProjects.map((p) => [p.id, p.techStack]))
    for (const [id, database] of Object.entries(DATABASES)) {
      expect(stacks[id], id).toContain(database)
    }
  })

  it('describes the product in QA taglines, since the role already says QA', () => {
    for (const project of featuredProjects.filter((p) => p.category === 'qa')) {
      expect(project.tagline, project.id).not.toMatch(/\bQA\b/)
    }
  })

  it('links each project to the live site the user gave, and no others', () => {
    const linked = Object.fromEntries(featuredProjects.filter((p) => p.liveUrl).map((p) => [p.id, p.liveUrl]))
    expect(linked).toEqual(LIVE_URLS)
  })

  it('gives client work no link', () => {
    const clientWork = featuredProjects.filter((p) => p.type === 'client')
    expect(clientWork.map((p) => p.id)).toEqual(['jungfps', 'carmel-coffee-pos', 'dental-ioulios'])
    for (const project of clientWork) expect(project.liveUrl, project.id).toBeUndefined()
  })

  it('gives the capstone no link', () => {
    const capstones = featuredProjects.filter((p) => p.type === 'capstone')
    expect(capstones.map((p) => p.id)).toEqual(['brightermind'])
    for (const project of capstones) expect(project.liveUrl, project.id).toBeUndefined()
  })

  it('gives every project the still of its devices that `npm run stills` renders', () => {
    for (const project of featuredProjects) {
      expect(project.devicesImageUrl, project.id).toBe(stillPath(project.id))
    }
  })

  it('has a mirrored still for every project, for zigzag rows with the devices on the left', () => {
    const missing = featuredProjects.filter((p) => !publicFileExists(stillPath(p.id, true))).map((p) => p.id)
    expect(missing).toEqual([])
  })

  it('points every screenshot and still at a file in public/', () => {
    const urls = featuredProjects
      .flatMap((p) => [p.imageUrl, p.tabletImageUrl, p.mobileImageUrl, p.devicesImageUrl])
      .filter((url) => url !== undefined)
    expect(urls.length).toBeGreaterThan(featuredProjects.length)
    for (const url of urls) {
      expect(publicFileExists(url), url).toBe(true)
    }
  })
})
