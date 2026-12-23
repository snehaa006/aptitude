import { useCallback, useEffect, useMemo, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MatchstickCell, MatchstickQuestion } from '@/types/domain'
import type { RendererProps } from './types'
import { movesUsed } from '@shared/gameRules'

/**
 * Matchsticks are drawn as real sticks on a seven-segment layout. Lifting one
 * and dropping it in an empty slot is the whole interaction, which keeps the
 * puzzle honest — you cannot add sticks, only move them.
 */

type Line = { x1: number; y1: number; x2: number; y2: number }

const DIGIT_LINES: Record<string, Line> = {
  a: { x1: 12, y1: 7, x2: 48, y2: 7 },
  b: { x1: 53, y1: 12, x2: 53, y2: 45 },
  c: { x1: 53, y1: 55, x2: 53, y2: 88 },
  d: { x1: 12, y1: 93, x2: 48, y2: 93 },
  e: { x1: 7, y1: 55, x2: 7, y2: 88 },
  f: { x1: 7, y1: 12, x2: 7, y2: 45 },
  g: { x1: 12, y1: 50, x2: 48, y2: 50 },
}

const OP_LINES: Record<string, Line> = {
  h: { x1: 8, y1: 42, x2: 42, y2: 42 },
  v: { x1: 25, y1: 25, x2: 25, y2: 59 },
  h2: { x1: 8, y1: 62, x2: 42, y2: 62 },
}

const DIGIT_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
const OP_KEYS = ['h', 'v', 'h2']

function keysFor(type: MatchstickCell['type']) {
  return type === 'digit' ? DIGIT_KEYS : OP_KEYS
}

function linesFor(type: MatchstickCell['type']) {
  return type === 'digit' ? DIGIT_LINES : OP_LINES
}

export function MatchstickRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as MatchstickQuestion
  const original = useMemo(
    () => q.cells.map((c) => ({ type: c.type, segments: [...c.segments] })),
    [q.cells],
  )

  const [cells, setCells] = useState<MatchstickCell[]>(() =>
    original.map((c) => ({ type: c.type, segments: [...c.segments] })),
  )
  const [lifted, setLifted] = useState<{ cell: number; segment: string } | null>(null)
  const [history, setHistory] = useState<MatchstickCell[][]>([])

  useEffect(() => {
    setCells(original.map((c) => ({ type: c.type, segments: [...c.segments] })))
    setLifted(null)
    setHistory([])
  }, [resetKey, original])

  const used = movesUsed(original, cells)
  const allowed = q.moves

  useEffect(() => {
    // The puzzle asks for exactly this many moves, so only then is it an answer.
    setAnswer(used === allowed ? { cells: cells.map((c) => ({ segments: c.segments })) } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, used, allowed])

  const snapshot = useCallback(
    () => setHistory((h) => [...h, cells.map((c) => ({ type: c.type, segments: [...c.segments] }))]),
    [cells],
  )

  const onStick = useCallback(
    (cellIndex: number, segment: string) => {
      if (disabled) return
      if (lifted && lifted.cell === cellIndex && lifted.segment === segment) {
        setLifted(null)
        return
      }
      setLifted({ cell: cellIndex, segment })
    },
    [disabled, lifted],
  )

  const onSlot = useCallback(
    (cellIndex: number, segment: string) => {
      if (disabled || !lifted) return
      snapshot()
      setCells((prev) =>
        prev.map((cell, i) => {
          let segments = cell.segments
          if (i === lifted.cell) segments = segments.filter((s) => s !== lifted.segment)
          if (i === cellIndex) segments = [...segments, segment]
          return { type: cell.type, segments }
        }),
      )
      setLifted(null)
    },
    [disabled, lifted, snapshot],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (!last) return h
      setCells(last)
      setLifted(null)
      return h.slice(0, -1)
    })
  }, [])

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">
        Move exactly {allowed === 1 ? 'one matchstick' : `${allowed} matchsticks`} to make the
        equation true.
      </p>

      <div className="mt-7 overflow-x-auto scrollbar-slim">
        <div className="flex min-w-max items-center justify-center gap-1 rounded-2xl border border-border bg-surface-sunken px-4 py-6 sm:gap-2">
          {cells.map((cell, i) => {
            const lines = linesFor(cell.type)
            const keys = keysFor(cell.type)
            const width = cell.type === 'digit' ? 60 : 50
            return (
              <svg
                key={i}
                viewBox={`0 0 ${width} 100`}
                className={cn('shrink-0', cell.type === 'digit' ? 'h-24 w-14' : 'h-24 w-12')}
                role="group"
                aria-label={`Position ${i + 1}`}
              >
                {keys.map((seg) => {
                  const line = lines[seg]
                  if (!line) return null
                  const lit = cell.segments.includes(seg)
                  const isLifted = lifted?.cell === i && lifted?.segment === seg
                  const isDropTarget = Boolean(lifted) && !lit

                  if (lit) {
                    return (
                      <g key={seg}>
                        <line
                          {...line}
                          stroke={isLifted ? 'var(--accent)' : '#d9a066'}
                          strokeWidth={8}
                          strokeLinecap="round"
                          className={cn(
                            'transition-all',
                            !disabled && 'cursor-pointer',
                            isLifted && 'opacity-70',
                          )}
                          onClick={() => onStick(i, seg)}
                        />
                        {/* The match head, so a stick reads as a matchstick. */}
                        <circle
                          cx={line.x1 === line.x2 ? line.x1 : line.x2}
                          cy={line.y1 === line.y2 ? line.y1 : line.y2}
                          r={4.5}
                          fill={isLifted ? 'var(--accent)' : '#b4452f'}
                          className={cn('transition-all', !disabled && 'cursor-pointer')}
                          onClick={() => onStick(i, seg)}
                        />
                      </g>
                    )
                  }

                  return (
                    <line
                      key={seg}
                      {...line}
                      stroke={isDropTarget ? 'var(--accent)' : 'var(--border)'}
                      strokeWidth={isDropTarget ? 6 : 3}
                      strokeLinecap="round"
                      strokeDasharray="5 5"
                      opacity={isDropTarget ? 0.85 : 0.35}
                      className={cn('transition-all', isDropTarget && !disabled && 'cursor-pointer')}
                      onClick={() => isDropTarget && onSlot(i, seg)}
                    />
                  )
                })}
              </svg>
            )
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3">
        <p className="text-sm font-semibold text-fg-muted">
          {lifted
            ? 'Stick lifted — tap a dashed slot to place it.'
            : used === 0
              ? 'Tap a matchstick to lift it.'
              : `${used} of ${allowed} move${allowed === 1 ? '' : 's'} used`}
        </p>

        {used > allowed && (
          <p className="rounded-lg bg-danger-soft px-3.5 py-2 text-sm font-medium text-danger">
            That is {used} moves — the puzzle allows {allowed}. Undo one.
          </p>
        )}

        <button
          type="button"
          disabled={disabled || history.length === 0}
          onClick={undo}
          className={cn(
            'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-5',
            'text-sm font-semibold text-fg-muted transition-all hover:border-border-strong hover:text-fg',
            'disabled:pointer-events-none disabled:opacity-40',
          )}
        >
          <Undo2 className="size-4" />
          Undo
        </button>
      </div>
    </div>
  )
}
