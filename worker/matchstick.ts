/**
 * Matchstick equations.
 *
 * A puzzle is a row of cells. A digit cell is a seven-segment display; an
 * operator cell has three slots. A matchstick is a lit segment, so "moving one
 * matchstick" means unlighting one segment and lighting another — anywhere in
 * the row, including across cells, which is what the classic puzzles require.
 *
 * A submission is judged on three things, all of which must hold:
 *   1. the number of sticks is unchanged (you move them, you do not add any),
 *   2. exactly the allowed number of sticks moved,
 *   3. every cell still reads as a valid glyph, and the equation is true.
 *
 * Checking the arithmetic rather than diffing against one stored answer means
 * any valid solution is accepted, which matters because several of these
 * puzzles have more than one.
 */

export type CellKind = 'digit' | 'op'

export interface MatchCell {
  type: CellKind
  segments: string[]
}

/** Standard seven-segment layout: a top, b top-right, c bottom-right,
 *  d bottom, e bottom-left, f top-left, g middle. */
const DIGIT_SEGMENTS: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'c', 'd'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
}

/** h middle horizontal, v vertical, h2 lower horizontal. */
const OP_SEGMENTS: Record<string, string[]> = {
  '-': ['h'],
  '+': ['h', 'v'],
  '=': ['h', 'h2'],
}

export const DIGIT_SEGMENT_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const
export const OP_SEGMENT_KEYS = ['h', 'v', 'h2'] as const

function key(segments: readonly string[]): string {
  return [...new Set(segments)].sort().join('')
}

const DIGIT_LOOKUP = new Map(Object.entries(DIGIT_SEGMENTS).map(([ch, s]) => [key(s), ch]))
const OP_LOOKUP = new Map(Object.entries(OP_SEGMENTS).map(([ch, s]) => [key(s), ch]))

export function segmentsFor(char: string): string[] {
  return DIGIT_SEGMENTS[char] ?? OP_SEGMENTS[char] ?? []
}

/** Build the cell list for a puzzle written as a plain string, e.g. "6+4=4". */
export function cellsFromEquation(equation: string): MatchCell[] {
  return [...equation].map((ch) => {
    if (ch in DIGIT_SEGMENTS) return { type: 'digit' as const, segments: [...DIGIT_SEGMENTS[ch]] }
    if (ch in OP_SEGMENTS) return { type: 'op' as const, segments: [...OP_SEGMENTS[ch]] }
    throw new Error(`Unsupported matchstick character: ${ch}`)
  })
}

/** Decode a cell back to its character, or null if the segments read as nothing. */
export function decodeCell(cell: { type: CellKind; segments: string[] }): string | null {
  const lookup = cell.type === 'digit' ? DIGIT_LOOKUP : OP_LOOKUP
  return lookup.get(key(cell.segments)) ?? null
}

export function countSticks(cells: { segments: string[] }[]): number {
  return cells.reduce((n, c) => n + new Set(c.segments).size, 0)
}

/** How many sticks changed position between two layouts. */
export function movesBetween(
  before: { segments: string[] }[],
  after: { segments: string[] }[],
): number {
  let removed = 0
  for (let i = 0; i < before.length; i++) {
    const was = new Set(before[i].segments)
    const now = new Set(after[i]?.segments ?? [])
    for (const seg of was) if (!now.has(seg)) removed++
  }
  return removed
}

/**
 * Evaluate a statement of integers joined by + and -, with exactly one =.
 * Parsed by hand rather than evaluated, so nothing from a submission is ever
 * interpreted as code.
 */
export function equationHolds(expression: string): boolean {
  if (!/^[0-9+\-=]+$/.test(expression)) return false

  const sides = expression.split('=')
  if (sides.length !== 2) return false

  const values = sides.map(evaluateSide)
  if (values[0] === null || values[1] === null) return false
  return values[0] === values[1]
}

function evaluateSide(side: string): number | null {
  if (!/^\d+([+\-]\d+)*$/.test(side)) return null

  const tokens = side.match(/\d+|[+\-]/g)
  if (!tokens) return null

  let total = Number(tokens[0])
  if (!Number.isFinite(total)) return null

  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i]
    const value = Number(tokens[i + 1])
    if (!Number.isFinite(value)) return null
    total = op === '+' ? total + value : total - value
  }
  return total
}

export interface MatchstickQuestion {
  cells: MatchCell[]
  moves: number
}

/** The full judgement for a matchstick submission. */
export function validateMatchstick(submitted: unknown, question: unknown): boolean {
  const q = question as MatchstickQuestion | null
  const s = submitted as { cells?: { segments?: unknown }[] } | null

  if (!q || !Array.isArray(q.cells) || !s || !Array.isArray(s.cells)) return false
  if (s.cells.length !== q.cells.length) return false

  const after = s.cells.map((cell, i) => {
    const segments = Array.isArray(cell?.segments) ? cell.segments.map(String) : []
    // The cell's kind belongs to the puzzle, not to the submission.
    return { type: q.cells[i].type, segments: [...new Set(segments)] }
  })

  // Every segment named must actually exist on that kind of cell.
  for (const cell of after) {
    const allowed: readonly string[] =
      cell.type === 'digit' ? DIGIT_SEGMENT_KEYS : OP_SEGMENT_KEYS
    if (cell.segments.some((seg) => !allowed.includes(seg))) return false
  }

  if (countSticks(after) !== countSticks(q.cells)) return false
  if (movesBetween(q.cells, after) !== q.moves) return false

  const chars: string[] = []
  for (const cell of after) {
    const ch = decodeCell(cell)
    if (ch === null) return false
    chars.push(ch)
  }

  return equationHolds(chars.join(''))
}
