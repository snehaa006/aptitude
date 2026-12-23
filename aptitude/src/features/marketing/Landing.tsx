import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Brain,
  Calculator,
  CheckCircle2,
  Eye,
  Flame,
  Gamepad2,
  GitBranch,
  Grid3x3,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Logo } from '@/components/layout/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { BRAND } from '@/config/brand'
import { LEVELS } from '@/types/domain'

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
}

const CATEGORIES = [
  { icon: Calculator, name: 'Mathematics', text: 'Sequences, missing numbers, probability and real-world arithmetic.' },
  { icon: GitBranch, name: 'Logical Reasoning', text: 'Deductions, arrangements, directions, statements and conclusions.' },
  { icon: Gamepad2, name: 'Interactive Games', text: 'Water sorting, matchsticks and path-finding you play, not answer.' },
  { icon: Grid3x3, name: 'Number Games', text: 'Sudoku, magic squares and number placement puzzles.' },
  { icon: Eye, name: 'Visual Intelligence', text: 'Rotation, mirror images, spatial reasoning and hidden shapes.' },
  { icon: Lightbulb, name: 'Creative Thinking', text: 'Lateral puzzles that only open up from a different angle.' },
]

export function Landing() {
  return (
    <div className="min-h-dvh bg-bg">
      {/* ---------------------------------------------------------------- nav */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link to="/signin">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="grid-backdrop pointer-events-none absolute inset-0 opacity-50" />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full opacity-25 blur-[120px]"
          style={{ background: 'radial-gradient(circle, var(--accent), transparent 65%)' }}
        />

        <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20 lg:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <Badge tone="accent" icon={<Sparkles className="size-3" />}>
                  A new challenge every single day
                </Badge>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06 }}
                className="mt-5 text-[2.6rem] leading-[1.05] font-extrabold tracking-tight sm:text-6xl lg:text-[4.1rem]"
              >
                One challenge.
                <br />
                Every day.
                <br />
                <span className="text-gradient-accent">A sharper mind.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12 }}
                className="mt-6 max-w-xl text-lg text-fg-muted"
              >
                {BRAND.name} is not exam prep and not a quiz app. It is a five-minute daily
                habit — one carefully designed puzzle, a real explanation of how to think about
                it, and a streak worth protecting.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18 }}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link to="/signup" className="sm:w-auto">
                  <Button size="xl" fullWidth trailing={<ArrowRight className="size-4" />}>
                    Start today's challenge
                  </Button>
                </Link>
                <Link to="/signin" className="sm:w-auto">
                  <Button size="xl" variant="secondary" fullWidth>
                    I already have an account
                  </Button>
                </Link>
              </motion.div>

              <motion.ul
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-fg-subtle"
              >
                {['Free to start', 'Five levels, your choice', 'Two minutes to sign up'].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-success" />
                    {t}
                  </li>
                ))}
              </motion.ul>
            </div>

            {/* Illustrative preview of the daily challenge card. */}
            <motion.div
              initial={{ opacity: 0, y: 28, rotate: -1 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <Card gradientRing padding="lg" className="glow-accent">
                <div className="flex items-center justify-between">
                  <Badge tone="violet" icon={<Calculator className="size-3" />}>
                    Mathematics
                  </Badge>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-subtle">
                    <Flame className="size-3.5 animate-[var(--animate-flame)] text-streak" />
                    Day 12
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-bold">Two Patterns in One</h3>
                <p className="mt-1.5 text-sm text-fg-muted">
                  The numbers lurch up and down. That is because you are looking at two
                  sequences interleaved.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-surface-sunken p-4">
                  {[1, 4, 2, 8, 3].map((n, i) => (
                    <span
                      key={i}
                      className="tabular grid size-11 place-items-center rounded-lg border border-border bg-surface text-lg font-bold"
                    >
                      {n}
                    </span>
                  ))}
                  <span className="grid size-11 place-items-center rounded-lg border-2 border-dashed border-accent bg-accent-soft text-lg font-bold text-accent">
                    ?
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between text-xs font-semibold text-fg-subtle">
                  <span>Intermediate · about 3 min</span>
                  <span className="inline-flex items-center gap-1 text-gold">
                    <Zap className="size-3.5" /> 80 points
                  </span>
                </div>
              </Card>

              <div
                aria-hidden
                className="absolute -right-3 -bottom-5 hidden rotate-3 sm:block"
              >
                <div className="flex items-center gap-2 rounded-xl border border-border bg-bg-elevated px-3.5 py-2.5 shadow-[var(--shadow-lift)]">
                  <CheckCircle2 className="size-4 text-success" />
                  <span className="text-xs font-bold">Streak extended to 13</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- how it works */}
      <section className="border-y border-border bg-bg-elevated/40">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <motion.div {...fadeUp} className="max-w-2xl">
            <h2 className="text-3xl font-extrabold sm:text-4xl">How the habit works</h2>
            <p className="mt-3 text-fg-muted">
              The whole loop takes about five minutes. It is short on purpose — short is what
              you come back to.
            </p>
          </motion.div>

          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              {
                icon: Target,
                step: '01',
                title: 'Open one challenge',
                text: 'Exactly one, chosen for the level you picked. No endless feed to scroll, no decisions to make.',
              },
              {
                icon: Brain,
                step: '02',
                title: 'Actually think',
                text: 'Hints arrive one step at a time, so you get unstuck without being handed the answer.',
              },
              {
                icon: TrendingUp,
                step: '03',
                title: 'Learn the method',
                text: 'Every challenge ends with the reasoning, the common mistake and a tip you can reuse tomorrow.',
              },
            ].map(({ icon: Icon, step, title, text }, i) => (
              <motion.div key={title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }}>
                <Card interactive className="h-full">
                  <div className="flex items-center justify-between">
                    <div className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
                      <Icon className="size-5" />
                    </div>
                    <span className="tabular font-display text-2xl font-extrabold text-border-strong">
                      {step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-fg-muted">{text}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- categories */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <motion.div {...fadeUp} className="max-w-2xl">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Not just more multiple choice</h2>
          <p className="mt-3 text-fg-muted">
            A number sequence one day, a Sudoku the next, a water-sorting puzzle the day after.
            Seven categories, and the format changes with them.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(({ icon: Icon, name, text }, i) => (
            <motion.div key={name} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.07 }}>
              <Card interactive className="h-full">
                <Icon className="size-6 text-accent" />
                <h3 className="mt-3.5 font-bold">{name}</h3>
                <p className="mt-1.5 text-sm text-fg-muted">{text}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------------- levels */}
      <section className="border-y border-border bg-bg-elevated/40">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <motion.div {...fadeUp} className="max-w-2xl">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Start wherever you like</h2>
            <p className="mt-3 text-fg-muted">
              Five levels, and you choose. Nothing is decided for you by your age or your job,
              and you can change level whenever you want.
            </p>
          </motion.div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LEVELS.map(({ level, name, blurb }, i) => (
              <motion.div key={level} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }}>
                <Card interactive className="h-full" padding="sm">
                  <div className="flex items-center gap-2">
                    <span className="tabular grid size-7 place-items-center rounded-lg bg-accent-soft text-sm font-bold text-accent">
                      {level}
                    </span>
                    <h3 className="font-bold">{name}</h3>
                  </div>
                  <p className="mt-2.5 text-sm text-fg-muted">{blurb}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- closing */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-1/2 size-[28rem] -translate-x-1/2 translate-y-1/3 rounded-full opacity-20 blur-[100px]"
          style={{ background: 'radial-gradient(circle, var(--violet), transparent 65%)' }}
        />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <motion.div {...fadeUp}>
            <Flame className="mx-auto size-10 animate-[var(--animate-flame)] text-streak" />
            <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl">
              Don't break the chain
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-fg-muted">
              {BRAND.philosophy}
            </p>
            <Link to="/signup" className="mt-8 inline-block">
              <Button size="xl" trailing={<ArrowRight className="size-4" />}>
                Start your streak
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo />
          <p className="text-sm text-fg-subtle">{BRAND.tagline}</p>
        </div>
      </footer>
    </div>
  )
}
