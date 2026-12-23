import { describe, expect, it } from 'vitest'
import { isWaterSorted, movesUsed, pour, sameGrid, slide } from './gameRules'

describe('water sort rules', () => {
  const CAP = 4

  it('pours onto the same colour', () => {
    const next = pour([['red', 'red'], ['red']], 1, 0, CAP)
    expect(next).toEqual([['red', 'red', 'red'], []])
  })

  it('refuses to pour onto a different colour', () => {
    expect(pour([['red'], ['blue']], 0, 1, CAP)).toBeNull()
  })

  it('pours into an empty tube', () => {
    const next = pour([['red', 'blue'], []], 0, 1, CAP)
    expect(next).toEqual([['red'], ['blue']])
  })

  it('moves the whole top run at once', () => {
    const next = pour([['red', 'blue', 'blue'], ['blue']], 0, 1, CAP)
    expect(next).toEqual([['red'], ['blue', 'blue', 'blue']])
  })

  it('moves only as much as fits, leaving the rest behind', () => {
    // 3 blue on top, room for 2: two move across and one stays.
    const next = pour([['blue', 'blue', 'blue'], ['blue', 'blue']], 0, 1, CAP)
    expect(next).toEqual([['blue'], ['blue', 'blue', 'blue', 'blue']])
  })

  it('refuses a full destination, an empty source, and a pour onto itself', () => {
    expect(pour([['red'], ['blue', 'blue', 'blue', 'blue']], 0, 1, CAP)).toBeNull()
    expect(pour([[], ['blue']], 0, 1, CAP)).toBeNull()
    expect(pour([['red'], []], 0, 0, CAP)).toBeNull()
  })

  it('refuses to tip a uniform tube into an empty one, which changes nothing', () => {
    expect(pour([['red', 'red'], []], 0, 1, CAP)).toBeNull()
  })

  it('never mutates the board it was given', () => {
    const before = [['red', 'blue'], []]
    const snapshot = JSON.stringify(before)
    pour(before, 0, 1, CAP)
    expect(JSON.stringify(before)).toBe(snapshot)
  })

  it('recognises a solved board', () => {
    expect(isWaterSorted([['red', 'red'], ['blue', 'blue'], []])).toBe(true)
    expect(isWaterSorted([['red', 'blue'], []])).toBe(false)
    expect(isWaterSorted([['red'], ['red'], []])).toBe(false)
  })
})

describe('sliding puzzle rules', () => {
  const board = [
    [1, 2, 3],
    [4, 0, 6],
    [7, 8, 5],
  ]

  it('slides a tile next to the gap', () => {
    expect(slide(board, 1, 0)).toEqual([
      [1, 2, 3],
      [0, 4, 6],
      [7, 8, 5],
    ])
  })

  it('slides from above and below the gap', () => {
    expect(slide(board, 0, 1)?.[1][1]).toBe(2)
    expect(slide(board, 2, 1)?.[1][1]).toBe(8)
  })

  it('refuses a tile that does not touch the gap', () => {
    expect(slide(board, 0, 0)).toBeNull()
    expect(slide(board, 2, 2)).toBeNull()
  })

  it('refuses to move the gap itself, or anything off the board', () => {
    expect(slide(board, 1, 1)).toBeNull()
    expect(slide(board, 5, 5)).toBeNull()
    expect(slide(board, -1, 0)).toBeNull()
  })

  it('never mutates the board it was given', () => {
    const snapshot = JSON.stringify(board)
    slide(board, 1, 0)
    expect(JSON.stringify(board)).toBe(snapshot)
  })

  it('compares boards', () => {
    expect(sameGrid(board, board.map((r) => [...r]))).toBe(true)
    expect(sameGrid(board, [[1, 2, 3], [4, 6, 0], [7, 8, 5]])).toBe(false)
  })

  it('a move and its reverse return the original board', () => {
    const moved = slide(board, 1, 0)!
    const back = slide(moved, 1, 1)!
    expect(sameGrid(back, board)).toBe(true)
  })
})

describe('matchstick move counting', () => {
  const before = [{ segments: ['a', 'b', 'c'] }, { segments: ['h', 'v'] }]

  it('counts nothing when nothing moved', () => {
    expect(movesUsed(before, before)).toBe(0)
  })

  it('counts a stick taken from a cell', () => {
    const after = [{ segments: ['a', 'b', 'c'] }, { segments: ['h'] }]
    expect(movesUsed(before, after)).toBe(1)
  })

  it('counts a move across cells once', () => {
    const after = [{ segments: ['a', 'b', 'c', 'd'] }, { segments: ['h'] }]
    expect(movesUsed(before, after)).toBe(1)
  })

  it('counts two separate moves', () => {
    const after = [{ segments: ['a'] }, { segments: ['h', 'v', 'h2'] }]
    expect(movesUsed(before, after)).toBe(2)
  })
})
