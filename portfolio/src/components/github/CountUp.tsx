import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { useEffect } from 'react'
import { formatCount } from './activityStats'

interface CountUpProps {
  /** The number to land on. */
  readonly value: number
  /** True once the number is on screen: it holds at zero until then. */
  readonly play: boolean
  /** A wait before counting, so several numbers can start one after another. */
  readonly delayMs?: number
  readonly durationMs?: number
}

const COUNT_MS = 1300

/** Quick at first, then settling into the final number. */
const settle = (progress: number): number => 1 - (1 - progress) ** 4

/**
 * A number that counts up to its value. Assistive tech is told the final
 * number only, and an invisible copy of it holds the width, so the words
 * beside it do not move while it counts. A new value counts on from the
 * number on screen. Under reduced motion the final number shows at once.
 */
export function CountUp({ value, play, delayMs = 0, durationMs = COUNT_MS }: CountUpProps) {
  const reduceMotion = useReducedMotion()
  const count = useMotionValue(0)
  const counted = useTransform(count, (latest) => formatCount(Math.round(latest)))
  const final = formatCount(value)

  useEffect(() => {
    if (reduceMotion || !play) return undefined
    const controls = animate(count, value, { duration: durationMs / 1000, delay: delayMs / 1000, ease: settle })
    return () => controls.stop()
  }, [count, value, play, delayMs, durationMs, reduceMotion])

  return (
    <span className="relative inline-block">
      <span className="sr-only">{final}</span>
      <span aria-hidden="true" data-testid="count-up-sizer" className="invisible">
        {final}
      </span>
      <span aria-hidden="true" data-testid="count-up-output" className="absolute inset-0 whitespace-nowrap">
        {reduceMotion ? final : <motion.span>{counted}</motion.span>}
      </span>
    </span>
  )
}
