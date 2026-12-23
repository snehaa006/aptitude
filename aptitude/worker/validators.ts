/**
 * Answer validation. This is the only place a submission is judged, and it
 * runs on the server — the client never receives the answer it is being
 * checked against until after the attempt is recorded.
 *
 * Ported from the plpgsql validators in the Postgres version, with the same
 * semantics, so the original test cases still describe the behaviour.
 */

import { validateMatchstick } from './matchstick'
import {
  isWaterSorted,
  replaySliding,
  replayWaterSort,
  sameGrid,
} from '../shared/gameRules'

export type Validator =
  | 'exact'
  | 'numeric'
  | 'text_normalized'
  | 'set_equal'
  | 'grid_equal'
  | 'sudoku_solution'
  | 'water_sort_solved'
  | 'matchstick_equation'
  | 'sliding_solved'

type Json = unknown

/** Key-order-insensitive, array-order-sensitive — matching jsonb equality. */
export function canonical(value: Json): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const obj = value as Record<string, Json>
  const keys = Object.keys(obj).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`).join(',')}}`
}

export function deepEqual(a: Json, b: Json): boolean {
  return canonical(a) === canonical(b)
}

export function validateAnswer(
  validator: Validator,
  submitted: Json,
  answer: Json,
  questionData: Json,
): boolean {
  if (submitted === null || submitted === undefined) return false
  const sub = submitted as Record<string, Json>
  const ans = (answer ?? {}) as Record<string, Json>

  switch (validator) {
    case 'exact':
      return deepEqual(submitted, answer)

    case 'numeric': {
      const got = Number(sub.value)
      const want = Number(ans.value)
      if (!Number.isFinite(got) || !Number.isFinite(want)) return false
      const tolerance = Number(ans.tolerance ?? 0)
      return Math.abs(got - want) <= (Number.isFinite(tolerance) ? tolerance : 0)
    }

    case 'text_normalized':
      return normalizeText(sub.value) === normalizeText(ans.value)

    case 'set_equal': {
      const got = asStringArray(sub.values)
      const want = asStringArray(ans.values)
      if (got === null || want === null || got.length !== want.length) return false
      return canonical([...got].sort()) === canonical([...want].sort())
    }

    case 'grid_equal':
      return deepEqual(sub.grid, ans.grid)

    case 'sudoku_solution': {
      const grid = sub.grid
      const givens = (questionData as Record<string, Json> | null)?.grid
      return isValidSudoku(grid) && matchesGivens(grid, givens)
    }

    case 'water_sort_solved': {
      // The finished board is trivially derivable, so a claim of success is
      // worth nothing. Replay the pours the player actually made instead.
      const q = questionData as { tubes?: string[][]; capacity?: number } | null
      if (!Array.isArray(q?.tubes)) return false
      const final = replayWaterSort(q.tubes, sub.moves, Number(q.capacity) || 4)
      return final !== null && isWaterSorted(final)
    }

    case 'matchstick_equation':
      // Judged by arithmetic, not by diffing against one stored layout, so
      // every valid solution is accepted.
      return validateMatchstick(submitted, questionData)

    case 'sliding_solved': {
      // The target is drawn on screen, so the same reasoning applies.
      const q = questionData as { grid?: number[][]; target?: number[][] } | null
      if (!Array.isArray(q?.grid) || !Array.isArray(q?.target)) return false
      const final = replaySliding(q.grid, sub.moves)
      return final !== null && sameGrid(final, q.target)
    }

    default:
      return deepEqual(submitted, answer)
  }
}

function normalizeText(value: Json): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function asStringArray(value: Json): string[] | null {
  if (!Array.isArray(value)) return null
  return value.map((v) => String(v))
}

/**
 * Validates the grid itself rather than diffing against one stored solution,
 * so any genuinely valid completion is accepted.
 */
export function isValidSudoku(grid: Json): boolean {
  if (!Array.isArray(grid)) return false
  const n = grid.length

  const boxes: Record<number, [number, number]> = {
    4: [2, 2],
    6: [2, 3],
    9: [3, 3],
  }
  const shape = boxes[n]
  if (!shape) return false
  const [boxH, boxW] = shape

  const cells: number[][] = []
  for (const row of grid) {
    if (!Array.isArray(row) || row.length !== n) return false
    const nums: number[] = []
    for (const cell of row) {
      const v = Number(cell)
      if (!Number.isInteger(v) || v < 1 || v > n) return false
      nums.push(v)
    }
    cells.push(nums)
  }

  const allDistinct = (values: number[]) => new Set(values).size === n

  for (let r = 0; r < n; r++) if (!allDistinct(cells[r])) return false

  for (let c = 0; c < n; c++) {
    if (!allDistinct(cells.map((row) => row[c]))) return false
  }

  for (let br = 0; br < n / boxH; br++) {
    for (let bc = 0; bc < n / boxW; bc++) {
      const box: number[] = []
      for (let r = br * boxH; r < br * boxH + boxH; r++) {
        for (let c = bc * boxW; c < bc * boxW + boxW; c++) box.push(cells[r][c])
      }
      if (!allDistinct(box)) return false
    }
  }

  return true
}

/** A submission must agree with the cells the puzzle supplied. 0 marks a blank. */
export function matchesGivens(grid: Json, givens: Json): boolean {
  if (!Array.isArray(givens)) return true
  if (!Array.isArray(grid)) return false

  for (let r = 0; r < givens.length; r++) {
    const row = givens[r]
    if (!Array.isArray(row)) continue
    for (let c = 0; c < row.length; c++) {
      const given = Number(row[c])
      if (!given) continue // 0 or null: the solver had to fill it
      const gridRow = grid[r]
      if (!Array.isArray(gridRow) || Number(gridRow[c]) !== given) return false
    }
  }
  return true
}

/** Solved when every non-empty tube is one colour and no colour is split. */
export function isWaterSortSolved(tubes: Json): boolean {
  if (!Array.isArray(tubes)) return false
  const owned = new Set<string>()

  for (const tube of tubes) {
    if (!Array.isArray(tube)) return false
    if (tube.length === 0) continue

    const first = String(tube[0])
    if (tube.some((unit) => String(unit) !== first)) return false
    if (owned.has(first)) return false
    owned.add(first)
  }

  return true
}
