import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CalendarDay } from '@/types/domain'

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/**
 * A completion grid. Days arrive from the server already resolved in the
 * user's own timezone, so there is no local date arithmetic here.
 *
 * Short spans stack week-by-week, which reads naturally at a glance. Long
 * spans lay the weeks out as columns instead — a month-tall column of squares
 * is unreadable, and this is the shape people already know from contribution
 * graphs.
 */
export function StreakCalendar({
  days,
  weeks = 5,
  orientation = 'vertical',
  className,
}: {
  days: CalendarDay[]
  weeks?: number
  orientation?: 'vertical' | 'horizontal'
  className?: string
}) {
  const recent = days.slice(-(weeks * 7))

  // Pad the start so the first cell lands on a Monday.
  const first = recent[0] ? new Date(`${recent[0].date}T00:00:00`) : new Date()
  const leading = (first.getDay() + 6) % 7
  const cells: (CalendarDay | null)[] = [...Array<null>(leading).fill(null), ...recent]

  if (orientation === 'horizontal') {
    // Pad the tail too, so the final column is a complete week.
    while (cells.length % 7 !== 0) cells.push(null)

    return (
      <div className={cn('flex gap-1.5', className)}>
        <div className="grid shrink-0 grid-rows-7 gap-1 pt-px">
          {DOW.map((d, i) => (
            <span
              key={i}
              className="flex h-3.5 items-center text-[9px] leading-none font-bold text-fg-subtle"
            >
              {i % 2 === 0 ? d : ''}
            </span>
          ))}
        </div>
        <div className="scrollbar-slim min-w-0 flex-1 overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1">
            {cells.map((day, i) =>
              day === null ? (
                <span key={`pad-${i}`} aria-hidden className="size-3.5" />
              ) : (
                <Cell key={day.date} day={day} compact />
              ),
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {DOW.map((d, i) => (
          <span key={i} className="text-center text-[10px] font-bold text-fg-subtle">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) =>
          day === null ? (
            <span key={`pad-${i}`} aria-hidden className="aspect-square" />
          ) : (
            <Cell key={day.date} day={day} />
          ),
        )}
      </div>
    </div>
  )
}

function Cell({ day, compact = false }: { day: CalendarDay; compact?: boolean }) {
  const label = day.completed
    ? day.is_correct
      ? `${day.date} — solved`
      : `${day.date} — completed`
    : `${day.date} — missed`

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        'grid place-items-center border font-bold transition-all',
        compact ? 'size-3.5 rounded-[3px] text-[8px]' : 'aspect-square rounded-md text-[10px]',
        day.completed
          ? day.is_correct
            ? 'border-transparent bg-gradient-to-br from-gold to-streak-hot text-white'
            : 'border-[color-mix(in_srgb,var(--streak)_40%,transparent)] bg-[color-mix(in_srgb,var(--streak)_18%,transparent)] text-streak'
          : 'border-border bg-surface-sunken text-fg-subtle',
        day.is_today &&
          (compact
            ? 'ring-2 ring-accent'
            : 'ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]'),
      )}
    >
      {compact ? null : day.completed ? (
        <Check className="size-3" strokeWidth={3.5} />
      ) : (
        new Date(`${day.date}T00:00:00`).getDate()
      )}
    </span>
  )
}
