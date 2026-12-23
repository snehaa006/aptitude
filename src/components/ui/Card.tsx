import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds an animated gradient hairline border. */
  gradientRing?: boolean
  /** Lifts the card slightly on hover — use for clickable cards only. */
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export function Card({
  className,
  gradientRing,
  interactive,
  padding = 'md',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'relative rounded-[var(--radius-card)] border border-border bg-surface',
        'shadow-[var(--shadow-soft)]',
        paddings[padding],
        gradientRing && 'ring-gradient',
        interactive &&
          'transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-lift)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface-sunken text-accent">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-fg">{title}</h3>
          {description && (
            <p className="mt-0.5 text-sm text-fg-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
