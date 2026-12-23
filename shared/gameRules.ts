/**
 * Pure game rules, kept out of the components so they can be tested directly.
 *
 * These exist to make the boards playable — to stop a user making a move the
 * game does not allow. They are not a security boundary: the server re-judges
 * every submitted board regardless of what happened in the browser.
 */

// ---------------------------------------------------------------------------
// Water sort
// ---------------------------------------------------------------------------

/**
 * A pour is legal when the destination is empty or already shows the same
 * colour on top. Only the top run of one colour moves, and only as much as
 * fits. Returns the new board, or null when the move is not allowed.
 */
export function pour(
  tubes: string[][],
  from: number,
  to: number,
  capacity: number,
): string[][] | null {
  if (from === to) return null
  const src = tubes[from]
  const dst = tubes[to]
  if (!src?.length || !dst) return null
  if (dst.length >= capacity) return null

  const colour = src[src.length - 1]
  if (dst.length > 0 && dst[dst.length - 1] !== colour) return null

  let run = 0
  for (let i = src.length - 1; i >= 0 && src[i] === colour; i--) run++
  const amount = Math.min(run, capacity - dst.length)
  if (amount <= 0) return null

  // Tipping an already-uniform tube into an empty one achieves nothing.
  if (dst.length === 0 && run === src.length) return null

  const next = tubes.map((t) => [...t])
  next[from] = next[from].slice(0, src.length - amount)
  next[to] = [...dst, ...Array<string>(amount).fill(colour)]
  return next
}

/** Solved when every non-empty tube is one colour and no colour is split. */
export function isWaterSorted(tubes: string[][]): boolean {
  const owned = new Set<string>()
  for (const tube of tubes) {
    if (tube.length === 0) continue
    if (new Set(tube).size !== 1) return false
    if (owned.has(tube[0])) return false
    owned.add(tube[0])
  }
  return true
}

// ---------------------------------------------------------------------------
// Sliding puzzle
// ---------------------------------------------------------------------------

/** A tile may move only into the empty square beside it. */
export function slide(grid: number[][], r: number, c: number): number[][] | null {
  const n = grid.length
  if (r < 0 || r >= n || c < 0 || c >= grid[r].length) return null
  if (grid[r][c] === 0) return null

  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const br = r + dr
    const bc = c + dc
    if (br < 0 || br >= n || bc < 0 || bc >= grid[br].length) continue
    if (grid[br][bc] !== 0) continue
    const next = grid.map((row) => [...row])
    next[br][bc] = next[r][c]
    next[r][c] = 0
    return next
  }
  return null
}

export function sameGrid(a: number[][], b: number[][]): boolean {
  if (a.length !== b.length) return false
  return a.every((row, r) => row.length === b[r].length && row.every((v, c) => v === b[r][c]))
}

// ---------------------------------------------------------------------------
// Matchstick
// ---------------------------------------------------------------------------

/** Sticks lifted out of their original slots — that is, moves spent. */
export function movesUsed(
  before: { segments: string[] }[],
  after: { segments: string[] }[],
): number {
  let removed = 0
  before.forEach((cell, i) => {
    const now = new Set(after[i]?.segments ?? [])
    for (const seg of cell.segments) if (!now.has(seg)) removed++
  })
  return removed
}

// ---------------------------------------------------------------------------
// Replay
// ---------------------------------------------------------------------------
// The goal state of a water-sort or sliding puzzle is public — it is either
// trivially derivable or drawn on screen. Accepting a finished board would
// therefore accept a claim, not a solution. The server instead replays the
// moves the player actually made, so producing a valid submission requires
// genuinely solving the puzzle. These same functions run in the browser, which
// is what guarantees the two sides agree on what a legal move is.

/** How many moves a replay will accept before giving up. */
export const MAX_REPLAY_MOVES = 2000

export type WaterMove = [number, number]
export type SlideMove = [number, number]

/** Replay pours from the starting tubes. Returns null if any move is illegal. */
export function replayWaterSort(
  start: string[][],
  moves: unknown,
  capacity: number,
): string[][] | null {
  if (!Array.isArray(moves) || moves.length > MAX_REPLAY_MOVES) return null

  let board = start.map((t) => [...t])
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 2) return null
    const from = Number(move[0])
    const to = Number(move[1])
    if (!Number.isInteger(from) || !Number.isInteger(to)) return null
    const next = pour(board, from, to, capacity)
    if (!next) return null
    board = next
  }
  return board
}

/** Replay tile slides from the starting grid. Returns null if any is illegal. */
export function replaySliding(start: number[][], moves: unknown): number[][] | null {
  if (!Array.isArray(moves) || moves.length > MAX_REPLAY_MOVES) return null

  let board = start.map((r) => [...r])
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 2) return null
    const r = Number(move[0])
    const c = Number(move[1])
    if (!Number.isInteger(r) || !Number.isInteger(c)) return null
    const next = slide(board, r, c)
    if (!next) return null
    board = next
  }
  return board
}
