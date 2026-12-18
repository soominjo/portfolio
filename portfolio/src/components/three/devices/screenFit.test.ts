import { Texture } from 'three'
import { describe, expect, it } from 'vitest'
import { coverTransform, croppedCopy } from './screenFit'

const IDENTITY = { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 }

describe('coverTransform', () => {
  it('keeps an image that already fits', () => {
    expect(coverTransform(1.6, 1.6)).toEqual(IDENTITY)
  })

  it('crops the sides of a wider image evenly', () => {
    const fit = coverTransform(2, 1.6)
    expect(fit.repeatX).toBeCloseTo(0.8)
    expect(fit.offsetX).toBeCloseTo(0.1)
    expect(fit.repeatY).toBe(1)
    expect(fit.offsetY).toBe(0)
  })

  it('keeps the left edge of a wider image when focused left', () => {
    const fit = coverTransform(2, 1.6, 0)
    expect(fit.repeatX).toBeCloseTo(0.8)
    expect(fit.offsetX).toBe(0)
  })

  it('keeps the right edge of a wider image when focused right', () => {
    expect(coverTransform(2, 1.6, 1).offsetX).toBeCloseTo(0.2)
  })

  it('crops the bottom of a taller image and keeps its top', () => {
    const fit = coverTransform(0.4, 0.5)
    expect(fit.repeatY).toBeCloseTo(0.8)
    expect(fit.offsetY).toBeCloseTo(0.2)
    expect(fit.repeatX).toBe(1)
    expect(fit.offsetX).toBe(0)
  })

  it.each([
    [0, 1.6],
    [Number.NaN, 1],
    [1.6, -1],
    [Number.POSITIVE_INFINITY, 1],
  ])('ignores the invalid aspects %s and %s', (image, screen) => {
    expect(coverTransform(image, screen)).toEqual(IDENTITY)
  })
})

describe('croppedCopy', () => {
  const CROP = { repeatX: 0.8, repeatY: 1, offsetX: 0.1, offsetY: 0 }

  it('crops a copy and leaves the original as it was', () => {
    const picture = new Texture()
    const copy = croppedCopy(picture, CROP)
    expect(copy).not.toBe(picture)
    expect([copy.repeat.x, copy.offset.x]).toEqual([0.8, 0.1])
    expect([picture.repeat.x, picture.offset.x]).toEqual([1, 0])
  })

  it('shares the picture, so every copy draws from one GPU upload', () => {
    const picture = new Texture()
    expect(croppedCopy(picture, CROP).source).toBe(picture.source)
  })

  it('never marks the shared picture as changed, which would upload and decode it again', () => {
    const picture = new Texture()
    picture.needsUpdate = true
    const version = picture.source.version
    croppedCopy(picture, CROP)
    croppedCopy(picture, CROP)
    expect(picture.source.version).toBe(version)
  })

  it('still asks the renderer to set the copy up', () => {
    expect(croppedCopy(new Texture(), CROP).version).toBeGreaterThan(0)
  })
})
