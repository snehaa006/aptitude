import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { McqQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function McqRenderer({ challenge, answer, setAnswer, disabled }: RendererProps) {
  const q = challenge.question_data as McqQuestion
  const selected = answer && 'value' in answer ? String(answer.value) : null

  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-4 text-lg font-semibold text-fg">{q.prompt}</legend>
      {q.options.map((opt, i) => {
        const isSelected = selected === opt.id
        return (
          <label
            key={opt.id}
            className={cn(
              'flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-all duration-200',
              isSelected
                ? 'border-accent bg-accent-soft shadow-[var(--shadow-glow)]'
                : 'border-border bg-surface-sunken hover:border-border-strong hover:bg-surface-hover',
              disabled && 'cursor-not-allowed opacity-70',
            )}
          >
            <input
              type="radio"
              name={`mcq-${challenge.id}`}
              value={opt.id}
              checked={isSelected}
              onChange={() => setAnswer({ value: opt.id })}
              className="sr-only"
            />
            <span
              className={cn(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition-all',
                isSelected
                  ? 'border-accent bg-accent text-accent-fg'
                  : 'border-border-strong text-fg-subtle',
              )}
            >
              {isSelected ? <Check className="size-3.5" strokeWidth={3} /> : String.fromCharCode(65 + i)}
            </span>
            <span className="text-[0.975rem] leading-relaxed font-medium text-fg">{opt.text}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
