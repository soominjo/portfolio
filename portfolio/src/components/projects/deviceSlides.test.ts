import { describe, expect, it } from 'vitest'
import { toDeviceSlide } from './deviceSlides'
import { ENGINEERING_PROJECT } from './testProjects'

describe('toDeviceSlide', () => {
  it('maps a project to what the devices show', () => {
    expect(toDeviceSlide(ENGINEERING_PROJECT)).toEqual({
      id: 'flinki',
      label: 'Flinki',
      devices: 'laptop+phone',
      desktopUrl: '/projects/flinki.webp',
      tabletUrl: null,
      mobileUrl: '/projects/flinki-mobile.webp',
      stillUrl: null,
      finish: 'silver',
      desktopFocusX: 0.5,
    })
  })

  it("passes on where the project's screenshot should be cropped", () => {
    expect(toDeviceSlide({ ...ENGINEERING_PROJECT, screenFocusX: 0 }).desktopFocusX).toBe(0)
  })

  it('passes on the tablet screenshot and the still of the devices', () => {
    const slide = toDeviceSlide({
      ...ENGINEERING_PROJECT,
      devices: 'tablet+phone',
      tabletImageUrl: '/projects/flinki-tablet.webp',
      devicesImageUrl: '/projects/devices/flinki.webp',
    })
    expect(slide).toMatchObject({
      devices: 'tablet+phone',
      tabletUrl: '/projects/flinki-tablet.webp',
      stillUrl: '/projects/devices/flinki.webp',
    })
  })

  it('uses null for screenshots the project lacks', () => {
    const slide = toDeviceSlide({ ...ENGINEERING_PROJECT, imageUrl: undefined, mobileImageUrl: undefined })
    expect(slide).toMatchObject({ desktopUrl: null, tabletUrl: null, mobileUrl: null, stillUrl: null })
  })
})
