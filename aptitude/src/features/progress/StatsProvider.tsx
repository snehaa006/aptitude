import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { getProgressSummary } from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import type { ProgressSummary } from '@/types/domain'

/**
 * The streak and point totals shown in the header.
 *
 * Re-read on navigation, and on demand after a submission — otherwise the
 * header would still say zero while the result screen is announcing a new
 * streak, which looks broken even though both come from the server.
 */
interface StatsState {
  stats: ProgressSummary | null
  refresh: () => void
}

const StatsContext = createContext<StatsState | null>(null)

export function useStats() {
  const ctx = useContext(StatsContext)
  if (!ctx) throw new Error('useStats must be used inside <StatsProvider>')
  return ctx
}

export function StatsProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { data, reload } = useAsync(() => getProgressSummary(), [location.pathname])

  const value = useMemo<StatsState>(
    // Quiet, so the header shows the previous totals rather than blanking
    // while the new ones load.
    () => ({ stats: data, refresh: () => void reload({ quiet: true }) }),
    [data, reload],
  )

  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>
}
