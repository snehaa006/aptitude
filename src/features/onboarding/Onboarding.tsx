import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Info } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Logo } from '@/components/layout/Logo'
import { useAuth } from '@/features/auth/AuthProvider'
import { completeOnboarding, detectTimezone } from '@/lib/api'
import { cn, firstName } from '@/lib/utils'
import { LEVELS, type Difficulty } from '@/types/domain'

export function Onboarding() {
  const { profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Difficulty>(profile?.selected_level ?? 1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await completeOnboarding(selected, detectTimezone())
      await refreshProfile()
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your level.')
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-dvh bg-bg">
      <div aria-hidden className="grid-backdrop pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <Logo />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mt-10"
        >
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            Welcome, {firstName(profile?.name)}.
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-fg-muted">
            Pick the level you want to start at. There is no right answer and nothing is locked —
            you can change level any day, from your profile.
          </p>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border bg-surface-sunken p-3.5 text-sm text-fg-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              Your age and occupation do not decide this. A professor can start at Level 1 and a
              school student can start at Level 5 — pick whatever you actually want to solve.
            </p>
          </div>
        </motion.div>

        <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
          {LEVELS.map(({ level, name, blurb, examples }, i) => {
            const isSelected = selected === level
            return (
              <motion.button
                key={level}
                type="button"
                onClick={() => setSelected(level)}
                aria-pressed={isSelected}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                className="text-left"
              >
                <Card
                  padding="md"
                  className={cn(
                    'h-full transition-all duration-300',
                    isSelected
                      ? 'border-accent bg-accent-soft shadow-[var(--shadow-glow)]'
                      : 'hover:-translate-y-0.5 hover:border-border-strong',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'tabular grid size-10 place-items-center rounded-xl text-lg font-extrabold transition-colors',
                          isSelected
                            ? 'bg-accent text-accent-fg'
                            : 'bg-surface-sunken text-fg-muted',
                        )}
                      >
                        {level}
                      </span>
                      <div>
                        <h2 className="font-bold">{name}</h2>
                        <p className="text-xs font-semibold text-fg-subtle">Level {level}</p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-all',
                        isSelected
                          ? 'border-accent bg-accent text-accent-fg'
                          : 'border-border-strong',
                      )}
                    >
                      {isSelected && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </div>

                  <p className="mt-3.5 text-sm text-fg-muted">{blurb}</p>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {examples.map((ex) => (
                      <li
                        key={ex}
                        className="rounded-md border border-border bg-surface-sunken px-2 py-0.5 text-[11px] font-medium text-fg-subtle"
                      >
                        {ex}
                      </li>
                    ))}
                  </ul>
                </Card>
              </motion.button>
            )
          })}
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger">
            {error}
          </p>
        )}

        <div className="sticky bottom-4 mt-8">
          <Button
            size="xl"
            fullWidth
            loading={busy}
            onClick={confirm}
            trailing={!busy && <ArrowRight className="size-4" />}
            className="shadow-[var(--shadow-lift)]"
          >
            Continue at Level {selected}
          </Button>
        </div>
      </div>
    </div>
  )
}
