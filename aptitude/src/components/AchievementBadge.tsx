import {
  Award,
  Calculator,
  Crown,
  Eye,
  Flame,
  GitBranch,
  Grid3x3,
  Lightbulb,
  Medal,
  Mountain,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Achievement } from '@/types/domain'

const MAP: Record<string, typeof Award> = {
  sparkles: Sparkles,
  flame: Flame,
  trophy: Trophy,
  crown: Crown,
  calculator: Calculator,
  'git-branch': GitBranch,
  'grid-3x3': Grid3x3,
  eye: Eye,
  lightbulb: Lightbulb,
  medal: Medal,
  target: Target,
  mountain: Mountain,
  zap: Zap,
}

export function AchievementBadge({
  achievement,
  unlocked,
  className,
}: {
  achievement: Achievement
  unlocked: boolean
  className?: string
}) {
  const Icon = MAP[achievement.icon] ?? Award
  return (
    <div
      title={`${achievement.name} — ${achievement.description}`}
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all',
        unlocked
          ? 'border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_10%,transparent)]'
          : 'border-border bg-surface-sunken opacity-55',
        className,
      )}
    >
      <span
        className={cn(
          'grid size-10 place-items-center rounded-full',
          unlocked ? 'bg-gradient-to-br from-gold to-streak-hot text-white' : 'bg-surface text-fg-subtle',
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="w-full text-[11px] leading-tight font-bold break-words text-fg">
        {achievement.name}
      </span>
    </div>
  )
}
