import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/Input'
import type { SequenceQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function SequenceRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as SequenceQuestion
  const [raw, setRaw] = useState('')

  useEffect(() => {
    setRaw('')
  }, [resetKey])

  useEffect(() => {
    const trimmed = raw.trim()
    if (!trimmed) return setAnswer(null)
    if (q.input === 'numeric') {
      setAnswer(Number.isFinite(Number(trimmed)) ? { value: Number(trimmed) } : null)
    } else {
      setAnswer({ value: trimmed })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw])

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-border bg-surface-sunken p-5 sm:gap-3">
        {q.sequence.map((term, i) =>
          term === null ? (
            <span
              key={i}
              className="grid size-14 place-items-center rounded-xl border-2 border-dashed border-accent bg-accent-soft text-2xl font-extrabold text-accent sm:size-16"
              aria-label="The missing term"
            >
              ?
            </span>
          ) : (
            <span
              key={i}
              className="tabular grid size-14 place-items-center rounded-xl border border-border bg-surface text-xl font-bold text-fg sm:size-16 sm:text-2xl"
            >
              {term}
            </span>
          ),
        )}
      </div>

      <div className="mt-6 max-w-xs">
        <Input
          label="The missing term"
          type={q.input === 'numeric' ? 'number' : 'text'}
          inputMode={q.input === 'numeric' ? 'decimal' : 'text'}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          disabled={disabled}
          placeholder="Your answer"
          className="tabular text-xl font-bold"
          autoComplete="off"
        />
      </div>
    </div>
  )
}
