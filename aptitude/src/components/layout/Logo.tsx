import { cn } from '@/lib/utils'
import { BRAND } from '@/config/brand'

/** Two linked nodes firing — a synapse, rendered as marks rather than an icon font. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <defs>
        <linearGradient id="synapse-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--violet)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#synapse-mark)" />
      <circle cx="11" cy="11" r="3.1" fill="white" fillOpacity="0.96" />
      <circle cx="21.5" cy="20.5" r="2.3" fill="white" fillOpacity="0.8" />
      <path
        d="M13.4 13.4C16 16 17.6 17.1 19.6 18.6"
        stroke="white"
        strokeOpacity="0.85"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path d="M21 9.5v4M19 11.5h4" stroke="white" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {showName && (
        <span className="font-display text-lg font-extrabold tracking-tight text-fg">
          {BRAND.name}
        </span>
      )}
    </span>
  )
}
