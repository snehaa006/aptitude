import {
  Brain,
  Calculator,
  Eye,
  Gamepad2,
  GitBranch,
  Grid3x3,
  Lightbulb,
  Puzzle,
} from 'lucide-react'

/** Maps the icon slug stored on a category or achievement to a real glyph. */
const MAP: Record<string, typeof Brain> = {
  brain: Brain,
  calculator: Calculator,
  'git-branch': GitBranch,
  'gamepad-2': Gamepad2,
  'grid-3x3': Grid3x3,
  eye: Eye,
  lightbulb: Lightbulb,
}

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name] ?? Puzzle
  return <Icon className={className} />
}
