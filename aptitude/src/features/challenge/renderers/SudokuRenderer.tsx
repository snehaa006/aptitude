import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eraser, Pencil, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SudokuQuestion } from '@/types/domain'
import type { RendererProps } from './types'

const BOX: Record<number, [number, number]> = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }

interface Move {
  r: number
  c: number
  previous: number
  previousNotes: number[]
}

export function SudokuRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as SudokuQuestion
  const size = q.size
  const [boxH, boxW] = BOX[size] ?? [3, 3]

  const given = q.grid
  const blank = useMemo(() => given.map((row) => [...row]), [given])

  const [grid, setGrid] = useState<number[][]>(() => blank.map((r) => [...r]))
  const [notes, setNotes] = useState<Record<string, number[]>>({})
  const [selected, setSelected] = useState<[number, number] | null>(null)
  const [noteMode, setNoteMode] = useState(false)
  const [history, setHistory] = useState<Move[]>([])

  useEffect(() => {
    setGrid(blank.map((r) => [...r]))
    setNotes({})
    setSelected(null)
    setHistory([])
  }, [resetKey, blank])

  useEffect(() => {
    const complete = grid.every((row) => row.every((v) => v > 0))
    setAnswer(complete ? { grid } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid])

  const isGiven = (r: number, c: number) => given[r][c] > 0

  const place = useCallback(
    (value: number) => {
      if (disabled || !selected) return
      const [r, c] = selected
      if (isGiven(r, c)) return
      const noteKey = `${r},${c}`

      if (noteMode && value > 0) {
        setNotes((prev) => {
          const current = prev[noteKey] ?? []
          return {
            ...prev,
            [noteKey]: current.includes(value)
              ? current.filter((v) => v !== value)
              : [...current, value].sort((a, b) => a - b),
          }
        })
        return
      }

      setHistory((h) => [...h, { r, c, previous: grid[r][c], previousNotes: notes[noteKey] ?? [] }])
      setGrid((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? value : v))))
      // Writing a number clears that cell's pencil marks.
      setNotes((prev) => ({ ...prev, [noteKey]: [] }))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled, selected, noteMode, grid, notes],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (!last) return h
      setGrid((prev) =>
        prev.map((row, ri) => row.map((v, ci) => (ri === last.r && ci === last.c ? last.previous : v))),
      )
      setNotes((prev) => ({ ...prev, [`${last.r},${last.c}`]: last.previousNotes }))
      setSelected([last.r, last.c])
      return h.slice(0, -1)
    })
  }, [])

  // Keyboard play, which is how most people solve these on a laptop.
  useEffect(() => {
    if (disabled) return
    const onKey = (e: KeyboardEvent) => {
      if (!selected) return
      const [r, c] = selected
      if (e.key >= '1' && e.key <= String(size)) {
        e.preventDefault()
        place(Number(e.key))
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault()
        place(0)
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const delta: Record<string, [number, number]> = {
          ArrowUp: [-1, 0],
          ArrowDown: [1, 0],
          ArrowLeft: [0, -1],
          ArrowRight: [0, 1],
        }
        const [dr, dc] = delta[e.key] ?? [0, 0]
        setSelected([Math.min(Math.max(r + dr, 0), size - 1), Math.min(Math.max(c + dc, 0), size - 1)])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, size, place, disabled])

  /** Cells that break a rule, so a mistake is visible straight away. */
  const conflicts = useMemo(() => {
    const bad = new Set<string>()
    const flag = (cells: [number, number][]) => {
      const seen = new Map<number, [number, number][]>()
      for (const [r, c] of cells) {
        const v = grid[r][c]
        if (!v) continue
        seen.set(v, [...(seen.get(v) ?? []), [r, c]])
      }
      for (const group of seen.values()) {
        if (group.length > 1) for (const [r, c] of group) bad.add(`${r},${c}`)
      }
    }

    for (let r = 0; r < size; r++) flag(Array.from({ length: size }, (_, c) => [r, c] as [number, number]))
    for (let c = 0; c < size; c++) flag(Array.from({ length: size }, (_, r) => [r, c] as [number, number]))
    for (let br = 0; br < size / boxH; br++) {
      for (let bc = 0; bc < size / boxW; bc++) {
        const cells: [number, number][] = []
        for (let r = br * boxH; r < br * boxH + boxH; r++) {
          for (let c = bc * boxW; c < bc * boxW + boxW; c++) cells.push([r, c])
        }
        flag(cells)
      }
    }
    return bad
  }, [grid, size, boxH, boxW])

  const remaining = useMemo(() => {
    const counts = new Map<number, number>()
    for (const row of grid) for (const v of row) if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
    return counts
  }, [grid])

  const selectedValue = selected ? grid[selected[0]][selected[1]] : 0

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">
        Fill the grid so every row, column and {boxH}×{boxW} box contains 1 to {size} once.
      </p>

      <div className="mt-6 flex flex-col items-center gap-5">
        {/* ------------------------------------------------------------ grid */}
        <div
          role="grid"
          aria-label="Sudoku grid"
          className="inline-grid overflow-hidden rounded-xl border-2 border-border-strong bg-surface-sunken"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((value, c) => {
              const key = `${r},${c}`
              const fixed = isGiven(r, c)
              const isSelected = selected?.[0] === r && selected?.[1] === c
              const inScope =
                selected !== null &&
                (selected[0] === r ||
                  selected[1] === c ||
                  (Math.floor(selected[0] / boxH) === Math.floor(r / boxH) &&
                    Math.floor(selected[1] / boxW) === Math.floor(c / boxW)))
              const sameValue = selectedValue > 0 && value === selectedValue && !isSelected
              const bad = conflicts.has(key)
              const cellNotes = notes[key] ?? []

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  aria-label={`Row ${r + 1}, column ${c + 1}${value ? `, ${value}` : ', empty'}`}
                  onClick={() => setSelected([r, c])}
                  className={cn(
                    'relative grid place-items-center border border-border/70 transition-colors',
                    size === 9 ? 'size-9 text-lg sm:size-11 sm:text-xl' : 'size-12 text-xl sm:size-14 sm:text-2xl',
                    'font-bold tabular',
                    // Box boundaries, drawn as heavier edges.
                    r % boxH === 0 && r !== 0 && 'border-t-2 border-t-border-strong',
                    c % boxW === 0 && c !== 0 && 'border-l-2 border-l-border-strong',
                    fixed ? 'text-fg' : value ? 'text-accent' : 'text-fg-subtle',
                    inScope && !isSelected && 'bg-surface-hover',
                    sameValue && 'bg-accent-soft',
                    isSelected && 'bg-accent-soft ring-2 ring-accent ring-inset',
                    bad && 'bg-danger-soft text-danger',
                    !fixed && !disabled && 'hover:bg-surface-hover',
                  )}
                >
                  {value > 0 ? (
                    value
                  ) : cellNotes.length > 0 ? (
                    <span
                      className="grid h-full w-full p-0.5 text-[8px] leading-none font-semibold text-fg-subtle sm:text-[9px]"
                      style={{ gridTemplateColumns: `repeat(${Math.ceil(Math.sqrt(size))}, 1fr)` }}
                    >
                      {Array.from({ length: size }, (_, i) => i + 1).map((n) => (
                        <span key={n} className="grid place-items-center">
                          {cellNotes.includes(n) ? n : ''}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            }),
          )}
        </div>

        {/* -------------------------------------------------------- controls */}
        <div className="flex w-full max-w-sm flex-col gap-3">
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.min(size, 5)}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: size }, (_, i) => i + 1).map((n) => {
              const done = (remaining.get(n) ?? 0) >= size
              return (
                <button
                  key={n}
                  type="button"
                  disabled={disabled || !selected}
                  onClick={() => place(n)}
                  className={cn(
                    'tabular h-12 rounded-xl border text-xl font-bold transition-all',
                    done
                      ? 'border-border bg-surface-sunken text-fg-subtle opacity-50'
                      : 'border-border bg-surface text-fg hover:border-accent hover:bg-accent-soft hover:text-accent active:scale-95',
                    'disabled:pointer-events-none disabled:opacity-40',
                  )}
                >
                  {n}
                </button>
              )
            })}
          </div>

          <div className="flex gap-2">
            <ControlButton
              active={noteMode}
              disabled={disabled}
              onClick={() => setNoteMode((m) => !m)}
              icon={<Pencil className="size-4" />}
              label={noteMode ? 'Notes on' : 'Notes'}
            />
            <ControlButton
              disabled={disabled || !selected}
              onClick={() => place(0)}
              icon={<Eraser className="size-4" />}
              label="Erase"
            />
            <ControlButton
              disabled={disabled || history.length === 0}
              onClick={undo}
              icon={<Undo2 className="size-4" />}
              label="Undo"
            />
          </div>

          <p className="text-center text-xs text-fg-subtle">
            {noteMode
              ? 'Notes mode: tapping a number pencils it in rather than committing it.'
              : 'Tap a cell, then a number. Arrow keys and the number row work too.'}
          </p>
        </div>
      </div>
    </div>
  )
}

function ControlButton({
  active,
  disabled,
  onClick,
  icon,
  label,
}: {
  active?: boolean
  disabled?: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-all',
        active
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
        'disabled:pointer-events-none disabled:opacity-40',
      )}
    >
      {icon}
      {label}
    </button>
  )
}
