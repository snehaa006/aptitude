import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/Input'
import type { NumericQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function NumericRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as NumericQuestion
  const [raw, setRaw] = useState('')

  useEffect(() => {
    setRaw('')
  }, [resetKey])

  useEffect(() => {
    const trimmed = raw.trim()
    if (trimmed === '' || !Number.isFinite(Number(trimmed))) {
      setAnswer(null)
    } else {
      setAnswer({ value: Number(trimmed) })
    }
    // setAnswer is stable for the lifetime of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw])

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>

      {q.mode === 'count_squares' && typeof q.grid_size === 'number' && (
        <SquareGrid n={q.grid_size} />
      )}

      <div className="mt-6 max-w-xs">
        <Input
          inputMode="decimal"
          type="number"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          disabled={disabled}
          placeholder={q.placeholder ?? 'Your answer'}
          aria-label={q.placeholder ?? 'Your answer'}
          className="tabular text-xl font-bold"
          trailing={
            q.unit ? (
              <span className="pr-2.5 text-sm font-semibold text-fg-subtle">{q.unit}</span>
            ) : undefined
          }
        />
      </div>
    </div>
  )
}

/** Drawn rather than described, so the counting puzzle is actually visual. */
function SquareGrid({ n }: { n: number }) {
  const cells = Array.from({ length: n * n }, (_, i) => i)
  return (
    <div className="mt-6 flex justify-center">
      <div
        className="grid gap-0 overflow-hidden rounded-lg border-2 border-accent"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {cells.map((i) => (
          <span
            key={i}
            className="size-16 border border-accent/45 bg-accent-soft sm:size-20"
            aria-hidden
          />
        ))}
      </div>
    </div>
  )
}
