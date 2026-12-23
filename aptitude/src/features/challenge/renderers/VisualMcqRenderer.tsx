import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { VisualMcqQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function VisualMcqRenderer({ challenge, answer, setAnswer, disabled }: RendererProps) {
  const q = challenge.question_data as VisualMcqQuestion
  const selected = answer && 'value' in answer ? String(answer.value) : null

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>

      {q.mode === 'grid' && q.grid && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <span className="text-xs font-bold tracking-wide text-fg-subtle uppercase">
            The original
          </span>
          <DotGrid grid={q.grid} size="lg" />
        </div>
      )}

      <fieldset disabled={disabled} className="mt-7">
        <legend className="sr-only">Options</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {q.options.map((opt) => {
            const isSelected = selected === opt.id
            return (
              <label
                key={opt.id}
                className={cn(
                  'relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border p-4 transition-all duration-200',
                  isSelected
                    ? 'border-accent bg-accent-soft shadow-[var(--shadow-glow)]'
                    : 'border-border bg-surface-sunken hover:border-border-strong hover:bg-surface-hover',
                  disabled && 'cursor-not-allowed opacity-70',
                )}
              >
                <input
                  type="radio"
                  name={`visual-${challenge.id}`}
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => setAnswer({ value: opt.id })}
                  className="sr-only"
                />
                {isSelected && (
                  <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                )}
                {opt.grid ? <DotGrid grid={opt.grid} /> : <Shape name={opt.shape ?? 'circle'} />}
                <span className="text-xs font-bold text-fg-subtle">{opt.label ?? opt.id.toUpperCase()}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}

function DotGrid({ grid, size = 'md' }: { grid: number[][]; size?: 'md' | 'lg' }) {
  const cell = size === 'lg' ? 'size-7 sm:size-8' : 'size-5 sm:size-6'
  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${grid[0]?.length ?? 0}, minmax(0, 1fr))` }}
      aria-hidden
    >
      {grid.flatMap((row, r) =>
        row.map((on, c) => (
          <span
            key={`${r}-${c}`}
            className={cn(
              'rounded-[3px] transition-colors',
              cell,
              on ? 'bg-accent' : 'border border-border bg-surface',
            )}
          />
        )),
      )}
    </div>
  )
}

/** Regular polygons drawn from their vertices, so any side count works. */
function Shape({ name }: { name: string }) {
  const sides: Record<string, number> = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 }

  if (name === 'circle') {
    return (
      <svg viewBox="0 0 100 100" className="size-16" aria-hidden>
        <circle cx="50" cy="50" r="38" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="5" />
      </svg>
    )
  }

  const n = sides[name] ?? 4
  const r = 40
  // Start at the top, and square sits flat rather than on a corner.
  const offset = n === 4 ? Math.PI / 4 : -Math.PI / 2
  const points = Array.from({ length: n }, (_, i) => {
    const a = offset + (i * 2 * Math.PI) / n
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`
  }).join(' ')

  return (
    <svg viewBox="0 0 100 100" className="size-16" aria-hidden>
      <polygon
        points={points}
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
