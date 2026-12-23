import { cn, clamp } from '@/lib/utils'

export function Progress({
  value,
  max = 100,
  className,
  tone = 'accent',
  showLabel = false,
  label,
}: {
  value: number
  max?: number
  className?: string
  tone?: 'accent' | 'streak' | 'success'
  showLabel?: boolean
  label?: string
}) {
  const pct = max <= 0 ? 0 : clamp((value / max) * 100, 0, 100)
  const fills = {
    accent: 'bg-gradient-to-r from-accent to-violet',
    streak: 'bg-gradient-to-r from-gold to-streak-hot',
    success: 'bg-success',
  }
  return (
    <div className={className}>
      {showLabel && (
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="font-medium text-fg-muted">{label}</span>
          <span className="tabular font-semibold text-fg">
            {Math.round(value)}/{max}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label ?? 'Progress'}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out-soft)]', fills[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

/** Circular progress used for accuracy and level completion readouts. */
export function ProgressRing({
  value,
  max = 100,
  size = 96,
  thickness = 8,
  tone = 'accent',
  children,
  className,
}: {
  value: number
  max?: number
  size?: number
  thickness?: number
  tone?: 'accent' | 'streak' | 'success'
  children?: React.ReactNode
  className?: string
}) {
  const pct = max <= 0 ? 0 : clamp(value / max, 0, 1)
  const r = (size - thickness) / 2
  const circumference = 2 * Math.PI * r
  const stroke = {
    accent: 'var(--accent)',
    streak: 'var(--streak)',
    success: 'var(--success)',
  }[tone]

  return (
    <div className={cn('relative grid place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-sunken)"
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 900ms var(--ease-out-soft)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
