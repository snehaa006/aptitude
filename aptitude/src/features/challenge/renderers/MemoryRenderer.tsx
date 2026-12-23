import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Timer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import type { MemoryQuestion } from '@/types/domain'
import type { RendererProps } from './types'

type Phase = 'ready' | 'showing' | 'recall'

export function MemoryRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as MemoryQuestion
  const [phase, setPhase] = useState<Phase>('ready')
  const [remaining, setRemaining] = useState(q.display_seconds)
  const [entries, setEntries] = useState<string[]>(() => q.sequence.map(() => ''))
  const timer = useRef<number | null>(null)
  const boxes = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    setPhase('ready')
    setRemaining(q.display_seconds)
    setEntries(q.sequence.map(() => ''))
    if (timer.current) window.clearInterval(timer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, challenge.id])

  useEffect(() => {
    const filled = entries.every((e) => e.trim() !== '')
    setAnswer(filled ? { order: entries.map((e) => e.trim()) } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries])

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current)
    },
    [],
  )

  function reveal() {
    setPhase('showing')
    setRemaining(q.display_seconds)
    timer.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (timer.current) window.clearInterval(timer.current)
          setPhase('recall')
          // Focus the first box once the sequence is hidden.
          window.setTimeout(() => boxes.current[0]?.focus(), 60)
          return 0
        }
        return r - 1
      })
    }, 1000)
  }

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>

      <div className="mt-6 rounded-xl border border-border bg-surface-sunken p-6">
        {phase === 'ready' && (
          <div className="text-center">
            <EyeOff className="mx-auto size-9 text-fg-subtle" />
            <p className="mt-4 text-sm text-fg-muted">
              The sequence will be visible for {q.display_seconds} seconds, then hidden.
            </p>
            <Button className="mt-5" onClick={reveal} disabled={disabled} icon={<Eye className="size-4" />}>
              Show the sequence
            </Button>
          </div>
        )}

        {phase === 'showing' && (
          <div>
            <div className="mb-4 flex items-center justify-center gap-2 text-sm font-bold text-streak">
              <Timer className="size-4" />
              <span className="tabular">{remaining}s</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {q.sequence.map((item, i) => (
                <span
                  key={i}
                  className="tabular grid size-14 place-items-center rounded-xl border border-accent bg-accent-soft text-2xl font-extrabold text-accent sm:size-16"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {phase === 'recall' && (
          <div>
            <p className="mb-4 text-center text-sm font-semibold text-fg-muted">
              {q.input_label ?? 'Type the sequence back, in order'}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {entries.map((value, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    boxes.current[i] = el
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={value}
                  disabled={disabled}
                  aria-label={`Position ${i + 1}`}
                  onChange={(e) => {
                    const v = e.target.value.slice(-1)
                    setEntries((prev) => prev.map((p, pi) => (pi === i ? v : p)))
                    if (v && i < entries.length - 1) boxes.current[i + 1]?.focus()
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !entries[i] && i > 0) boxes.current[i - 1]?.focus()
                  }}
                  className={cn(
                    'tabular size-14 rounded-xl border-2 bg-surface text-center text-2xl font-extrabold outline-none transition-all sm:size-16',
                    value ? 'border-accent text-accent' : 'border-dashed border-border-strong',
                    'focus:border-accent focus:ring-4 focus:ring-accent-soft',
                  )}
                />
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-fg-subtle">
              The sequence is gone — go with what you remember.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
