import { Construction } from 'lucide-react'
import { McqRenderer } from './McqRenderer'
import { NumericRenderer } from './NumericRenderer'
import { TextRenderer } from './TextRenderer'
import { SequenceRenderer } from './SequenceRenderer'
import { OrderingRenderer } from './OrderingRenderer'
import { GridFillRenderer } from './GridFillRenderer'
import { MemoryRenderer } from './MemoryRenderer'
import { VisualMcqRenderer } from './VisualMcqRenderer'
import { SudokuRenderer } from './SudokuRenderer'
import { WaterSortRenderer } from './WaterSortRenderer'
import { SlidingPuzzleRenderer } from './SlidingPuzzleRenderer'
import { MatchstickRenderer } from './MatchstickRenderer'
import type { RendererProps } from './types'
import type { ChallengeType } from '@/types/domain'

const RENDERERS: Partial<Record<ChallengeType, (p: RendererProps) => React.ReactElement>> = {
  mcq: McqRenderer,
  numeric: NumericRenderer,
  text: TextRenderer,
  sequence: SequenceRenderer,
  ordering: OrderingRenderer,
  grid_fill: GridFillRenderer,
  memory: MemoryRenderer,
  visual_mcq: VisualMcqRenderer,
  sudoku: SudokuRenderer,
  water_sort: WaterSortRenderer,
  sliding_puzzle: SlidingPuzzleRenderer,
  matchstick: MatchstickRenderer,
}

export function supportsType(type: ChallengeType) {
  return type in RENDERERS
}

/**
 * Dispatches on challenge_type. An unknown type degrades to a clear notice
 * instead of a blank screen, which matters because the admin panel can
 * schedule a format the deployed frontend does not yet render.
 */
export function ChallengeRenderer(props: RendererProps) {
  const Renderer = RENDERERS[props.challenge.challenge_type]

  if (!Renderer) {
    return (
      <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
        <Construction className="mx-auto size-8 text-fg-subtle" />
        <p className="mt-4 font-bold text-fg">This challenge format is not available yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-fg-muted">
          Today's challenge is a{' '}
          <span className="font-semibold text-fg">{props.challenge.challenge_type}</span> puzzle,
          which this version of the app cannot display. Your streak is safe — try a past
          challenge instead.
        </p>
      </div>
    )
  }

  return <Renderer {...props} />
}

export type { RendererProps }
