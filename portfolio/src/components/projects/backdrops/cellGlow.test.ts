import { describe, expect, it } from 'vitest'
import { cellGlowStyle } from './cellGlow'

describe('cellGlowStyle', () => {
  it("colours the glow from the project's backdrop palette", () => {
    const image = String(cellGlowStyle('flinki', 'dark').backgroundImage)
    expect(image).toContain('rgba(124,58,237,0.26)')
    expect(image).toContain('rgba(249,115,22,0.12)')
  })

  it("uses the light palette on the light theme", () => {
    expect(String(cellGlowStyle('flinki', 'light').backgroundImage)).toContain('rgba(124,58,237,0.11)')
  })

  it('uses a neutral indigo glow for a project without a palette', () => {
    expect(String(cellGlowStyle('not-a-project', 'dark').backgroundImage)).toContain('rgba(99,102,241,')
  })
})
