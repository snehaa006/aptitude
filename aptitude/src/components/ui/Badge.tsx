import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'neutral' | 'accent' | 'success' | 'danger' | 'streak' | 'gold' | 'violet'

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-sunken text-fg-muted border-border',
  accent: 'bg-accent-soft text-accent border-[color-mix(in_srgb,var(--accent)_35%,transparent)]',
  success:
    'bg-success-soft text-success border-[color-mix(in_srgb,var(--success)_35%,transparent)]',
  danger: 'bg-danger-soft text-danger border-[color-mix(in_srgb,var(--danger)_35%,transparent)]',
  streak:
    'bg-[color-mix(in_srgb,var(--streak)_14%,transparent)] text-streak border-[color-mix(in_srgb,var(--streak)_35%,transparent)]',
  gold: 'bg-[color-mix(in_srgb,var(--gold)_14%,transparent)] text-gold border-[color-mix(in_srgb,var(--gold)_35%,transparent)]',
  violet:
    'bg-[color-mix(in_srgb,var(--violet)_14%,transparent)] text-violet border-[color-mix(in_srgb,var(--violet)_35%,transparent)]',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone
  icon?: ReactNode
  size?: 'sm' | 'md'
}

export function Badge({
  tone = 'neutral',
  icon,
  size = 'md',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        tones[tone],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  )
}
