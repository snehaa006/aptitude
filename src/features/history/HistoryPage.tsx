import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, History, Layers, Play, Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { CategoryIcon } from '@/components/CategoryIcon'
import { getChallengeHistory } from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import { cn, formatDuration } from '@/lib/utils'
import { levelName } from '@/types/domain'

type Filter = 'all' | 'solved' | 'attempted' | 'untried'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'solved', label: 'Solved' },
  { id: 'attempted', label: 'Attempted' },
  { id: 'untried', label: 'Not tried' },
]

export function HistoryPage() {
  const history = useAsync(() => getChallengeHistory(60, 0), [])
  const [filter, setFilter] = useState<Filter>('all')

  const rows = useMemo(() => {
    const data = history.data ?? []
    switch (filter) {
      case 'solved':
        return data.filter((h) => h.my_is_correct === true)
      case 'attempted':
        return data.filter((h) => h.attempted && !h.my_is_correct)
      case 'untried':
        return data.filter((h) => !h.attempted)
      default:
        return data
    }
  }, [history.data, filter])

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Challenge history</h1>
        <p className="mt-1.5 text-fg-muted">
          Every challenge released so far, at every level. Replaying one is practice — it never
          changes your streak or points.
        </p>
      </motion.div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={cn(
              'rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-sm font-semibold transition-all',
              filter === id
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-border text-fg-muted hover:border-border-strong hover:text-fg',
            )}
          >
            {label}
            {history.data && (
              <span className="tabular ml-1.5 text-xs opacity-70">
                {id === 'all'
                  ? history.data.length
                  : id === 'solved'
                    ? history.data.filter((h) => h.my_is_correct === true).length
                    : id === 'attempted'
                      ? history.data.filter((h) => h.attempted && !h.my_is_correct).length
                      : history.data.filter((h) => !h.attempted).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {history.loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : history.error ? (
        <Card padding="lg">
          <p className="text-sm font-medium text-danger">{history.error}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => history.reload()}>
            Try again
          </Button>
        </Card>
      ) : rows.length === 0 ? (
        <Card padding="lg" className="text-center">
          <History className="mx-auto size-9 text-fg-subtle" />
          <p className="mt-4 font-bold">Nothing here yet</p>
          <p className="mt-1.5 text-sm text-fg-muted">
            {filter === 'all'
              ? 'Past challenges will collect here as the days go by.'
              : 'Try a different filter.'}
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {rows.map((h, i) => (
            <motion.li
              key={h.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(i * 0.03, 0.3) }}
            >
              <Card interactive padding="md">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                    <CategoryIcon name={h.category_icon} className="size-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold">{h.title}</h2>
                      {h.my_is_correct === true && (
                        <Badge tone="success" size="sm" icon={<CheckCircle2 className="size-3" />}>
                          Solved
                        </Badge>
                      )}
                      {h.attempted && !h.my_is_correct && (
                        <Badge tone="neutral" size="sm">
                          Attempted
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-fg-muted">{h.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-fg-subtle">
                      <span>{h.scheduled_date}</span>
                      <span>{h.category_name}</span>
                      <span>
                        Level {h.difficulty} · {levelName(h.difficulty)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {formatDuration(h.estimated_seconds)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-gold">
                        <Zap className="size-3" />
                        {h.points}
                      </span>
                      {h.attempted && h.my_points !== null && (
                        <span className="text-accent">earned {h.my_points}</span>
                      )}
                    </div>
                  </div>

                  <Link to={`/app/challenge/${h.id}`} className="w-full shrink-0 sm:w-auto">
                    <Button
                      variant={h.attempted ? 'secondary' : 'primary'}
                      size="sm"
                      fullWidth
                      icon={h.attempted ? <Layers className="size-4" /> : <Play className="size-4" />}
                    >
                      {h.attempted ? 'Review' : 'Practise'}
                    </Button>
                  </Link>
                </div>
              </Card>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  )
}
