import { describe, expect, it } from 'vitest'
import panelText from './panelText.ts?raw'
import projectPanel from './ProjectPanel.tsx?raw'
import zigzagList from './ZigzagList.tsx?raw'

// Tailwind finds classes by reading the source as text, so a class glued to a variable
// prefix is never generated. The panel's 700px-tall spacing steps were written that way and
// never reached the page.
const GLUED = /\$\{[A-Z_]+\}[a-z[]/

describe('Tailwind classes in the projects showcase', () => {
  it.each([
    ['panelText.ts', panelText],
    ['ProjectPanel.tsx', projectPanel],
    ['ZigzagList.tsx', zigzagList],
  ])('writes every class in %s in full, so Tailwind generates it', (_, source) => {
    expect(source.split('\n').filter((line) => GLUED.test(line))).toEqual([])
  })
})
