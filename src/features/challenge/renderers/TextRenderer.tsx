import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/Input'
import type { TextQuestion } from '@/types/domain'
import type { RendererProps } from './types'

export function TextRenderer({ challenge, setAnswer, disabled, resetKey }: RendererProps) {
  const q = challenge.question_data as TextQuestion
  const [raw, setRaw] = useState('')

  useEffect(() => {
    setRaw('')
  }, [resetKey])

  useEffect(() => {
    setAnswer(raw.trim() ? { value: raw.trim() } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw])

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-fg">{q.prompt}</p>
      <div className="mt-6 max-w-md">
        <Input
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          disabled={disabled}
          placeholder={q.placeholder ?? 'Type your answer'}
          aria-label="Your answer"
          autoComplete="off"
        />
        <p className="mt-2 text-xs text-fg-subtle">
          Spelling and punctuation are ignored when your answer is checked.
        </p>
      </div>
    </div>
  )
}
