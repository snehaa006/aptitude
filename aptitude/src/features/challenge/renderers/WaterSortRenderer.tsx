import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { WaterSortQuestion } from '@/types/domain'
import type { RendererProps } from './types'
import { isWaterSorted, pour } from '@shared/gameRules'

export function WaterSortRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as WaterSortQuestion
  const capacity = q.capacity ?? 4

  const start = useMemo(() => q.tubes.map((t) => [...t]), [q.tubes])
  const [tubes, setTubes] = useState<string[][]>(() => start.map((t) => [...t]))
  const [selected, setSelected] = useState<number | null>(null)
  const [history, setHistory] = useState<string[][][]>([])
  // The server replays these, so the move log is the actual answer.
  const [moveLog, setMoveLog] = useState<[number, number][]>([])
  const [illegal, setIllegal] = useState<number | null>(null)

  useEffect(() => {
    setTubes(start.map((t) => [...t]))
    setSelected(null)
    setHistory([])
    setMoveLog([])
  }, [resetKey, start])

  const solved = isWaterSorted(tubes)

  useEffect(() => {
    setAnswer(solved ? { moves: moveLog } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tubes, solved, moveLog])

  const tap = useCallback(
    (index: number) => {
      if (disabled || solved) return

      if (selected === null) {
        if (tubes[index].length === 0) return // nothing to pick up
        setSelected(index)
        return
      }

      if (selected === index) {
        setSelected(null)
        return
      }

      const next = pour(tubes, selected, index, capacity)
      if (!next) {
        // Flash the destination so an illegal pour is explained, not ignored.
        setIllegal(index)
        window.setTimeout(() => setIllegal(null), 350)
        setSelected(tubes[index].length > 0 ? index : null)
        return
      }

      setHistory((h) => [...h, tubes.map((t) => [...t])])
      setMoveLog((log) => [...log, [selected, index]])
      setTubes(next)
      setSelected(null)
    },
    [disabled, solved, selected, tubes, capacity],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (!last) return h
      setTubes(last)
      setSelected(null)
      setMoveLog((log) => log.slice(0, -1))
      return h.slice(0, -1)
    })
  }, [])

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">
        Pour the colours until every tube holds just one.
      </p>

      <div className="mt-8 flex flex-wrap items-end justify-center gap-4 sm:gap-6">
        {tubes.map((tube, i) => {
          const isSource = selected === i
          const isIllegal = illegal === i
          const complete = tube.length === capacity && new Set(tube).size === 1

          return (
            <motion.button
              key={i}
              type="button"
              disabled={disabled || solved}
              aria-label={
                tube.length
                  ? `Tube ${i + 1}, holding ${tube.join(', ')}`
                  : `Tube ${i + 1}, empty`
              }
              onClick={() => tap(i)}
              animate={{
                y: isSource ? -14 : 0,
                x: isIllegal ? [0, -5, 5, -3, 0] : 0,
              }}
              transition={{ duration: isIllegal ? 0.3 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'relative flex flex-col-reverse gap-1 rounded-b-2xl rounded-t-md border-2 p-1.5 transition-colors',
                'bg-surface-sunken',
                isSource
                  ? 'border-accent shadow-[var(--shadow-glow)]'
                  : isIllegal
                    ? 'border-danger'
                    : complete
                      ? 'border-success/60'
                      : 'border-border-strong',
                !disabled && !solved && 'hover:border-accent/70',
              )}
              style={{ width: 52 }}
            >
              {Array.from({ length: capacity }, (_, slot) => {
                const colour = tube[slot]
                return (
                  <span
                    key={slot}
                    className={cn(
                      'block h-9 rounded-sm transition-all duration-300',
                      !colour && 'bg-transparent',
                    )}
                    style={colour ? { background: q.colors[colour] ?? '#64748b' } : undefined}
                  />
                )
              })}
              {complete && (
                <CheckCircle2 className="absolute -top-7 left-1/2 size-4 -translate-x-1/2 text-success" />
              )}
            </motion.button>
          )
        })}
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        {solved ? (
          <p className="inline-flex items-center gap-2 rounded-xl bg-success-soft px-4 py-2.5 text-sm font-bold text-success">
            <CheckCircle2 className="size-4" />
            Every colour sorted — submit to finish
          </p>
        ) : (
          <p className="text-center text-sm text-fg-muted">
            {selected === null
              ? 'Tap a tube to pick it up.'
              : `Tube ${selected + 1} is ready — tap where to pour it.`}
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
          Undo{history.length > 0 ? ` (${history.length})` : ''}
        </button>
      </div>
    </div>
  )
}
