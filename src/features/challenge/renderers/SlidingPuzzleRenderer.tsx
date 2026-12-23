import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SlidingQuestion } from '@/types/domain'
import type { RendererProps } from './types'
import { sameGrid, slide } from '@shared/gameRules'

export function SlidingPuzzleRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as SlidingQuestion
  const size = q.size
  const start = useMemo(() => q.grid.map((r) => [...r]), [q.grid])
  const target = q.target

  const [grid, setGrid] = useState<number[][]>(() => start.map((r) => [...r]))
  const [history, setHistory] = useState<number[][][]>([])
  // The target is on screen, so the server replays these rather than
  // trusting a finished board.
  const [moveLog, setMoveLog] = useState<[number, number][]>([])

  useEffect(() => {
    setGrid(start.map((r) => [...r]))
    setHistory([])
    setMoveLog([])
  }, [resetKey, start])

  const solved = useMemo(() => sameGrid(grid, target), [grid, target])

  useEffect(() => {
    setAnswer(solved ? { moves: moveLog } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, solved, moveLog])

  const move = useCallback(
    (r: number, c: number) => {
      if (disabled || solved || grid[r][c] === 0) return
      const next = slide(grid, r, c)
      if (!next) return
      setHistory((h) => [...h, grid.map((row) => [...row])])
      setMoveLog((log) => [...log, [r, c]])
      setGrid(next)
    },
    [disabled, solved, grid],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (!last) return h
      setGrid(last)
      setMoveLog((log) => log.slice(0, -1))
      return h.slice(0, -1)
    })
  }, [])

  const canMove = (r: number, c: number) => grid[r][c] !== 0 && slide(grid, r, c) !== null

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">
        Slide the tiles back into order, with the empty square last.
      </p>

      <div className="mt-7 flex flex-col items-center gap-5">
        <div
          className="grid gap-2 rounded-2xl border border-border bg-surface-sunken p-2"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((value, c) => {
              if (value === 0) {
                return <span key={`${r}-${c}`} className="size-16 sm:size-20" aria-hidden />
              }
              const movable = canMove(r, c)
              const home = target[r][c] === value
              return (
                <motion.button
                  key={value}
                  layout
                  transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                  type="button"
                  disabled={disabled || solved || !movable}
                  onClick={() => move(r, c)}
                  aria-label={`Tile ${value}${movable ? ', can move' : ''}`}
                  className={cn(
                    'tabular grid size-16 place-items-center rounded-xl border text-2xl font-extrabold transition-colors sm:size-20',
                    home
                      ? 'border-success/50 bg-success-soft text-success'
                      : 'border-border bg-surface text-fg',
                    movable && !disabled && !solved
                      ? 'cursor-pointer hover:border-accent hover:bg-accent-soft hover:text-accent'
                      : 'cursor-default opacity-90',
                  )}
                >
                  {value}
                </motion.button>
              )
            }),
          )}
        </div>

        {solved ? (
          <p className="inline-flex items-center gap-2 rounded-xl bg-success-soft px-4 py-2.5 text-sm font-bold text-success">
            <CheckCircle2 className="size-4" />
            Solved in {history.length} moves — submit to finish
          </p>
        ) : (
          <p className="text-sm text-fg-muted">
            {history.length} move{history.length === 1 ? '' : 's'} so far
            {q.min_moves ? ` · it can be done in ${q.min_moves}` : ''}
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
