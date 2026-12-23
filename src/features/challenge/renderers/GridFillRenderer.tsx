import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import type { GridFillQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function GridFillRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as GridFillQuestion
  const given = q.grid

  const blank = useMemo(() => given.map((row) => [...row]), [given])
  const [grid, setGrid] = useState<number[][]>(() => blank.map((r) => [...r]))

  useEffect(() => {
    setGrid(blank.map((r) => [...r]))
  }, [resetKey, blank])

  useEffect(() => {
    const complete = grid.every((row) => row.every((v) => v > 0))
    setAnswer(complete ? { grid } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid])

  function setCell(r: number, c: number, raw: string) {
    const digits = raw.replace(/\D/g, '')
    const value = digits === '' ? 0 : Number(digits.slice(-1))
    if (value !== 0 && (value < (q.min ?? 1) || value > (q.max ?? 9))) return
    setGrid((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? value : v))))
  }

  const target = q.target
  const rowSums = grid.map((row) => row.reduce((a, b) => a + b, 0))
  const colSums = grid[0].map((_, c) => grid.reduce((a, row) => a + row[c], 0))

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>
      {q.note && <p className="mt-2 text-sm text-fg-subtle">{q.note}</p>}

      <div className="mt-6 flex justify-center">
        <div className="inline-block">
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${q.size}, minmax(0, 1fr)) auto` }}
          >
            {grid.map((row, r) => (
              <GridRow
                key={r}
                row={row}
                r={r}
                given={given}
                disabled={disabled}
                target={target}
                rowSum={rowSums[r]}
                onChange={setCell}
                min={q.min ?? 1}
                max={q.max ?? 9}
              />
            ))}

            {/* Column totals, so the constraint is visible while solving. */}
            {colSums.map((sum, c) => (
              <span
                key={`col-${c}`}
                className={cn(
                  'tabular grid h-7 place-items-center rounded text-xs font-bold',
                  target === undefined
                    ? 'text-fg-subtle'
                    : sum === target
                      ? 'text-success'
                      : grid.every((row) => row[c] > 0)
                        ? 'text-danger'
                        : 'text-fg-subtle',
                )}
              >
                {sum}
              </span>
            ))}
            <span />
          </div>

          {target !== undefined && (
            <p className="mt-4 text-center text-sm font-semibold text-fg-muted">
              Every row, column and diagonal must total{' '}
              <span className="tabular text-accent">{target}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function GridRow({
  row,
  r,
  given,
  disabled,
  target,
  rowSum,
  onChange,
  min,
  max,
}: {
  row: number[]
  r: number
  given: number[][]
  disabled: boolean
  target?: number
  rowSum: number
  onChange: (r: number, c: number, raw: string) => void
  min: number
  max: number
}) {
  return (
    <>
      {row.map((value, c) => {
        const isGiven = given[r][c] > 0
        return isGiven ? (
          <span
            key={c}
            className="tabular grid size-14 place-items-center rounded-lg border border-border-strong bg-surface-sunken text-xl font-extrabold text-fg sm:size-16"
          >
            {value}
          </span>
        ) : (
          <input
            key={c}
            type="text"
            inputMode="numeric"
            value={value === 0 ? '' : value}
            onChange={(e) => onChange(r, c, e.target.value)}
            disabled={disabled}
            aria-label={`Row ${r + 1}, column ${c + 1}`}
            min={min}
            max={max}
            className={cn(
              'tabular size-14 rounded-lg border-2 bg-surface text-center text-xl font-extrabold outline-none transition-all sm:size-16',
              value === 0
                ? 'border-dashed border-accent/60 text-fg'
                : 'border-accent bg-accent-soft text-accent',
              'focus:border-accent focus:ring-4 focus:ring-accent-soft',
              disabled && 'opacity-70',
            )}
          />
        )
      })}
      <span
        className={cn(
          'tabular grid w-7 place-items-center text-xs font-bold',
          target === undefined
            ? 'text-fg-subtle'
            : rowSum === target
              ? 'text-success'
              : row.every((v) => v > 0)
                ? 'text-danger'
                : 'text-fg-subtle',
        )}
      >
        {rowSum}
      </span>
    </>
  )
}
