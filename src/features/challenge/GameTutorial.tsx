import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import type { ChallengeType } from '@/types/domain'

/**
 * A short introduction shown the first time someone meets a game, and
 * reopenable from the challenge screen afterwards. The point is not to give
 * the answer away but to remove the "I don't know what I'm looking at" barrier
 * — which is otherwise the reason a daily streak ends.
 */

interface Step {
  heading: string
  body: string
  visual?: ReactNode
}

interface Tutorial {
  title: string
  blurb: string
  steps: Step[]
}

// ---------------------------------------------------------------------------
// Small inline diagrams
// ---------------------------------------------------------------------------

function MiniGrid({
  grid,
  highlight,
  boxes = [2, 2],
  caption,
}: {
  grid: (number | null)[][]
  highlight?: { row?: number; col?: number; box?: [number, number]; cell?: [number, number] }
  boxes?: [number, number]
  caption?: string
}) {
  const [bh, bw] = boxes
  const size = grid.length
  return (
    <figure className="flex flex-col items-center gap-2">
      <div
        className="inline-grid overflow-hidden rounded-lg border-2 border-border-strong"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((value, c) => {
            const inRow = highlight?.row === r
            const inCol = highlight?.col === c
            const inBox =
              highlight?.box &&
              Math.floor(r / bh) === highlight.box[0] &&
              Math.floor(c / bw) === highlight.box[1]
            const isCell = highlight?.cell?.[0] === r && highlight?.cell?.[1] === c
            return (
              <span
                key={`${r}-${c}`}
                className={cn(
                  'tabular grid size-9 place-items-center border border-border/70 text-base font-bold',
                  r % bh === 0 && r !== 0 && 'border-t-2 border-t-border-strong',
                  c % bw === 0 && c !== 0 && 'border-l-2 border-l-border-strong',
                  inRow || inCol || inBox ? 'bg-accent-soft text-accent' : 'bg-surface text-fg',
                  isCell && 'bg-accent text-accent-fg ring-2 ring-accent ring-inset',
                  value === null && !isCell && 'text-fg-subtle',
                )}
              >
                {value ?? ''}
              </span>
            )
          }),
        )}
      </div>
      {caption && <figcaption className="text-xs text-fg-subtle">{caption}</figcaption>}
    </figure>
  )
}

function MiniTubes({
  tubes,
  verdict,
  caption,
}: {
  tubes: (string | null)[][]
  verdict?: 'ok' | 'no'
  caption?: string
}) {
  const colours: Record<string, string> = {
    red: '#ef4444',
    blue: '#3b82f6',
    green: '#22c55e',
  }
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="flex items-end gap-3">
        {tubes.map((tube, i) => (
          <div
            key={i}
            className="flex flex-col-reverse gap-0.5 rounded-b-xl rounded-t-sm border-2 border-border-strong bg-surface-sunken p-1"
            style={{ width: 34 }}
          >
            {Array.from({ length: 3 }, (_, slot) => {
              const colour = tube[slot]
              return (
                <span
                  key={slot}
                  className="block h-5 rounded-sm"
                  style={colour ? { background: colours[colour] } : undefined}
                />
              )
            })}
          </div>
        ))}
        {verdict && (
          <span
            className={cn(
              'grid size-7 place-items-center rounded-full',
              verdict === 'ok' ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
            )}
          >
            {verdict === 'ok' ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={3} />}
          </span>
        )}
      </div>
      {caption && <figcaption className="text-xs text-fg-subtle">{caption}</figcaption>}
    </figure>
  )
}

/** Two seven-segment digits side by side, with the differing stick marked. */
function MiniDigits() {
  const lines: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {
    a: { x1: 12, y1: 7, x2: 48, y2: 7 },
    b: { x1: 53, y1: 12, x2: 53, y2: 45 },
    c: { x1: 53, y1: 55, x2: 53, y2: 88 },
    d: { x1: 12, y1: 93, x2: 48, y2: 93 },
    e: { x1: 7, y1: 55, x2: 7, y2: 88 },
    f: { x1: 7, y1: 12, x2: 7, y2: 45 },
    g: { x1: 12, y1: 50, x2: 48, y2: 50 },
  }
  const digits: [string, string[], string | null][] = [
    ['9', ['a', 'b', 'c', 'd', 'f', 'g'], null],
    ['3', ['a', 'b', 'c', 'd', 'g'], 'f'],
  ]
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-5">
        {digits.map(([label, segs, missing], i) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <svg viewBox="0 0 60 100" className="h-20 w-12">
              {Object.entries(lines).map(([key, line]) => {
                const lit = segs.includes(key)
                const removed = missing === key
                if (!lit && !removed) return null
                return (
                  <line
                    key={key}
                    {...line}
                    stroke={removed ? 'var(--danger)' : '#d9a066'}
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeDasharray={removed ? '4 4' : undefined}
                    opacity={removed ? 0.7 : 1}
                  />
                )
              })}
            </svg>
            <span className="text-xs font-bold text-fg-subtle">{label}</span>
            {i === 0 && <span className="sr-only">becomes</span>}
          </div>
        ))}
      </div>
      <figcaption className="text-xs text-fg-subtle">
        Take one stick off a 9 and it reads 3
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

export const TUTORIALS: Partial<Record<ChallengeType, Tutorial>> = {
  sudoku: {
    title: 'How Sudoku works',
    blurb: 'Two minutes now, and the puzzle stops being a mystery.',
    steps: [
      {
        heading: 'What it is',
        body: 'A grid you fill with numbers. Nothing is random and nothing needs guessing — every number you write is forced by the ones already there.',
        visual: (
          <MiniGrid
            grid={[
              [1, null, 3, null],
              [null, 4, null, 2],
              [2, null, 4, null],
              [null, 3, null, 1],
            ]}
            caption="A four-by-four Sudoku, partly filled"
          />
        ),
      },
      {
        heading: 'The one rule, three times',
        body: 'Each number appears exactly once in every row, once in every column, and once in every box. That is the whole game — the three highlighted regions below may never repeat a number.',
        visual: (
          <MiniGrid
            grid={[
              [1, null, 3, null],
              [null, 4, null, 2],
              [2, null, 4, null],
              [null, 3, null, 1],
            ]}
            highlight={{ row: 1 }}
            caption="Nothing may repeat along this row"
          />
        ),
      },
      {
        heading: 'Finding a number',
        body: 'Pick an empty cell and cross off every number already in its row, its column and its box. Whatever survives can go there. If exactly one survives, it is the answer.',
        visual: (
          <MiniGrid
            grid={[
              [1, null, 3, null],
              [null, 4, null, 2],
              [2, null, 4, null],
              [null, 3, null, 1],
            ]}
            highlight={{ cell: [0, 1] }}
            caption="Row has 1 and 3; column has 4 and 3; box has 1, 3 and 4 — so only 2 is left"
          />
        ),
      },
      {
        heading: 'When you get stuck',
        body: 'Turn on Notes and pencil the candidates into each empty cell. Writing them down is what makes the forced cells visible. Never guess — if nothing is forced, look again for a number with only one place left in its box.',
      },
    ],
  },

  water_sort: {
    title: 'How water sorting works',
    blurb: 'Simple rules, and one trap that ends most attempts.',
    steps: [
      {
        heading: 'What it is',
        body: 'Tubes of coloured liquid, mixed up. Pour them until every tube holds just one colour. Tap a tube to pick it up, then tap another to pour into it.',
        visual: (
          <MiniTubes
            tubes={[
              ['red', 'blue', 'red'],
              ['blue', 'red', 'blue'],
              [null, null, null],
            ]}
            caption="Three tubes, two colours, one empty"
          />
        ),
      },
      {
        heading: 'What counts as a legal pour',
        body: 'You may pour onto the same colour, or into an empty tube. Nothing else. A red cannot land on a blue, however much you would like it to.',
        visual: (
          <div className="flex flex-wrap items-center justify-center gap-6">
            <MiniTubes tubes={[['red', 'red', null], ['red', null, null]]} verdict="ok" caption="red onto red" />
            <MiniTubes tubes={[['red', 'red', null], ['blue', null, null]]} verdict="no" caption="red onto blue" />
          </div>
        ),
      },
      {
        heading: 'Only the top run moves',
        body: 'Pouring moves every unit of the top colour at once — but only as much as fits. A tube with red, red, blue on top pours just the blue.',
      },
      {
        heading: 'The trap',
        body: 'Protect your empty tubes. An empty tube is the only place a buried colour can go, and filling your last one is how these puzzles deadlock. Undo costs nothing, so plan a move ahead.',
      },
    ],
  },

  sliding_puzzle: {
    title: 'How the sliding puzzle works',
    blurb: 'Easy to move, easy to undo your own progress.',
    steps: [
      {
        heading: 'What it is',
        body: 'Numbered tiles and one empty square. Put the numbers back in order, left to right and top to bottom, with the empty square at the end.',
        visual: (
          <MiniGrid
            grid={[
              [1, 2, 3],
              [4, 5, 6],
              [7, 8, null],
            ]}
            boxes={[3, 3]}
            caption="The finished board"
          />
        ),
      },
      {
        heading: 'What can move',
        body: 'Only a tile directly beside the empty square, and it can only move into that square. It helps to think of it as steering the empty square around the board rather than pushing tiles.',
      },
      {
        heading: 'Solve it in layers',
        body: 'Finish the top row, then leave it alone. Then the next row. Chasing whichever tile looks most out of place will keep undoing work you have already done.',
      },
    ],
  },

  matchstick: {
    title: 'How matchstick puzzles work',
    blurb: 'A fixed number of sticks, and one equation that is currently wrong.',
    steps: [
      {
        heading: 'What it is',
        body: 'The numbers and symbols are built from matchsticks. The equation as shown is false. Move the stated number of sticks — no more, no fewer — to make it true.',
      },
      {
        heading: 'Sticks are a fixed budget',
        body: 'You cannot add or remove a matchstick, only move one. Tap a stick to lift it, then tap a dashed slot to put it down. Every stick you take has to land somewhere.',
      },
      {
        heading: 'Digits one stick apart',
        body: 'Most of these puzzles turn on a digit that changes with a single stick. Learn a few and the rest follow: 9 loses one to become 3, 6 loses one to become 5, 0 gains one to become 8.',
        visual: <MiniDigits />,
      },
      {
        heading: "Don't forget the operators",
        body: 'A plus sign is two sticks. Take away its upright and it becomes a minus — and you now have a spare stick for a digit. That swap solves a surprising number of these.',
      },
    ],
  },
}

export function hasTutorial(type: ChallengeType): boolean {
  return type in TUTORIALS
}

// ---------------------------------------------------------------------------

export function GameTutorial({
  type,
  open,
  onClose,
}: {
  type: ChallengeType
  open: boolean
  onClose: () => void
}) {
  const tutorial = TUTORIALS[type]
  const [step, setStep] = useState(0)

  if (!tutorial) return null
  const current = tutorial.steps[Math.min(step, tutorial.steps.length - 1)]
  const isLast = step >= tutorial.steps.length - 1

  function finish() {
    setStep(0)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={finish}
      title={tutorial.title}
      description={tutorial.blurb}
      size="md"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {tutorial.steps.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === step ? 'w-6 bg-accent' : 'w-1.5 bg-border-strong',
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            )}
            <Button
              onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
              trailing={!isLast && <ArrowRight className="size-4" />}
            >
              {isLast ? 'Start the challenge' : 'Next'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <h3 className="font-display text-lg font-bold text-fg">{current.heading}</h3>
        <p className="leading-relaxed text-fg-muted">{current.body}</p>
        {current.visual && (
          <div className="rounded-xl border border-border bg-surface-sunken p-5">
            {current.visual}
          </div>
        )}
      </div>
    </Modal>
  )
}
