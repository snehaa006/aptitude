import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Lightbulb,
  ListOrdered,
  Route,
  Sparkles,
  Target,
  XCircle,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn, formatNumber } from '@/lib/utils'
import type { Explanation, SubmitResult } from '@/types/domain'

/** Renders the stored answer payload as something a person can read. */
export function formatAnswer(answer: Record<string, unknown> | null | undefined, labels?: Map<string, string>) {
  if (!answer) return '—'
  if ('value' in answer) {
    const v = answer.value
    if (labels?.has(String(v))) return labels.get(String(v))!
    return String(v)
  }
  if ('order' in answer && Array.isArray(answer.order)) {
    return (answer.order as string[]).map((id) => labels?.get(id) ?? id).join(' → ')
  }
  if ('grid' in answer && Array.isArray(answer.grid)) {
    return (answer.grid as number[][]).map((row) => row.join(' ')).join('  /  ')
  }
  if ('values' in answer && Array.isArray(answer.values)) {
    return (answer.values as string[]).join(', ')
  }
  return JSON.stringify(answer)
}

export function ResultPanel({
  result,
  explanation,
  answerLabels,
  onContinue,
  continueLabel = 'Back to dashboard',
}: {
  result: SubmitResult
  explanation: Explanation
  answerLabels?: Map<string, string>
  onContinue: () => void
  continueLabel?: string
}) {
  const correct = result.is_correct

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* ------------------------------------------------------------ verdict */}
      <Card
        gradientRing={correct}
        padding="lg"
        className={cn('relative overflow-hidden', correct && 'glow-accent')}
      >
        {correct && <Celebration />}

        <div className="relative flex items-start gap-4">
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'grid size-12 shrink-0 place-items-center rounded-2xl',
              correct ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
            )}
          >
            {correct ? <CheckCircle2 className="size-7" /> : <XCircle className="size-7" />}
          </motion.span>

          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-extrabold">
              {correct ? 'Correct!' : 'Not quite'}
            </h2>
            <p className="mt-1.5 text-fg-muted">
              {correct
                ? 'Great job! Your brain got its daily workout.'
                : 'That is still a completed day — and the explanation below is the real prize.'}
            </p>

            {!correct && (
              <div className="mt-4 rounded-xl border border-border bg-surface-sunken p-3.5">
                <p className="text-xs font-bold tracking-wide text-fg-subtle uppercase">
                  The correct answer
                </p>
                <p className="mt-1 font-bold text-fg">
                  {formatAnswer(result.correct_answer, answerLabels)}
                </p>
              </div>
            )}

            {result.was_practice && (
              <Badge tone="neutral" className="mt-4">
                Practice attempt — streak and points unchanged
              </Badge>
            )}
          </div>
        </div>

        {!result.was_practice && (
          <div className="relative mt-6 grid grid-cols-3 gap-3">
            <Stat
              icon={<Zap className="size-4" />}
              value={`+${formatNumber(result.points_earned)}`}
              label="Points earned"
              tone="gold"
            />
            <Stat
              icon={<Flame className="size-4" />}
              value={result.streak.current}
              label={result.streak.freeze_used ? 'Streak (freeze used)' : 'Day streak'}
              tone="streak"
            />
            <Stat
              icon={<Target className="size-4" />}
              value={formatNumber(result.total_points)}
              label="Total points"
              tone="accent"
            />
          </div>
        )}
      </Card>

      {/* ------------------------------------------------------- achievements */}
      {result.new_achievements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card
            padding="lg"
            className="border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_8%,transparent)]"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-gold" />
              <h3 className="font-display font-bold text-gold">
                {result.new_achievements.length === 1
                  ? 'Achievement unlocked'
                  : `${result.new_achievements.length} achievements unlocked`}
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {result.new_achievements.map((a) => (
                <li
                  key={a.slug}
                  className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3.5"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold to-streak-hot text-white">
                    <Sparkles className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-fg">{a.name}</span>
                    <span className="block text-sm text-fg-muted">{a.description}</span>
                  </span>
                  {a.points_reward > 0 && (
                    <Badge tone="gold" size="sm">
                      +{a.points_reward}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}

      {/* --------------------------------------------------------- explanation */}
      <ExplanationCard explanation={explanation} />

      <Button size="xl" fullWidth onClick={onContinue} trailing={<ArrowRight className="size-4" />}>
        {continueLabel}
      </Button>
    </motion.div>
  )
}

export function ExplanationCard({ explanation }: { explanation: Explanation }) {
  const e = explanation ?? {}
  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <h3 className="font-display text-lg font-bold">How to think about it</h3>
        {e.summary && <p className="mt-2.5 text-[0.975rem] leading-relaxed text-fg">{e.summary}</p>}
      </div>

      {e.approach && (
        <Section icon={<Route className="size-4" />} title="The approach">
          {e.approach}
        </Section>
      )}

      {e.steps && e.steps.length > 0 && (
        <div>
          <SectionTitle icon={<ListOrdered className="size-4" />}>Step by step</SectionTitle>
          <ol className="mt-3 space-y-2">
            {e.steps.map((step, i) => (
              <li key={i} className="flex gap-3 rounded-lg bg-surface-sunken p-3">
                <span className="tabular grid size-6 shrink-0 place-items-center rounded-md bg-accent-soft text-xs font-bold text-accent">
                  {i + 1}
                </span>
                <span className="text-sm leading-relaxed text-fg">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {e.common_mistake && (
        <Section icon={<AlertTriangle className="size-4" />} title="The common mistake" tone="danger">
          {e.common_mistake}
        </Section>
      )}

      {e.tip && (
        <Section icon={<Lightbulb className="size-4" />} title="A tip for next time" tone="accent">
          {e.tip}
        </Section>
      )}

      {e.takeaway && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-accent-soft p-4">
          <p className="text-xs font-bold tracking-wide text-accent uppercase">Takeaway</p>
          <p className="mt-1.5 font-semibold text-fg">{e.takeaway}</p>
        </div>
      )}
    </Card>
  )
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h4 className="flex items-center gap-2 text-sm font-bold tracking-wide text-fg-subtle uppercase">
      {icon}
      {children}
    </h4>
  )
}

function Section({
  icon,
  title,
  children,
  tone,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  tone?: 'danger' | 'accent'
}) {
  return (
    <div>
      <SectionTitle icon={icon}>{title}</SectionTitle>
      <p
        className={cn(
          'mt-2.5 text-[0.975rem] leading-relaxed',
          tone === 'danger' ? 'text-fg' : 'text-fg',
        )}
      >
        {children}
      </p>
    </div>
  )
}

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: React.ReactNode
  value: string | number
  label: string
  tone: 'gold' | 'streak' | 'accent'
}) {
  const tones = {
    gold: 'text-gold',
    streak: 'text-streak',
    accent: 'text-accent',
  }
  return (
    <div className="rounded-xl border border-border bg-surface-sunken p-3 text-center">
      <span className={cn('inline-flex items-center justify-center', tones[tone])}>{icon}</span>
      <p className="tabular mt-1 text-xl font-extrabold text-fg">{value}</p>
      <p className="text-[11px] leading-tight font-semibold text-fg-subtle">{label}</p>
    </div>
  )
}

/** A short, restrained burst. Disabled automatically by prefers-reduced-motion. */
function Celebration() {
  const bits = Array.from({ length: 14 }, (_, i) => i)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((i) => {
        const left = 8 + (i * 84) / bits.length
        const delay = (i % 5) * 0.06
        const colors = ['var(--accent)', 'var(--violet)', 'var(--gold)', 'var(--streak)', 'var(--success)']
        return (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 40, scale: 0.4 }}
            animate={{ opacity: [0, 1, 1, 0], y: -90, scale: 1, rotate: i % 2 ? 180 : -180 }}
            transition={{ duration: 1.5, delay, ease: 'easeOut' }}
            className="absolute bottom-4 size-2 rounded-[2px]"
            style={{ left: `${left}%`, background: colors[i % colors.length] }}
          />
        )
      })}
    </div>
  )
}
