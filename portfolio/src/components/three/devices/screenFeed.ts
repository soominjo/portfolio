import { SRGBColorSpace, TextureLoader, type Texture, type WebGLRenderer } from 'three'
import type { DevicePair } from '../../../../../shared/types/project'
import { pairHas, PAIR_DEVICES } from './devicePairs'
import type { DeviceRig } from './deviceRig'
import type { DeviceKind, DeviceSlide, ScreenReport } from './deviceTypes'
import { clamp01, easeInOutCubic } from './motionMath'
import { coverTransform, croppedCopy } from './screenFit'
import type { ScreenLayers } from './screenLayers'
import { createTextureCache, type TextureLoadFn } from './textureCache'

export interface ScreenFeedOptions {
  readonly loadTexture?: TextureLoadFn
  readonly createPlaceholder: (label: string) => Texture
  /** Called when a texture arrives later and the scene needs drawing again. */
  readonly onChange?: () => void
}

/** Puts each slide's screenshots on the screens of its two devices. */
export interface ScreenFeed {
  show(slide: DeviceSlide, immediate: boolean): void
  prefetch(slides: readonly DeviceSlide[]): void
  /** Resolves once every screen of the latest slide shows its picture or placeholder. */
  ready(): Promise<ScreenReport>
  /** Advances cross-fades; true while one is running. */
  update(nowMs: number): boolean
  dispose(): void
}

const FADE_MS = 350
// Room for both pictures of the slide on show and of its neighbours.
const CACHE_SIZE = 8
const CENTRE = 0.5
const KINDS: readonly DeviceKind[] = ['laptop', 'pc', 'tablet', 'phone']

interface ScreenSlot {
  readonly layers: ScreenLayers
  readonly aspect: number
  /** Start time of the running cross-fade; null = starts on the next update. */
  fade: { start: number | null } | null
}

/** Which picture a device shows for a slide, and which part of a too-wide one it keeps. */
interface ScreenSource {
  readonly url: string | null
  readonly focusX: number
}

/** A picture fitted to one screen: what it copies, and how it was cropped. */
interface View {
  readonly base: Texture
  readonly focusX: number
}

function screenSource(slide: DeviceSlide, kind: DeviceKind): ScreenSource {
  if (kind === 'phone') return { url: slide.mobileUrl, focusX: CENTRE }
  // A tablet without its own shot shows a 4:3 crop of the desktop one.
  if (kind === 'tablet' && slide.tabletUrl) return { url: slide.tabletUrl, focusX: CENTRE }
  return { url: slide.desktopUrl, focusX: slide.desktopFocusX }
}

function kindsOf(pair: DevicePair): DeviceKind[] {
  const { main, companion } = PAIR_DEVICES[pair]
  return [main, companion]
}

function defaultLoader(): TextureLoadFn {
  const loader = new TextureLoader()
  return (url) => loader.loadAsync(url)
}

function imageAspect(texture: Texture, fallback: number): number {
  const image = texture.image as { width?: number; height?: number } | null
  return image?.width && image.height ? image.width / image.height : fallback
}

function settleFade(slot: ScreenSlot): void {
  slot.layers.setFade(1)
  slot.layers.commit()
  slot.fade = null
}

export function createScreenFeed(renderer: WebGLRenderer, rig: DeviceRig, options: ScreenFeedOptions): ScreenFeed {
  const cache = createTextureCache(options.loadTexture ?? defaultLoader(), CACHE_SIZE)
  const placeholders = new Map<string, Texture>()
  const slots = Object.fromEntries(
    KINDS.map((kind) => [kind, { layers: rig.models[kind].screen, aspect: rig.models[kind].screenAspect, fade: null }]),
  ) as Record<DeviceKind, ScreenSlot>
  // Every copy on a screen, and the cached picture it copies. Copies share
  // the picture's GPU upload, so two crops of one screenshot cost one upload.
  const views = new Map<Texture, View>()
  let token = 0
  let pair: DevicePair | null = null
  let latest: Promise<ScreenReport> = Promise.resolve({ failedUrls: [] })
  let disposed = false

  const placeholderFor = (label: string): Texture => {
    const texture = placeholders.get(label) ?? options.createPlaceholder(label)
    placeholders.set(label, texture)
    return texture
  }

  const onScreen = (): Texture[] => KINDS.flatMap((kind) => slots[kind].layers.displayed())

  // Frees the copies no screen holds any more, and keeps the pictures behind
  // the rest cached. A device that left the pair keeps its last copy (hidden)
  // until it comes back and is cleared.
  const tidy = () => {
    const shown = new Set(onScreen())
    for (const [view] of views) {
      if (shown.has(view)) continue
      views.delete(view)
      view.dispose()
    }
    cache.pin([...shown].map((view) => views.get(view)?.base).filter((base): base is Texture => base !== undefined))
  }

  const settle = (slot: ScreenSlot) => {
    settleFade(slot)
    tidy()
  }

  /** A copy of `base` cropped to the slot's shape, keeping `focusX` of a too-wide picture. */
  const fitView = (slot: ScreenSlot, base: Texture, focusX: number): Texture => {
    const view = croppedCopy(base, coverTransform(imageAspect(base, slot.aspect), slot.aspect, focusX))
    view.colorSpace = SRGBColorSpace
    view.anisotropy = renderer.capabilities.getMaxAnisotropy()
    views.set(view, { base, focusX })
    return view
  }

  // Only the newest slide's textures land; anything older that resolves late is dropped.
  const present = (slot: ScreenSlot, base: Texture, focusX: number, slideToken: number, immediate: boolean) => {
    if (disposed || slideToken !== token) return
    const top = slot.layers.displayed().at(-1)
    const showing = top ? views.get(top) : undefined
    if (showing?.base === base && showing.focusX === focusX) return
    if (slot.fade) settle(slot)
    const view = fitView(slot, base, focusX)
    renderer.initTexture(view)
    slot.layers.show(view)
    if (immediate) settle(slot)
    else if (slot.layers.displayed().length > 1) slot.fade = { start: null }
    tidy()
    options.onChange?.()
  }

  /** Shows the slot's picture; resolves to the URL that failed to load, if it did. */
  const load = (slot: ScreenSlot, source: ScreenSource, label: string, immediate: boolean): Promise<string | null> => {
    const slideToken = token
    const showPlaceholder = () => present(slot, placeholderFor(label), CENTRE, slideToken, immediate)
    const { url } = source
    if (url === null) {
      showPlaceholder()
      return Promise.resolve(null)
    }
    return cache.get(url).then(
      (texture) => {
        present(slot, texture, source.focusX, slideToken, immediate)
        return null
      },
      () => {
        showPlaceholder()
        return url
      },
    )
  }

  return {
    show(slide, immediate) {
      token += 1
      const previous = pair
      pair = slide.devices
      latest = Promise.all(
        kindsOf(slide.devices).map((kind) => {
          const slot = slots[kind]
          // A device coming back starts dark, then shows this slide's picture
          // at once, never the one it last showed for an older project.
          const entering = previous === null || !pairHas(previous, kind)
          if (entering) {
            slot.layers.clear()
            slot.fade = null
            tidy()
          }
          return load(slot, screenSource(slide, kind), slide.label, immediate || entering)
        }),
      ).then((failed) => ({ failedUrls: [...new Set(failed.filter((url): url is string => url !== null))] }))
    },
    prefetch(slides) {
      const urls = slides.flatMap((slide) => kindsOf(slide.devices).map((kind) => screenSource(slide, kind).url))
      cache.prefetch(urls.filter((url): url is string => url !== null))
    },
    ready() {
      return latest
    },
    update(nowMs) {
      let fading = false
      for (const kind of KINDS) {
        const slot = slots[kind]
        if (!slot.fade) continue
        slot.fade.start ??= nowMs
        const t = clamp01((nowMs - slot.fade.start) / FADE_MS)
        slot.layers.setFade(easeInOutCubic(t))
        if (t < 1) fading = true
        else settle(slot)
      }
      return fading
    },
    dispose() {
      disposed = true
      for (const [view] of views) view.dispose()
      views.clear()
      cache.dispose()
      for (const texture of placeholders.values()) texture.dispose()
      placeholders.clear()
    },
  }
}
