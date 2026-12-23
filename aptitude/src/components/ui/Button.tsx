import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'streak'
type Size = 'sm' | 'md' | 'lg' | 'xl' | 'icon'

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-fg hover:bg-accent-hover shadow-[0_6px_20px_-8px_var(--accent)] hover:shadow-[0_10px_28px_-8px_var(--accent)] active:scale-[0.985]',
  secondary:
    'bg-surface text-fg border border-border hover:bg-surface-hover hover:border-border-strong active:scale-[0.985]',
  ghost: 'text-fg-muted hover:text-fg hover:bg-surface-hover',
  outline:
    'border border-border-strong text-fg hover:bg-surface-hover hover:border-accent active:scale-[0.985]',
  danger: 'bg-danger text-white hover:brightness-110 active:scale-[0.985]',
  streak:
    'bg-streak text-white hover:bg-streak-hot shadow-[0_6px_20px_-8px_var(--streak)] active:scale-[0.985]',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2',
  xl: 'h-14 px-8 text-base rounded-2xl gap-2.5',
  icon: 'h-10 w-10 rounded-xl',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  /** Rendered before the label; hidden while loading. */
  icon?: ReactNode
  /** Rendered after the label. */
  trailing?: ReactNode
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    trailing,
    fullWidth,
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold whitespace-nowrap',
        'transition-all duration-200 ease-[var(--ease-out-soft)]',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-4 animate-spin" />
      ) : (
        icon
      )}
      {children}
      {!loading && trailing}
    </button>
  )
})
