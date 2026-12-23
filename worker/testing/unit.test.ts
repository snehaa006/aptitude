import { describe, expect, it } from 'vitest'
import { addDays, dateRange, daysBetween, formatInZone, isValidTimezone, userToday } from '../dates'
import { advanceStreak, awardPoints } from '../engine'
import {
  canonical,
  isValidSudoku,
  isWaterSortSolved,
  matchesGivens,
  validateAnswer,
} from '../validators'
import {
  cellsFromEquation,
  countSticks,
  decodeCell,
  equationHolds,
  movesBetween,
  validateMatchstick,
} from '../matchstick'
import { replaySliding, replayWaterSort } from '../../shared/gameRules'

// ---------------------------------------------------------------------------
describe('dates', () => {
  it('reads the calendar date in the given zone', () => {
    // 2026-06-15T20:30Z is already the 16th in Kolkata (UTC+5:30).
    const instant = new Date('2026-06-15T20:30:00Z')
    expect(formatInZone(instant, 'UTC')).toBe('2026-06-15')
    expect(formatInZone(instant, 'Asia/Kolkata')).toBe('2026-06-16')
    expect(formatInZone(instant, 'America/Los_Angeles')).toBe('2026-06-15')
  })

  it('separates zones that straddle the date line', () => {
    const instant = new Date('2026-06-15T11:00:00Z')
    expect(formatInZone(instant, 'Pacific/Kiritimati')).toBe('2026-06-16') // UTC+14
    expect(formatInZone(instant, 'Pacific/Niue')).toBe('2026-06-15') // UTC-11
  })

  it('falls back to UTC rather than throwing on a bad zone', () => {
    const instant = new Date('2026-06-15T20:30:00Z')
    expect(formatInZone(instant, 'Not/AZone')).toBe('2026-06-15')
    expect(isValidTimezone('Not/AZone')).toBe(false)
    expect(isValidTimezone('Asia/Kolkata')).toBe(true)
  })

  it('does calendar arithmetic without drifting', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29') // leap year
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-01-01', '2026-01-31')).toBe(30)
    expect(daysBetween('2026-03-01', '2026-02-28')).toBe(-1)
  })

  it('builds an inclusive range ending on the given day', () => {
    const range = dateRange('2026-01-03', 3)
    expect(range).toEqual(['2026-01-01', '2026-01-02', '2026-01-03'])
  })

  it('userToday agrees with formatInZone', () => {
    const now = new Date()
    expect(userToday('Asia/Kolkata', now)).toBe(formatInZone(now, 'Asia/Kolkata'))
  })
})

// ---------------------------------------------------------------------------
describe('streaks', () => {
  const today = '2026-06-15'

  it('extends on a consecutive day', () => {
    const next = advanceStreak(
      { current_streak: 5, last_completed_date: '2026-06-14', streak_freezes: 1 },
      today,
    )
    expect(next).toEqual({ current: 6, freezes: 1, freezeUsed: false })
  })

  it('spends a freeze when exactly one day was missed', () => {
    const next = advanceStreak(
      { current_streak: 9, last_completed_date: '2026-06-13', streak_freezes: 1 },
      today,
    )
    expect(next).toEqual({ current: 10, freezes: 0, freezeUsed: true })
  })

  it('resets when a day was missed and no freeze is left', () => {
    const next = advanceStreak(
      { current_streak: 12, last_completed_date: '2026-06-13', streak_freezes: 0 },
      today,
    )
    expect(next).toEqual({ current: 1, freezes: 0, freezeUsed: false })
  })

  it('resets on a longer gap, and wastes no freeze doing it', () => {
    const next = advanceStreak(
      { current_streak: 20, last_completed_date: '2026-06-12', streak_freezes: 2 },
      today,
    )
    expect(next).toEqual({ current: 1, freezes: 2, freezeUsed: false })
  })

  it('starts at 1 for a first ever completion', () => {
    const next = advanceStreak(
      { current_streak: 0, last_completed_date: null, streak_freezes: 1 },
      today,
    )
    expect(next).toEqual({ current: 1, freezes: 1, freezeUsed: false })
  })

  it('holds steady if today was somehow already credited', () => {
    const next = advanceStreak(
      { current_streak: 4, last_completed_date: today, streak_freezes: 1 },
      today,
    )
    expect(next.current).toBe(4)
  })

  it('crosses a month boundary correctly', () => {
    const next = advanceStreak(
      { current_streak: 3, last_completed_date: '2026-02-28', streak_freezes: 1 },
      '2026-03-01',
    )
    expect(next).toEqual({ current: 4, freezes: 1, freezeUsed: false })
  })
})

// ---------------------------------------------------------------------------
describe('points', () => {
  it('pays base plus a difficulty bonus plus an unaided bonus', () => {
    // base 80, level 3, no hints: 80 + 20 + round(80 * 0.3) = 124
    expect(awardPoints(80, 3, true, 0)).toBe(124)
  })

  it('forfeits the bonus and deducts once hints are used', () => {
    // 80 + 20 - min(round(80*0.15)*2, round(80*0.5)) = 100 - 24 = 76
    expect(awardPoints(80, 3, true, 2)).toBe(76)
  })

  it('caps the hint penalty at half the base', () => {
    expect(awardPoints(80, 1, true, 10)).toBe(80 - 40)
  })

  it('never goes negative', () => {
    expect(awardPoints(10, 1, true, 10)).toBeGreaterThanOrEqual(0)
  })

  it('gives effort credit for a wrong answer', () => {
    expect(awardPoints(150, 5, false, 0)).toBe(10)
    expect(awardPoints(150, 5, false, 3)).toBe(10)
  })

  it('does not reward speed at all', () => {
    // There is no time input to this function, by design.
    expect(awardPoints.length).toBe(4)
  })
})

// ---------------------------------------------------------------------------
describe('answer validation', () => {
  it('compares numerically with a tolerance', () => {
    expect(validateAnswer('numeric', { value: 16 }, { value: 16, tolerance: 0 }, {})).toBe(true)
    expect(validateAnswer('numeric', { value: '16' }, { value: 16, tolerance: 0 }, {})).toBe(true)
    expect(validateAnswer('numeric', { value: 17 }, { value: 16, tolerance: 0 }, {})).toBe(false)
    expect(validateAnswer('numeric', { value: 16.4 }, { value: 16, tolerance: 0.5 }, {})).toBe(true)
    expect(validateAnswer('numeric', { value: 'abc' }, { value: 16 }, {})).toBe(false)
    expect(validateAnswer('numeric', {}, { value: 16 }, {})).toBe(false)
  })

  it('compares options exactly', () => {
    expect(validateAnswer('exact', { value: 'b' }, { value: 'b' }, {})).toBe(true)
    expect(validateAnswer('exact', { value: 'a' }, { value: 'b' }, {})).toBe(false)
  })

  it('is order-sensitive for ordering challenges', () => {
    const answer = { order: ['omar', 'vikram', 'neha'] }
    expect(validateAnswer('exact', { order: ['omar', 'vikram', 'neha'] }, answer, {})).toBe(true)
    expect(validateAnswer('exact', { order: ['vikram', 'omar', 'neha'] }, answer, {})).toBe(false)
  })

  it('ignores spelling and punctuation for text answers', () => {
    const answer = { value: 'a short circuit' }
    expect(validateAnswer('text_normalized', { value: 'A Short-Circuit!' }, answer, {})).toBe(true)
    expect(validateAnswer('text_normalized', { value: 'short circuit' }, answer, {})).toBe(false)
  })

  it('is order-insensitive for set answers', () => {
    const answer = { values: ['a', 'b', 'c'] }
    expect(validateAnswer('set_equal', { values: ['c', 'a', 'b'] }, answer, {})).toBe(true)
    expect(validateAnswer('set_equal', { values: ['a', 'b'] }, answer, {})).toBe(false)
    expect(validateAnswer('set_equal', { values: ['a', 'b', 'b'] }, answer, {})).toBe(false)
  })

  it('compares grids cell by cell', () => {
    const answer = { grid: [[2, 7, 6], [9, 5, 1], [4, 3, 8]] }
    expect(validateAnswer('grid_equal', { grid: [[2, 7, 6], [9, 5, 1], [4, 3, 8]] }, answer, {})).toBe(true)
    expect(validateAnswer('grid_equal', { grid: [[2, 7, 6], [9, 5, 1], [4, 8, 3]] }, answer, {})).toBe(false)
  })

  it('treats object key order as irrelevant', () => {
    expect(canonical({ a: 1, b: 2 })).toBe(canonical({ b: 2, a: 1 }))
    expect(canonical([1, 2])).not.toBe(canonical([2, 1]))
  })
})

// ---------------------------------------------------------------------------
describe('sudoku', () => {
  const valid4 = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ]

  it('accepts a valid 4x4 solution', () => {
    expect(isValidSudoku(valid4)).toBe(true)
  })

  it('rejects a repeated value', () => {
    expect(isValidSudoku([[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 1, 2]])).toBe(false)
  })

  it('rejects values outside the range and unsupported sizes', () => {
    expect(isValidSudoku([[1, 2, 3, 5], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]])).toBe(false)
    expect(isValidSudoku([[1, 2], [2, 1]])).toBe(false)
    expect(isValidSudoku('not a grid')).toBe(false)
  })

  it('honours the puzzle’s given cells', () => {
    expect(matchesGivens(valid4, [[1, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 1]])).toBe(true)
    expect(matchesGivens(valid4, [[2, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])).toBe(false)
  })

  it('validates through the dispatcher with givens', () => {
    const question = { grid: [[1, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 1]] }
    expect(validateAnswer('sudoku_solution', { grid: valid4 }, {}, question)).toBe(true)
    const wrongGivens = { grid: [[2, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }
    expect(validateAnswer('sudoku_solution', { grid: valid4 }, {}, wrongGivens)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
describe('water sort', () => {
  it('accepts fully separated tubes', () => {
    expect(isWaterSortSolved([['red', 'red', 'red'], ['blue', 'blue', 'blue'], []])).toBe(true)
  })

  it('rejects a mixed tube', () => {
    expect(isWaterSortSolved([['red', 'blue'], ['blue', 'red'], []])).toBe(false)
  })

  it('rejects one colour split across two tubes', () => {
    expect(isWaterSortSolved([['red'], ['red'], []])).toBe(false)
  })

  it('rejects anything that is not a list of tubes', () => {
    expect(isWaterSortSolved(null)).toBe(false)
    expect(isWaterSortSolved(['red'])).toBe(false)
  })
})

// ---------------------------------------------------------------------------
describe('matchstick equations', () => {
  it('decodes a digit and an operator', () => {
    expect(decodeCell({ type: 'digit', segments: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })).toBe('8')
    expect(decodeCell({ type: 'digit', segments: ['b', 'c'] })).toBe('1')
    expect(decodeCell({ type: 'op', segments: ['h', 'v'] })).toBe('+')
    expect(decodeCell({ type: 'op', segments: ['h'] })).toBe('-')
    expect(decodeCell({ type: 'op', segments: ['h', 'h2'] })).toBe('=')
  })

  it('refuses segments that read as nothing', () => {
    expect(decodeCell({ type: 'digit', segments: ['a'] })).toBeNull()
    expect(decodeCell({ type: 'op', segments: ['v'] })).toBeNull()
  })

  it('builds cells from an equation and counts its sticks', () => {
    const cells = cellsFromEquation('1+1=2')
    expect(cells.map((c) => decodeCell(c)).join('')).toBe('1+1=2')
    // 1 is 2 sticks, + is 2, = is 2, 2 is 5
    expect(countSticks(cells)).toBe(2 + 2 + 2 + 2 + 5)
  })

  it('evaluates equations without interpreting them as code', () => {
    expect(equationHolds('5+7=12')).toBe(true)
    expect(equationHolds('9-5=4')).toBe(true)
    expect(equationHolds('1+2+3=6')).toBe(true)
    expect(equationHolds('10-4-3=3')).toBe(true)
    expect(equationHolds('6+1=12')).toBe(false)
    expect(equationHolds('5+7=13')).toBe(false)
    expect(equationHolds('5+7')).toBe(false)
    expect(equationHolds('5=7=5')).toBe(false)
    expect(equationHolds('+5=5')).toBe(false)
    expect(equationHolds('')).toBe(false)
  })

  it('accepts a correct single move', () => {
    const question = { cells: cellsFromEquation('6+1=12'), moves: 1 }
    const solution = { cells: cellsFromEquation('5+7=12').map((c) => ({ segments: c.segments })) }
    expect(validateMatchstick(solution, question)).toBe(true)
  })

  it('rejects a solution that used the wrong number of moves', () => {
    const question = { cells: cellsFromEquation('6+1=12'), moves: 2 }
    const solution = { cells: cellsFromEquation('5+7=12').map((c) => ({ segments: c.segments })) }
    expect(validateMatchstick(solution, question)).toBe(false)
  })

  it('rejects a layout that reads as a false equation', () => {
    const question = { cells: cellsFromEquation('6+1=12'), moves: 1 }
    const wrong = { cells: cellsFromEquation('6+7=12').map((c) => ({ segments: c.segments })) }
    expect(validateMatchstick(wrong, question)).toBe(false)
  })

  it('rejects adding sticks out of nowhere', () => {
    const question = { cells: cellsFromEquation('1+1=2'), moves: 1 }
    const cheat = {
      cells: [
        { segments: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }, // an 8, conjured
        { segments: ['h', 'v'] },
        { segments: ['b', 'c'] },
        { segments: ['h', 'h2'] },
        { segments: ['a', 'b', 'g', 'e', 'd'] },
      ],
    }
    expect(validateMatchstick(cheat, question)).toBe(false)
  })

  it('rejects segments that do not exist on that kind of cell', () => {
    const question = { cells: cellsFromEquation('1+1=2'), moves: 1 }
    const bogus = {
      cells: [
        { segments: ['b', 'z'] },
        { segments: ['h', 'v'] },
        { segments: ['b', 'c'] },
        { segments: ['h', 'h2'] },
        { segments: ['a', 'b', 'g', 'e', 'd'] },
      ],
    }
    expect(validateMatchstick(bogus, question)).toBe(false)
  })

  it('accepts any valid solution, not just one stored answer', () => {
    // 9=5-4 can be fixed two ways; both must pass.
    const question = { cells: cellsFromEquation('9=5-4'), moves: 1 }
    for (const answer of ['9-5=4', '5=9-4']) {
      const cells = cellsFromEquation(answer).map((c) => ({ segments: c.segments }))
      expect(validateMatchstick({ cells }, question)).toBe(true)
    }
  })

  it('counts moves between layouts', () => {
    const a = cellsFromEquation('8+3=11')
    const b = cellsFromEquation('8+3=11')
    expect(movesBetween(a, b)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
describe('sliding puzzle validation', () => {
  // One move from home: tile 8 slides left into the gap beside it.
  const start = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 0, 8],
  ]
  const target = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 0],
  ]
  const question = { grid: start, target }

  it('accepts a replay that reaches the target', () => {
    expect(
      validateAnswer('sliding_solved', { moves: [[2, 2]] }, { grid: target }, question),
    ).toBe(true)
  })

  it('rejects a replay that stops short', () => {
    expect(
      validateAnswer('sliding_solved', { moves: [] }, { grid: target }, question),
    ).toBe(false)
  })

  it('rejects a replay that wanders back off the target', () => {
    expect(
      validateAnswer('sliding_solved', { moves: [[2, 2], [2, 1]] }, { grid: target }, question),
    ).toBe(false)
  })

  it('rejects an illegal move in the replay', () => {
    expect(
      validateAnswer('sliding_solved', { moves: [[0, 0]] }, { grid: target }, question),
    ).toBe(false)
  })

  it('rejects a finished board submitted without any moves', () => {
    // The whole point: the target is public, so claiming it proves nothing.
    expect(
      validateAnswer('sliding_solved', { grid: target }, { grid: target }, question),
    ).toBe(false)
  })

  it('refuses an unreasonably long replay', () => {
    const moves = Array.from({ length: 5000 }, () => [2, 1])
    expect(replaySliding(start, moves)).toBeNull()
  })
})

describe('water sort validation', () => {
  const tubes = [['red', 'blue'], ['blue', 'red'], []]
  const question = { tubes, capacity: 4 }

  it('accepts a replay that sorts the tubes', () => {
    // blue off tube 0 into the empty, red off tube 1 onto red, blue onto blue.
    const moves = [[0, 2], [1, 0], [1, 2]]
    expect(replayWaterSort(tubes, moves, 4)).toEqual([['red', 'red'], [], ['blue', 'blue']])
    expect(validateAnswer('water_sort_solved', { moves }, {}, question)).toBe(true)
  })

  it('rejects an illegal pour', () => {
    expect(validateAnswer('water_sort_solved', { moves: [[0, 1]] }, {}, question)).toBe(false)
  })

  it('rejects a replay that leaves the tubes mixed', () => {
    expect(validateAnswer('water_sort_solved', { moves: [[0, 2]] }, {}, question)).toBe(false)
  })

  it('rejects a solved board submitted without any moves', () => {
    expect(
      validateAnswer(
        'water_sort_solved',
        { tubes: [['red', 'red'], ['blue', 'blue'], []] },
        {},
        question,
      ),
    ).toBe(false)
  })
})
