import { motion } from 'framer-motion'
import { Award, CalendarCheck, Flame, Sparkles, Target, TrendingUp, Trophy, Zap } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { Progress, ProgressRing } from '@/components/ui/Progress'
import { StreakCalendar } from '@/components/StreakCalendar'
import { StatTile } from '@/components/StatTile'
import { CategoryIcon } from '@/components/CategoryIcon'
import { AchievementBadge } from '@/components/AchievementBadge'
import { useAuth } from '@/features/auth/AuthProvider'
import { getAchievements, getProgressSummary, getStreakCalendar } from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import { formatNumber } from '@/lib/utils'
import { LEVELS, levelName } from '@/types/domain'

export function ProgressPage() {
  const { profile } = useAuth()
  const progress = useAsync(() => getProgressSummary(), [])
  const calendar = useAsync(() => getStreakCalendar(126), [])
  const badges = useAsync(() => getAchievements(), [])

  const p = progress.data
  const unlocked = new Map((badges.data?.mine ?? []).map((m) => [m.achievement_id, m.unlocked_at]))
  const all = badges.data?.all ?? []
  const earnedCount = all.filter((a) => unlocked.has(a.id)).length

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-extrabold sm:text-3xl">My progress</h1>
        <p className="mt-1.5 text-fg-muted">
          Every number here comes from challenges you actually completed.
        </p>
      </motion.div>

      {/* ------------------------------------------------------------- headline */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile icon={<Flame className="size-4" />} label="Current streak" value={p?.current_streak ?? 0} tone="streak" />
        <StatTile icon={<Trophy className="size-4" />} label="Longest streak" value={p?.longest_streak ?? 0} tone="gold" />
        <StatTile icon={<CalendarCheck className="size-4" />} label="Completed" value={p?.total_completed ?? 0} tone="accent" />
        <StatTile icon={<Zap className="size-4" />} label="Brain points" value={formatNumber(p?.total_points ?? 0)} tone="gold" />
        <StatTile icon={<Target className="size-4" />} label="Accuracy" value={p?.accuracy ?? 0} suffix="%" tone="success" />
        <StatTile icon={<Sparkles className="size-4" />} label="Solved unaided" value={p?.hint_free_count ?? 0} tone="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* ------------------------------------------------------- the calendar */}
        <Card padding="lg">
          <CardHeader
            title="Your completion calendar"
            description="The last eighteen weeks, in your timezone"
            icon={<CalendarCheck className="size-5" />}
          />
          {calendar.loading ? (
            <Skeleton className="mt-6 h-64 w-full" />
          ) : (
            <div className="mt-6">
              <StreakCalendar days={calendar.data ?? []} weeks={18} orientation="horizontal" />
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-fg-subtle">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] bg-gradient-to-br from-gold to-streak-hot" />
                  Solved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border border-[color-mix(in_srgb,var(--streak)_40%,transparent)] bg-[color-mix(in_srgb,var(--streak)_18%,transparent)]" />
                  Completed, not solved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border border-border bg-surface-sunken" />
                  Missed
                </span>
              </div>
            </div>
          )}
        </Card>

        {/* ------------------------------------------------------------ accuracy */}
        <Card padding="lg">
          <CardHeader title="Accuracy" description="Across your credited daily attempts" icon={<Target className="size-5" />} />
          <div className="mt-6 flex flex-col items-center">
            <ProgressRing value={p?.accuracy ?? 0} size={150} thickness={12} tone="success">
              <div className="text-center">
                <p className="tabular font-display text-4xl font-extrabold">{p?.accuracy ?? 0}%</p>
                <p className="text-xs font-semibold text-fg-subtle">correct</p>
              </div>
            </ProgressRing>
            <p className="mt-5 text-center text-sm text-fg-muted">
              {p?.correct_count ?? 0} solved out of {p?.total_completed ?? 0} completed
            </p>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xs font-bold tracking-wide text-fg-subtle uppercase">Current level</p>
            <p className="mt-1.5 font-bold">
              Level {p?.level ?? profile?.selected_level} ·{' '}
              {levelName(p?.level ?? profile?.selected_level ?? 1)}
            </p>
          </div>
        </Card>
      </div>

      {/* --------------------------------------------------------- by category */}
      <Card padding="lg">
        <CardHeader
          title="By category"
          description="Where your strengths are, and where to spend more time"
          icon={<TrendingUp className="size-5" />}
        />
        {progress.loading ? (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : (p?.by_category ?? []).length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-fg-muted">
            Complete a few challenges and your category breakdown will appear here.
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {(p?.by_category ?? []).map((c) => (
              <li key={c.slug}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-bold">
                    <CategoryIcon name={c.icon} className="size-4 text-accent" />
                    {c.name}
                  </span>
                  <span className="tabular text-sm font-semibold text-fg-muted">
                    {c.correct}/{c.attempted} correct
                  </span>
                </div>
                <Progress value={c.correct} max={c.attempted} tone="accent" />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ------------------------------------------------------- by difficulty */}
      <Card padding="lg">
        <CardHeader title="By level" description="How you fare as the difficulty climbs" icon={<TrendingUp className="size-5" />} />
        <div className="mt-6 grid grid-cols-5 gap-2 sm:gap-3">
          {LEVELS.map(({ level, name }) => {
            const row = (p?.by_difficulty ?? []).find((d) => d.difficulty === level)
            const attempted = row?.attempted ?? 0
            const correct = row?.correct ?? 0
            const pct = attempted ? Math.round((correct / attempted) * 100) : 0
            return (
              <div key={level} className="rounded-xl border border-border bg-surface-sunken p-3 text-center">
                <p className="text-xs font-bold text-fg-subtle">{name}</p>
                <p className="tabular mt-2 text-xl font-extrabold">{attempted ? `${pct}%` : '—'}</p>
                <p className="tabular mt-0.5 text-[11px] text-fg-subtle">
                  {attempted ? `${correct}/${attempted}` : 'not tried'}
                </p>
              </div>
            )
          })}
        </div>
      </Card>

      {/* -------------------------------------------------------- achievements */}
      <Card padding="lg">
        <CardHeader
          title="Achievements"
          description={`${earnedCount} of ${all.length} unlocked`}
          icon={<Award className="size-5" />}
          action={<Badge tone="gold">{earnedCount}/{all.length}</Badge>}
        />
        {badges.loading ? (
          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
            {all.map((a) => (
              <AchievementBadge key={a.id} achievement={a} unlocked={unlocked.has(a.id)} />
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
