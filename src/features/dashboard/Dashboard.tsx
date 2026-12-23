import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { StreakCalendar } from '@/components/StreakCalendar'
import { StatTile } from '@/components/StatTile'
import { CategoryIcon } from '@/components/CategoryIcon'
import { AchievementBadge } from '@/components/AchievementBadge'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  getAchievements,
  getChallengeHistory,
  getDailyChallenge,
  getProgressSummary,
  getStreakCalendar,
} from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import { firstName, formatDuration, formatNumber, greeting } from '@/lib/utils'
import { levelName } from '@/types/domain'

function streakMessage(streak: number, completedToday: boolean) {
  if (streak >= 30) return "You're on fire. Thirty days is a different person."
  if (streak >= 7) return "You're on fire! A full week and counting."
  if (streak >= 3) return 'Your consistency is building your intelligence.'
  if (streak >= 1 && completedToday) return 'Another day, another achievement.'
  if (streak >= 1) return "Don't break the chain."
  return 'Solve today to start your streak.'
}

export function Dashboard() {
  const { profile } = useAuth()

  const daily = useAsync(() => getDailyChallenge(), [])
  const progress = useAsync(() => getProgressSummary(), [])
  const calendar = useAsync(() => getStreakCalendar(35), [])
  const history = useAsync(() => getChallengeHistory(6, 0), [])
  const badges = useAsync(() => getAchievements(), [])

  const p = progress.data
  const d = daily.data
  const unlockedIds = new Set((badges.data?.mine ?? []).map((m) => m.achievement_id))
  const earned = (badges.data?.all ?? []).filter((a) => unlockedIds.has(a.id))

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------- welcome area */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {greeting()}, {firstName(profile?.name)}!
        </h1>
        <p className="mt-1.5 text-fg-muted">
          {d?.completed
            ? 'Today is done. Your brain got its workout.'
            : 'Ready to give your brain its daily workout?'}
        </p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* ------------------------------------------------ today's challenge */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="lg:order-1"
        >
          {daily.loading ? (
            <Card padding="lg" className="space-y-4">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-12 w-full" />
            </Card>
          ) : daily.error ? (
            <Card padding="lg">
              <p className="text-sm font-medium text-danger">{daily.error}</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => daily.reload()}>
                Try again
              </Button>
            </Card>
          ) : !d?.available ? (
            <Card padding="lg" className="text-center">
              <Clock className="mx-auto size-10 text-fg-subtle" />
              <h2 className="mt-4 text-xl font-bold">No challenge scheduled for today</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-fg-muted">
                Nothing has been published for Level {d?.level ?? profile?.selected_level} on{' '}
                {d?.date}. Your streak is safe — try a past challenge while you wait.
              </p>
              <Link to="/app/history" className="mt-5 inline-block">
                <Button variant="secondary">Browse past challenges</Button>
              </Link>
            </Card>
          ) : d.completed ? (
            <Card gradientRing padding="lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-success" />
                <span className="font-display font-bold text-success">Completed today</span>
              </div>
              <h2 className="mt-4 text-2xl font-extrabold">Great job!</h2>
              <p className="mt-2 text-fg-muted">
                Your brain got its daily workout. The next challenge unlocks tomorrow.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-border bg-surface-sunken p-3 text-center">
                  <p className="tabular text-xl font-extrabold">
                    +{formatNumber(d.completed_attempt?.points_earned ?? 0)}
                  </p>
                  <p className="text-[11px] font-semibold text-fg-subtle">Points earned</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-sunken p-3 text-center">
                  <p className="text-xl font-extrabold">
                    {d.completed_attempt?.is_correct ? 'Correct' : 'Attempted'}
                  </p>
                  <p className="text-[11px] font-semibold text-fg-subtle">Result</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-sunken p-3 text-center">
                  <p className="tabular text-xl font-extrabold">
                    {d.completed_attempt?.hints_used ?? 0}
                  </p>
                  <p className="text-[11px] font-semibold text-fg-subtle">Hints used</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/app/challenge">
                  <Button variant="secondary" icon={<Layers className="size-4" />}>
                    Review today's solution
                  </Button>
                </Link>
                <Link to="/app/history">
                  <Button variant="ghost">Practise an older one</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Card gradientRing padding="lg" className="glow-accent">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone="violet" icon={<CategoryIcon name={d.challenge!.category.icon} className="size-3" />}>
                  {d.challenge!.category.name}
                </Badge>
                <Badge tone="accent">
                  Level {d.challenge!.difficulty} · {levelName(d.challenge!.difficulty)}
                </Badge>
              </div>

              <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{d.challenge!.title}</h2>
              <p className="mt-2.5 text-fg-muted">{d.challenge!.description}</p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-fg-subtle">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4" />
                  about {formatDuration(d.challenge!.estimated_seconds)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-gold">
                  <Zap className="size-4" />
                  {d.challenge!.points} points
                </span>
                {d.challenge!.hint_count > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="size-4" />
                    {d.challenge!.hint_count} hints available
                  </span>
                )}
              </div>

              <Link to="/app/challenge" className="mt-6 block">
                <Button size="xl" fullWidth trailing={<ArrowRight className="size-4" />}>
                  Start today's challenge
                </Button>
              </Link>
            </Card>
          )}
        </motion.div>

        {/* ------------------------------------------------------- streak card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="lg:order-2"
        >
          <Card padding="lg" className="h-full">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-baseline gap-2">
                  <Flame
                    className={`size-7 text-streak ${(p?.current_streak ?? 0) > 0 ? 'animate-[var(--animate-flame)]' : 'opacity-40'}`}
                  />
                  {progress.loading ? (
                    <Skeleton className="h-10 w-14" />
                  ) : (
                    <span className="tabular font-display text-4xl font-extrabold text-gradient-streak">
                      {p?.current_streak ?? 0}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-fg-muted">
                  day{(p?.current_streak ?? 0) === 1 ? '' : 's'} in a row
                </p>
              </div>
              <div className="text-right">
                <p className="tabular text-lg font-extrabold">{p?.longest_streak ?? 0}</p>
                <p className="text-[11px] font-semibold text-fg-subtle">Longest</p>
                {(p?.streak_freezes ?? 0) > 0 && (
                  <Badge tone="accent" size="sm" className="mt-2">
                    {p?.streak_freezes} freeze{p?.streak_freezes === 1 ? '' : 's'}
                  </Badge>
                )}
              </div>
            </div>

            <p className="mt-4 text-sm font-medium text-streak">
              {streakMessage(p?.current_streak ?? 0, p?.completed_today ?? false)}
            </p>

            <div className="mt-5">
              {calendar.loading ? (
                <Skeleton className="h-36 w-full" />
              ) : (
                <StreakCalendar days={calendar.data ?? []} weeks={5} />
              )}
            </div>

            <StreakMilestones current={p?.current_streak ?? 0} />
          </Card>
        </motion.div>
      </div>

      {/* ------------------------------------------------------- progress tiles */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.15 }}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile
            icon={<CalendarCheck className="size-4" />}
            label="Challenges completed"
            value={p?.total_completed ?? 0}
            tone="accent"
          />
          <StatTile
            icon={<Zap className="size-4" />}
            label="Brain points"
            value={formatNumber(p?.total_points ?? 0)}
            tone="gold"
          />
          <StatTile
            icon={<Target className="size-4" />}
            label="Accuracy"
            value={p?.accuracy ?? 0}
            suffix="%"
            tone="success"
          />
          <StatTile
            icon={<TrendingUp className="size-4" />}
            label={`Level ${p?.level ?? profile?.selected_level ?? 1}`}
            value={levelName(p?.level ?? profile?.selected_level ?? 1)}
            tone="violet"
          />
          <StatTile
            icon={<Flame className="size-4" />}
            label="Current streak"
            value={p?.current_streak ?? 0}
            tone="streak"
            className="col-span-2 sm:col-span-1"
          />
        </div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------ recent achievements */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2 }}
        >
          <Card padding="lg" className="h-full">
            <CardHeader
              title="Recent achievements"
              description={earned.length ? `${earned.length} unlocked so far` : undefined}
              icon={<Trophy className="size-5" />}
              action={
                <Link to="/app/progress">
                  <Button variant="ghost" size="sm">
                    See all
                  </Button>
                </Link>
              }
            />
            {badges.loading ? (
              <div className="mt-5 grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : earned.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-border-strong p-6 text-center">
                <Award className="mx-auto size-7 text-fg-subtle" />
                <p className="mt-3 text-sm font-semibold">No badges yet</p>
                <p className="mt-1 text-sm text-fg-muted">
                  Finish today's challenge to unlock your first.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {earned.slice(-4).reverse().map((a) => (
                  <AchievementBadge key={a.id} achievement={a} unlocked />
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        {/* ------------------------------------------------- previous challenges */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.25 }}
        >
          <Card padding="lg" className="h-full">
            <CardHeader
              title="Previous challenges"
              description="Revisit any of these — practice never changes your streak"
              icon={<Layers className="size-5" />}
              action={
                <Link to="/app/history">
                  <Button variant="ghost" size="sm">
                    All
                  </Button>
                </Link>
              }
            />
            {history.loading ? (
              <div className="mt-5 space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : (
              <ul className="mt-5 space-y-2.5">
                {(history.data ?? [])
                  .filter((h) => h.scheduled_date !== p?.today)
                  .slice(0, 4)
                  .map((h) => (
                    <li key={h.id}>
                      <Link
                        to={`/app/challenge/${h.id}`}
                        className="flex items-center gap-3 rounded-xl border border-border bg-surface-sunken p-3 transition-all hover:border-border-strong hover:bg-surface-hover"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-accent">
                          <CategoryIcon name={h.category_icon} className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{h.title}</span>
                          <span className="block truncate text-xs text-fg-subtle">
                            {h.category_name} · Level {h.difficulty} · {h.scheduled_date}
                          </span>
                        </span>
                        {h.attempted ? (
                          h.my_is_correct ? (
                            <CheckCircle2 className="size-4 shrink-0 text-success" />
                          ) : (
                            <span className="shrink-0 text-[11px] font-bold text-fg-subtle">
                              Attempted
                            </span>
                          )
                        ) : (
                          <Lock className="size-3.5 shrink-0 text-fg-subtle opacity-50" />
                        )}
                      </Link>
                    </li>
                  ))}
                {(history.data ?? []).filter((h) => h.scheduled_date !== p?.today).length === 0 && (
                  <li className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-fg-muted">
                    Past challenges will collect here from tomorrow.
                  </li>
                )}
              </ul>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

const MILESTONES = [3, 7, 14, 30, 60, 100]

function StreakMilestones({ current }: { current: number }) {
  const next = MILESTONES.find((m) => m > current)
  if (!next) {
    return (
      <p className="mt-5 text-center text-xs font-semibold text-gold">
        Every milestone cleared. Remarkable.
      </p>
    )
  }
  const previous = [...MILESTONES].reverse().find((m) => m <= current) ?? 0
  const span = next - previous
  const done = current - previous
  return (
    <div className="mt-5">
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-semibold text-fg-muted">Next milestone</span>
        <span className="tabular font-bold text-fg">
          {current}/{next} days
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold to-streak-hot transition-[width] duration-700"
          style={{ width: `${span > 0 ? Math.min((done / span) * 100, 100) : 0}%` }}
        />
      </div>
    </div>
  )
}
