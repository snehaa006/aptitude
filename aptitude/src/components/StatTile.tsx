import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function StatTile({
  icon,
  label,
  value,
  suffix,
  tone = 'accent',
  className,
}: {
  icon: ReactNode
  label: string
  value: string | number
  suffix?: string
  tone?: 'accent' | 'streak' | 'gold' | 'success' | 'violet'
  className?: string
}) {
  const tones = {
    accent: 'text-accent bg-accent-soft',
    streak: 'text-streak bg-[color-mix(in_srgb,var(--streak)_12%,transparent)]',
    gold: 'text-gold bg-[color-mix(in_srgb,var(--gold)_12%,transparent)]',
    success: 'text-success bg-success-soft',
    violet: 'text-violet bg-[color-mix(in_srgb,var(--violet)_12%,transparent)]',
  }
  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] border border-border bg-surface p-4 transition-colors hover:border-border-strong',
        className,
      )}
    >
      <div className={cn('grid size-9 place-items-center rounded-lg', tones[tone])}>{icon}</div>
      {/* Word values like "Intermediate" overflow a narrow tile at the size
          numbers want, so step them down rather than clipping. */}
      <p
        className={cn(
          'tabular mt-3 font-extrabold break-words text-fg',
          typeof value === 'string' && value.length > 6 ? 'text-lg' : 'text-2xl',
        )}
      >
        {value}
        {suffix && <span className="ml-0.5 text-base font-bold text-fg-subtle">{suffix}</span>}
      </p>
      <p className="mt-0.5 text-xs font-semibold text-fg-subtle">{label}</p>
    </div>
  )
}
