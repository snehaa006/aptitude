import type { Challenge, SubmittedAnswer } from '@/types/domain'

/**
 * Every interaction format implements this one contract, which is what lets a
 * single challenge screen render a number sequence one day and a grid the next.
 * A renderer reports `null` while the answer is incomplete, so the submit
 * button can stay disabled without the page knowing anything about the format.
 */
export interface RendererProps {
  challenge: Challenge
  answer: SubmittedAnswer | null
  setAnswer: (answer: SubmittedAnswer | null) => void
  disabled: boolean
  /** Bumped by the Reset button so a renderer can clear its internal state. */
  resetKey: number
}
