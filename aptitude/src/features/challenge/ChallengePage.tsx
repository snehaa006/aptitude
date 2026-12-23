import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Send,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { CategoryIcon } from '@/components/CategoryIcon'
import { ChallengeRenderer } from './renderers'
import { GameTutorial, hasTutorial } from './GameTutorial'
import { ExplanationCard, ResultPanel, formatAnswer } from './ResultPanel'
import { useAsync } from '@/lib/useAsync'
import { useToast } from '@/components/ui/Toast'
import { useStats } from '@/features/progress/StatsProvider'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  getChallengeById,
  getChallengeReview,
  getDailyChallenge,
  getHint,
  submitAttempt,
} from '@/lib/api'
import { cn, formatDuration } from '@/lib/utils'
import { levelName, type Challenge, type Explanation, type SubmitResult, type SubmittedAnswer } from '@/types/domain'

/** Maps option and item ids to their text, so a result reads as words not ids. */
function buildAnswerLabels(challenge: Challenge | null) {
  const labels = new Map<string, string>()
  if (!challenge) return labels
  const q = challenge.question_data as Record<string, unknown>
  for (const key of ['options', 'items']) {
    const list = q[key]
    if (Array.isArray(list)) {
      for (const entry of list as { id?: string; text?: string }[]) {
        if (entry?.id && entry?.text) labels.set(entry.id, entry.text)
      }
    }
  }
  return labels
}

export function ChallengePage() {
  const { challengeId } = useParams<{ challengeId?: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { refresh: refreshStats } = useStats()
  const { profile, markTutorialSeen } = useAuth()
  const isPractice = Boolean(challengeId)

  const source = useAsync(async () => {
    if (challengeId) {
      const challenge = (await getChallengeById(challengeId)) as Challenge
      return { challenge, completedToday: false, alreadyAttempted: null as null | true }
    }
    const daily = await getDailyChallenge()
    if (!daily.available || !daily.challenge) return { challenge: null, daily }
    return { challenge: daily.challenge, daily, completedToday: Boolean(daily.completed) }
  }, [challengeId])

  const challenge = source.data?.challenge ?? null
  const completedToday = Boolean(source.data?.completedToday)

  const [answer, setAnswer] = useState<SubmittedAnswer | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [hints, setHints] = useState<string[]>([])
  const [hintBusy, setHintBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [mode, setMode] = useState<'auto' | 'replay'>('auto')
  const [tutorialOpen, setTutorialOpen] = useState(false)

  // Review data for a challenge that was already finished.
  const review = useAsync(async () => {
    if (!challenge) return null
    if (!completedToday && !isPractice) return null
    try {
      return await getChallengeReview(challenge.id)
    } catch {
      return null // not attempted yet — it is simply playable
    }
  }, [challenge?.id, completedToday])

  const timerRef = useRef<number | null>(null)
  // Anything already finished opens in review; "Try it again" switches to replay.
  const inReview = mode === 'auto' && (completedToday || Boolean(isPractice && review.data))
  const solving = Boolean(challenge) && !result && !inReview

  useEffect(() => {
    if (!solving) return
    timerRef.current = window.setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [solving])

  const answerLabels = useMemo(() => buildAnswerLabels(challenge), [challenge])

  // The first time someone meets a game, explain it before they are stuck.
  useEffect(() => {
    if (!challenge || !profile) return
    if (!hasTutorial(challenge.challenge_type)) return
    if (profile.seen_tutorials?.includes(challenge.challenge_type)) return
    setTutorialOpen(true)
  }, [challenge, profile])

  const closeTutorial = useCallback(() => {
    setTutorialOpen(false)
    if (challenge && !profile?.seen_tutorials?.includes(challenge.challenge_type)) {
      void markTutorialSeen(challenge.challenge_type).catch(() => {
        // Not recording it only means the intro shows again; never block play.
      })
    }
  }, [challenge, profile, markTutorialSeen])

  useEffect(() => {
    if (!result) return
    const id = window.requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: 'smooth' }),
    )
    return () => window.cancelAnimationFrame(id)
  }, [result])

  const revealHint = useCallback(async () => {
    if (!challenge) return
    setHintBusy(true)
    try {
      const next = await getHint(challenge.id, hints.length)
      setHints((h) => [...h, next.hint.text])
    } catch (err) {
      toast({
        title: 'Could not load that hint',
        description: err instanceof Error ? err.message : undefined,
        tone: 'error',
      })
    } finally {
      setHintBusy(false)
    }
  }, [challenge, hints.length, toast])

  async function onSubmit() {
    if (!challenge || !answer) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await submitAttempt({
        challengeId: challenge.id,
        answer,
        hintsUsed: hints.length,
        timeSpentSeconds: elapsed,
      })
      setResult(res)
      if (timerRef.current) window.clearInterval(timerRef.current)
      // The header is showing pre-submission totals; bring it up to date now.
      refreshStats()
      if (res.is_correct && !res.was_practice) {
        toast({
          title: `Streak extended to ${res.streak.current}`,
          description: `+${res.points_earned} brain points`,
          tone: 'streak',
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your answer.')
    } finally {
      setSubmitting(false)
    }
  }

  // ------------------------------------------------------------------ loading
  if (source.loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Skeleton className="h-5 w-32" />
        <Card padding="lg" className="space-y-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-12 w-full" />
        </Card>
      </div>
    )
  }

  if (source.error) {
    return (
      <Shell>
        <Card padding="lg">
          <AlertCircle className="size-7 text-danger" />
          <h1 className="mt-4 text-xl font-bold">Could not load the challenge</h1>
          <p className="mt-2 text-sm text-fg-muted">{source.error}</p>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => source.reload()}>Try again</Button>
            <Link to="/app">
              <Button variant="secondary">Back to dashboard</Button>
            </Link>
          </div>
        </Card>
      </Shell>
    )
  }

  if (!challenge) {
    const daily = source.data && 'daily' in source.data ? source.data.daily : undefined
    return (
      <Shell>
        <Card padding="lg" className="text-center">
          <Clock className="mx-auto size-10 text-fg-subtle" />
          <h1 className="mt-4 text-xl font-bold">No challenge scheduled for today</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-fg-muted">
            Nothing has been published for your level on {daily?.date ?? 'today'}. Your streak is
            safe — a past challenge is a good substitute.
          </p>
          <Link to="/app/history" className="mt-5 inline-block">
            <Button>Browse past challenges</Button>
          </Link>
        </Card>
      </Shell>
    )
  }

  // ------------------------------------------------------------------- result
  if (result) {
    return (
      <Shell>
        <ResultPanel
          result={result}
          explanation={result.explanation}
          answerLabels={answerLabels}
          onContinue={() => navigate('/app')}
          continueLabel={result.was_practice ? 'Back to dashboard' : 'See my progress'}
        />
      </Shell>
    )
  }

  // ----------------------------------- already finished: today's, or a replay
  if (inReview) {
    const r = review.data
    return (
      <Shell>
        <Card gradientRing padding="lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" />
            <span className="font-display font-bold text-success">
              {completedToday ? 'Completed today' : 'Already attempted'}
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold">{challenge.title}</h1>
          <p className="mt-2 text-fg-muted">
            {completedToday
              ? "The next challenge unlocks tomorrow. Here is the solution to today's."
              : 'You have attempted this one before. Here it is again, with the reasoning.'}
          </p>
          {r?.correct_answer && (
            <div className="mt-5 rounded-xl border border-border bg-surface-sunken p-3.5">
              <p className="text-xs font-bold tracking-wide text-fg-subtle uppercase">
                The correct answer
              </p>
              <p className="mt-1 font-bold text-fg">{formatAnswer(r.correct_answer, answerLabels)}</p>
            </div>
          )}
        </Card>

        {review.loading ? (
          <Card padding="lg" className="mt-5 space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </Card>
        ) : r ? (
          <div className="mt-5">
            <ExplanationCard explanation={r.explanation as Explanation} />
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setMode('replay')
              setAnswer(null)
              setHints([])
              setElapsed(0)
              setResetKey((k) => k + 1)
            }}
            icon={<RotateCcw className="size-4" />}
          >
            Try it again
          </Button>
          <Link to="/app">
            <Button variant="secondary">Back to dashboard</Button>
          </Link>
          <Link to="/app/history">
            <Button variant="ghost">Another challenge</Button>
          </Link>
        </div>
        <p className="mt-3 text-xs text-fg-subtle">
          Replaying is practice — it never changes your streak or points.
        </p>
      </Shell>
    )
  }

  // ------------------------------------------------------------------ solving
  return (
    <Shell>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        {/* ------------------------------------------------------------ header */}
        <Card padding="lg" gradientRing>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge tone="violet" icon={<CategoryIcon name={challenge.category.icon} className="size-3" />}>
              {challenge.category.name}
            </Badge>
            <div className="flex items-center gap-2">
              {isPractice && <Badge tone="neutral">Practice</Badge>}
              <Badge tone="accent">
                Level {challenge.difficulty} · {levelName(challenge.difficulty)}
              </Badge>
            </div>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{challenge.title}</h1>
          <p className="mt-2 text-fg-muted">{challenge.description}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-fg-subtle">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" />
              about {formatDuration(challenge.estimated_seconds)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-gold">
              <Zap className="size-4" />
              {challenge.points} points
            </span>
            <span className="inline-flex items-center gap-1.5 tabular">
              <Timer className="size-4" />
              {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
              {String(elapsed % 60).padStart(2, '0')}
            </span>
          </div>

          {challenge.instructions && (
            <div className="mt-5 rounded-xl border border-border bg-surface-sunken p-4">
              <p className="text-xs font-bold tracking-wide text-fg-subtle uppercase">
                How this one works
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{challenge.instructions}</p>
              {hasTutorial(challenge.challenge_type) && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3.5"
                  onClick={() => setTutorialOpen(true)}
                  icon={<BookOpen className="size-4" />}
                >
                  How to play
                </Button>
              )}
            </div>
          )}

          {isPractice && (
            <p className="mt-4 text-xs font-semibold text-fg-subtle">
              Practice attempts never change your streak or points.
            </p>
          )}
        </Card>

        {/* -------------------------------------------------------- the puzzle */}
        <Card padding="lg" className="mt-5">
          <ChallengeRenderer
            challenge={challenge}
            answer={answer}
            setAnswer={setAnswer}
            disabled={submitting}
            resetKey={resetKey}
          />
        </Card>

        {/* ---------------------------------------------------------- the hints */}
        {hints.length > 0 && (
          <Card padding="lg" className="mt-5 border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-accent-soft">
            <div className="flex items-center gap-2">
              <Lightbulb className="size-4.5 text-accent" />
              <h2 className="font-display font-bold text-accent">
                {hints.length === 1 ? 'Hint' : `Hints (${hints.length})`}
              </h2>
            </div>
            <ol className="mt-3.5 space-y-2.5">
              {hints.map((hint, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex gap-3 rounded-lg bg-surface p-3"
                >
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-md bg-accent-soft text-xs font-bold text-accent">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-fg">{hint}</span>
                </motion.li>
              ))}
            </ol>
          </Card>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}

        {/* --------------------------------------------------------- the actions */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            size="lg"
            onClick={onSubmit}
            loading={submitting}
            disabled={!answer}
            icon={!submitting && <Send className="size-4" />}
            className="sm:flex-1"
          >
            {answer ? 'Submit answer' : 'Answer to continue'}
          </Button>

          {hints.length < challenge.hint_count && (
            <Button
              size="lg"
              variant="outline"
              onClick={revealHint}
              loading={hintBusy}
              icon={!hintBusy && <Sparkles className="size-4" />}
            >
              {hints.length === 0 ? 'Need a hint?' : `Next hint (${challenge.hint_count - hints.length} left)`}
            </Button>
          )}

          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              setResetKey((k) => k + 1)
              setAnswer(null)
              setError(null)
            }}
            icon={<RotateCcw className="size-4" />}
          >
            Reset
          </Button>
        </div>

        {hints.length > 0 && hints.length < challenge.hint_count && (
          <p className="mt-3 text-center text-xs text-fg-subtle">
            Each hint reduces the points for this challenge — but finishing it matters more.
          </p>
        )}
      </motion.div>

      <GameTutorial
        type={challenge.challenge_type}
        open={tutorialOpen}
        onClose={closeTutorial}
      />
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn('mx-auto max-w-3xl')}>
      <Link
        to="/app"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>
      {children}
    </div>
  )
}
