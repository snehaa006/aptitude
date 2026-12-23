import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { CalendarDays, Flame, History, Home, LogOut, Target, TrendingUp, User, Zap } from 'lucide-react'
import { Logo } from './Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/features/auth/AuthProvider'
import { cn, formatNumber, initials } from '@/lib/utils'
import { levelName } from '@/types/domain'

const NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/challenge', label: 'Daily Challenge', shortLabel: 'Today', icon: Target },
  { to: '/app/progress', label: 'My Progress', shortLabel: 'Progress', icon: TrendingUp },
  { to: '/app/history', label: 'History', shortLabel: 'History', icon: History },
  { to: '/app/profile', label: 'Profile', icon: User },
] as const

/**
 * Chrome shared by every signed-in screen: a top bar on desktop and a bottom
 * tab bar on phones, which is where a daily habit actually gets used.
 */
export function AppShell({
  children,
  streak,
  points,
}: {
  children: ReactNode
  streak?: number
  points?: number
}) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <NavLink to="/app" aria-label="Synapse home" className="shrink-0">
            <Logo />
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map(({ to, label, icon: Icon, ...rest }) => (
              <NavLink
                key={to}
                to={to}
                end={'end' in rest ? rest.end : undefined}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200',
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
                  )
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {typeof streak === 'number' && (
              <span
                title={`${streak}-day streak`}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[color-mix(in_srgb,var(--streak)_35%,transparent)] bg-[color-mix(in_srgb,var(--streak)_12%,transparent)] px-2.5 py-1.5"
              >
                <Flame className={cn('size-4 text-streak', streak > 0 && 'animate-[var(--animate-flame)]')} />
                <span className="tabular text-sm font-bold text-streak">{streak}</span>
              </span>
            )}
            {typeof points === 'number' && (
              <span
                title={`${formatNumber(points)} brain points`}
                className="hidden items-center gap-1.5 rounded-[var(--radius-pill)] border border-border bg-surface px-2.5 py-1.5 sm:inline-flex"
              >
                <Zap className="size-4 text-gold" />
                <span className="tabular text-sm font-bold text-fg">{formatNumber(points)}</span>
              </span>
            )}

            <ThemeToggle className="hidden sm:grid" />

            <div className="group relative">
              <button
                className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-accent to-violet text-sm font-bold text-white"
                aria-label="Account menu"
              >
                {initials(profile?.name)}
              </button>
              <div className="invisible absolute right-0 z-50 mt-2 w-56 origin-top-right scale-95 rounded-xl border border-border bg-bg-elevated p-1.5 opacity-0 shadow-[var(--shadow-lift)] transition-all duration-150 group-focus-within:visible group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:visible group-hover:scale-100 group-hover:opacity-100">
                <div className="border-b border-border px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-fg">{profile?.name || 'Your account'}</p>
                  <p className="truncate text-xs text-fg-subtle">{profile?.email}</p>
                  {profile && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <CalendarDays className="size-3" />
                      Level {profile.selected_level} · {levelName(profile.selected_level)}
                    </p>
                  )}
                </div>
                <NavLink
                  to="/app/profile"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
                >
                  <User className="size-4" /> Profile & level
                </NavLink>
                <button
                  onClick={async () => {
                    await signOut()
                    navigate('/')
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <LogOut className="size-4" /> Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:pb-12">{children}</main>

      {/* Mobile tab bar — the primary navigation on a phone. */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1.5">
          {NAV.map(({ to, label, icon: Icon, ...rest }) => (
            <NavLink
              key={to}
              to={to}
              end={'end' in rest ? rest.end : undefined}
              className={({ isActive }) =>
                cn(
                  'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5 transition-colors',
                  isActive ? 'text-accent' : 'text-fg-subtle hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('size-5 shrink-0 transition-transform', isActive && 'scale-110')} />
                  <span className="w-full truncate text-center text-[10.5px] font-semibold">
                    {'shortLabel' in rest ? rest.shortLabel : label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
