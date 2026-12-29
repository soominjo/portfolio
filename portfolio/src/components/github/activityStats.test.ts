import { describe, expect, it } from 'vitest'
import { activityFrom, weeksFrom } from './activityFixtures'
import { activityStats, dayTip, formatCount, formatDay, monthLabels, weekSlots } from './activityStats'

describe('activityStats', () => {
  it('counts the days, the active ones and the longest run', () => {
    // From Thursday 2026-12-10: three days, a full week, two days.
    const activity = activityFrom('2026-12-10', [1, 0, 2, /* Sunday */ 3, 1, 0, 0, 4, 1, 1, /* Sunday */ 2, 0])
    expect(activityStats(activity)).toEqual({ days: 12, activeDays: 8, longestStreak: 4 })
  })

  it('counts a streak that runs across a week boundary as one', () => {
    // Sunday 2026-12-06: Friday and Saturday, then Sunday and Monday.
    const activity = activityFrom('2026-12-06', [0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0])
    expect(activityStats(activity).longestStreak).toBe(4)
  })

  it('counts one active day as a streak of one', () => {
    expect(activityStats(activityFrom('2026-12-06', [0, 0, 7, 0, 0, 0, 0]))).toEqual({ days: 7, activeDays: 1, longestStreak: 1 })
  })

  it('gives zeros for a year with nothing in it', () => {
    const empty = activityFrom('2025-12-21', new Array<number>(53 * 7).fill(0))
    expect(activityStats(empty)).toEqual({ days: 371, activeDays: 0, longestStreak: 0 })
  })

  it('ends a streak where a day is missing between two active ones', () => {
    const [week] = weeksFrom('2026-12-06', [2, 2, 2, 2, 2, 2, 2])
    const withGap = activityFrom('2026-12-06', [], { weeks: [[week[0], week[1], week[3], week[4], week[5]]] })
    expect(activityStats(withGap)).toEqual({ days: 5, activeDays: 5, longestStreak: 3 })
  })
})

describe('monthLabels', () => {
  it('names each month on the week that starts in it', () => {
    // Sundays from 2026-09-27: Oct 4 is week 1, Nov 1 week 5, Dec 6 week 10.
    const weeks = weeksFrom('2026-09-27', new Array<number>(14 * 7).fill(0))
    expect(monthLabels(weeks)).toEqual([
      { week: 1, name: 'Oct' },
      { week: 5, name: 'Nov' },
      { week: 10, name: 'Dec' },
    ])
  })

  it('keeps a first label that has room before the next', () => {
    const weeks = weeksFrom('2026-11-01', new Array<number>(9 * 7).fill(0))
    expect(monthLabels(weeks)).toEqual([
      { week: 0, name: 'Nov' },
      { week: 5, name: 'Dec' },
    ])
  })

  it('drops a last label with too few weeks after it to be read', () => {
    // Eleven weeks from 2026-09-27: December starts in the last one.
    const weeks = weeksFrom('2026-09-27', new Array<number>(11 * 7).fill(0))
    expect(monthLabels(weeks).map((label) => label.name)).toEqual(['Oct', 'Nov'])
  })

  it('goes by the first day of a first week that starts mid-week', () => {
    // Thursday 2026-10-29, then Sundays Nov 1 … Nov 29, Dec 6 …
    const weeks = weeksFrom('2026-10-29', new Array<number>(3 + 9 * 7).fill(0))
    expect(monthLabels(weeks)).toEqual([
      { week: 1, name: 'Nov' },
      { week: 6, name: 'Dec' },
    ])
  })

  it('names the months of the real year without crowding either end', () => {
    const year = weeksFrom('2025-12-21', new Array<number>(369).fill(0))
    const labels = monthLabels(year)
    expect(labels.map((label) => label.name)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
    expect(labels[0].week).toBe(2)
    labels.slice(1).forEach((label, index) => expect(label.week - labels[index].week).toBeGreaterThanOrEqual(3))
  })

  it('has nothing to name for no weeks', () => {
    expect(monthLabels([])).toEqual([])
  })
})

describe('weekSlots', () => {
  it('gives a full week its seven days, Sunday first', () => {
    const [week] = weeksFrom('2026-12-06', [1, 2, 3, 4, 5, 6, 7])
    expect(weekSlots(week)).toEqual(week)
  })

  it('leaves Sunday to Wednesday empty in a first week that starts on Thursday', () => {
    const [week] = weeksFrom('2026-12-10', [1, 0, 2])
    expect(weekSlots(week)).toEqual([null, null, null, null, ...week])
  })

  it('leaves the rest empty in a last week that ends on Monday', () => {
    const [week] = weeksFrom('2026-12-20', [1, 0])
    expect(weekSlots(week)).toEqual([...week, null, null, null, null, null])
  })

  it('puts each day on its own weekday when one is missing', () => {
    const [week] = weeksFrom('2026-12-06', [1, 2, 3, 4, 5, 6, 7])
    expect(weekSlots([week[0], week[2], week[6]])).toEqual([week[0], null, week[2], null, null, null, week[6]])
  })
})

describe('the words on the graph', () => {
  it('writes a day the way the site reads it, whatever the visitor’s time zone', () => {
    expect(formatDay('2026-12-24')).toBe('Dec 24, 2026')
    expect(formatDay('2026-01-05')).toBe('Jan 5, 2026')
  })

  it('reads the day off a full time stamp', () => {
    expect(formatDay('2026-12-24T23:59:59.000Z')).toBe('Dec 24, 2026')
  })

  it('names a day and its count for the hover tip', () => {
    expect(dayTip({ date: '2026-12-24', count: 0, level: 0 })).toBe('No contributions · Dec 24, 2026')
    expect(dayTip({ date: '2026-12-24', count: 1, level: 1 })).toBe('1 contribution · Dec 24, 2026')
    expect(dayTip({ date: '2026-12-24', count: 5, level: 2 })).toBe('5 contributions · Dec 24, 2026')
  })

  it('groups thousands', () => {
    expect(formatCount(1234)).toBe('1,234')
    expect(formatCount(287)).toBe('287')
    expect(formatCount(0)).toBe('0')
  })
})
