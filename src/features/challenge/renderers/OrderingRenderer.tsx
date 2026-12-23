import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, GripVertical, Lightbulb } from 'lucide-react'
import { cn, hashSeed, mulberry32, shuffle } from '@/lib/utils'
import type { OrderingQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function OrderingRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as OrderingQuestion

  // Shuffled deterministically from the challenge id, so the starting order is
  // stable across reloads but is not the answer.
  const initial = () => shuffle(q.items, mulberry32(hashSeed(challenge.id))).map((i) => i.id)
  const [order, setOrder] = useState<string[]>(initial)
  const dragFrom = useRef<number | null>(null)

  useEffect(() => {
    setOrder(initial())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, challenge.id])

  useEffect(() => {
    setAnswer({ order })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order])

  function move(from: number, to: number) {
    if (disabled || to < 0 || to >= order.length || from === to) return
    setOrder((prev) => {
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
  }

  const byId = new Map(q.items.map((i) => [i.id, i]))

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>

      {q.clues && q.clues.length > 0 && (
        <ul className="mt-5 space-y-2 rounded-xl border border-border bg-surface-sunken p-4">
          {q.clues.map((clue) => (
            <li key={clue} className="flex gap-2.5 text-sm text-fg-muted">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" />
              {clue}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        {q.top_label && (
          <p className="mb-2 text-xs font-bold tracking-wide text-fg-subtle uppercase">
            {q.top_label}
          </p>
        )}

        <ol className="space-y-2">
          {order.map((id, index) => (
            <li
              key={id}
              draggable={!disabled}
              onDragStart={() => (dragFrom.current = index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (dragFrom.current !== null) move(dragFrom.current, index)
                dragFrom.current = null
              }}
              onDragEnd={() => (dragFrom.current = null)}
              className={cn(
                'flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-all',
                !disabled && 'cursor-grab hover:border-border-strong active:cursor-grabbing',
                disabled && 'opacity-70',
              )}
            >
              <GripVertical className="size-4 shrink-0 text-fg-subtle" aria-hidden />
              <span className="tabular grid size-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-sm font-bold text-accent">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold text-fg">
                {byId.get(id)?.text ?? id}
              </span>

              {/* Keyboard and touch route — HTML5 dragging is unreliable on phones. */}
              <span className="flex shrink-0 flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => move(index, index - 1)}
                  disabled={disabled || index === 0}
                  aria-label={`Move ${byId.get(id)?.text ?? id} up`}
                  className="grid size-6 place-items-center rounded text-fg-subtle transition-colors hover:bg-surface-hover hover:text-fg disabled:opacity-30"
                >
                  <ChevronUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, index + 1)}
                  disabled={disabled || index === order.length - 1}
                  aria-label={`Move ${byId.get(id)?.text ?? id} down`}
                  className="grid size-6 place-items-center rounded text-fg-subtle transition-colors hover:bg-surface-hover hover:text-fg disabled:opacity-30"
                >
                  <ChevronDown className="size-3.5" />
                </button>
              </span>
            </li>
          ))}
        </ol>

        {q.bottom_label && (
          <p className="mt-2 text-xs font-bold tracking-wide text-fg-subtle uppercase">
            {q.bottom_label}
          </p>
        )}
      </div>
    </div>
  )
}
