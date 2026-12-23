/** Mirrors the D1 schema and the Worker API payloads in worker/. */

export type Difficulty = 1 | 2 | 3 | 4 | 5

export const LEVELS = [
  {
    level: 1 as Difficulty,
    name: 'Beginner',
    blurb: 'Basic number patterns, simple reasoning and easy logical puzzles.',
    examples: ['Basic number patterns', 'Simple mathematical reasoning', 'Easy logical puzzles', 'Introductory visual puzzles'],
  },
  {
    level: 2 as Difficulty,
    name: 'Easy',
    blurb: 'Number sequences, arithmetic reasoning and everyday problem solving.',
    examples: ['Number sequences', 'Basic arithmetic reasoning', 'Simple Sudoku', 'Everyday problem-solving'],
  },
  {
    level: 3 as Difficulty,
    name: 'Intermediate',
    blurb: 'Multi-step problems, logical deductions and pattern recognition.',
    examples: ['Multi-step mathematical problems', 'Logical deductions', 'Medium Sudoku', 'Analytical reasoning'],
  },
  {
    level: 4 as Difficulty,
    name: 'Advanced',
    blurb: 'Complex reasoning, challenging logic and strategic thinking.',
    examples: ['Complex mathematical reasoning', 'Challenging logic puzzles', 'Advanced number games', 'Strategic thinking'],
  },
  {
    level: 5 as Difficulty,
    name: 'Expert',
    blurb: 'Difficult problems and unconventional challenges that resist the obvious approach.',
    examples: ['Difficult mathematical problems', 'Complex reasoning', 'Advanced interactive puzzles', 'Unconventional problem-solving'],
  },
] as const

export function levelName(level: number) {
  return LEVELS.find((l) => l.level === level)?.name ?? 'Unknown'
}

export type ChallengeType =
  | 'mcq'
  | 'numeric'
  | 'text'
  | 'sequence'
  | 'sudoku'
  | 'water_sort'
  | 'matchstick'
  | 'sliding_puzzle'
  | 'grid_fill'
  | 'ordering'
  | 'memory'
  | 'visual_mcq'

/** Mirrors `publicUser()` in worker/index.ts. */
export interface Profile {
  id: string
  email: string
  name: string
  selected_level: Difficulty
  timezone: string
  age_group: string | null
  occupation: string | null
  is_admin: boolean
  onboarded_at: string | null
  /** Slugs of game tutorials this user has already been shown. */
  seen_tutorials: string[]
}

export interface Category {
  slug: string
  name: string
  icon: string
}

/** Question payloads, discriminated by the challenge's `challenge_type`. */
export interface McqQuestion {
  prompt: string
  options: { id: string; text: string }[]
}
export interface NumericQuestion {
  prompt: string
  unit?: string
  placeholder?: string
  mode?: 'count_squares'
  grid_size?: number
}
export interface TextQuestion {
  prompt: string
  placeholder?: string
}
export interface SequenceQuestion {
  prompt: string
  sequence: (number | string | null)[]
  input: 'numeric' | 'text'
}
export interface OrderingQuestion {
  prompt: string
  clues?: string[]
  items: { id: string; text: string }[]
  top_label?: string
  bottom_label?: string
}
export interface GridFillQuestion {
  prompt: string
  size: number
  grid: number[][]
  target?: number
  min?: number
  max?: number
  note?: string
}
export interface MemoryQuestion {
  prompt: string
  sequence: string[]
  display_seconds: number
  input_label?: string
}
export interface VisualMcqQuestion {
  mode: 'shapes' | 'grid'
  prompt: string
  grid?: number[][]
  options: { id: string; label?: string; shape?: string; grid?: number[][] }[]
}

export interface SudokuQuestion {
  size: 4 | 6 | 9
  /** 0 marks a cell the solver must fill. */
  grid: number[][]
}
export interface WaterSortQuestion {
  tubes: string[][]
  capacity: number
  colors: Record<string, string>
}
export interface SlidingQuestion {
  size: number
  /** 0 is the empty square. */
  grid: number[][]
  target: number[][]
  min_moves: number
}
export interface MatchstickCell {
  type: 'digit' | 'op'
  segments: string[]
}
export interface MatchstickQuestion {
  cells: MatchstickCell[]
  moves: number
  display: string
}

export type QuestionData =
  | McqQuestion
  | NumericQuestion
  | TextQuestion
  | SequenceQuestion
  | OrderingQuestion
  | GridFillQuestion
  | MemoryQuestion
  | VisualMcqQuestion
  | SudokuQuestion
  | WaterSortQuestion
  | SlidingQuestion
  | MatchstickQuestion
  | Record<string, unknown>

export interface Challenge {
  id: string
  title: string
  description: string
  difficulty: Difficulty
  challenge_type: ChallengeType
  instructions: string
  question_data: QuestionData
  points: number
  estimated_seconds: number
  scheduled_date: string
  hint_count: number
  category: Category
}

export interface DailyChallengeResponse {
  available: boolean
  date: string
  level?: Difficulty
  reason?: string
  completed?: boolean
  completed_attempt?: {
    is_correct: boolean
    points_earned: number
    hints_used: number
    completed_at: string
  } | null
  challenge?: Challenge
}

export interface Explanation {
  summary?: string
  approach?: string
  steps?: string[]
  common_mistake?: string
  tip?: string
  takeaway?: string
}

export interface UnlockedAchievement {
  slug: string
  name: string
  description: string
  icon: string
  points_reward: number
}

export interface SubmitResult {
  attempt_id: string
  is_correct: boolean
  counted_for_day: string | null
  was_practice: boolean
  points_earned: number
  correct_answer: Record<string, unknown>
  explanation: Explanation
  hints_used: number
  streak: {
    current: number
    longest: number
    freezes: number
    freeze_used: boolean
    total_completed: number
  }
  new_achievements: UnlockedAchievement[]
  total_points: number
}

export interface ProgressSummary {
  level: Difficulty
  timezone: string
  total_points: number
  current_streak: number
  longest_streak: number
  streak_freezes: number
  total_completed: number
  last_completed: string | null
  today: string
  completed_today: boolean
  accuracy: number
  correct_count: number
  hint_free_count: number
  by_category: { slug: string; name: string; icon: string; attempted: number; correct: number }[]
  by_difficulty: { difficulty: number; attempted: number; correct: number }[]
}

export interface CalendarDay {
  date: string
  completed: boolean
  is_correct: boolean | null
  is_today: boolean
}

export interface HistoryEntry {
  id: string
  title: string
  description: string
  difficulty: Difficulty
  challenge_type: ChallengeType
  points: number
  estimated_seconds: number
  scheduled_date: string
  category_slug: string
  category_name: string
  category_icon: string
  attempted: boolean
  my_is_correct: boolean | null
  my_points: number | null
  my_hints_used: number | null
  my_completed_at: string | null
  counted_for_streak: boolean
}

export interface Achievement {
  id: string
  slug: string
  name: string
  description: string
  icon: string
  milestone_type: string
  milestone_value: number
  points_reward: number
  sort_order: number
}

export interface UserAchievement {
  achievement_id: string
  unlocked_at: string
}

/** The shape the client sends to submit_challenge_attempt, by challenge type. */
export type SubmittedAnswer =
  | { value: string | number }
  | { order: string[] }
  | { grid: number[][] }
  | { values: string[] }
  | { tubes: string[][] }
  | { cells: { segments: string[] }[] }
  /** Water sort and sliding puzzles submit the moves played, not the board. */
  | { moves: [number, number][] }
