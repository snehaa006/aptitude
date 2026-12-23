import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import * as api from '@/lib/api'
import { detectTimezone } from '@/lib/api'
import type { Difficulty, Profile } from '@/types/domain'

/**
 * The session lives in an httpOnly cookie the Worker sets, so there is no token
 * for this provider to hold or for a script on the page to read. Being signed
 * in simply means `/api/auth/me` resolved to a profile.
 */
interface AuthState {
  loading: boolean
  /** True once the first session check has finished, whatever the outcome. */
  ready: boolean
  profile: Profile | null
  signedIn: boolean
  /** Set when the API itself is unreachable, as opposed to being signed out. */
  connectionError: string | null
  signUp: (args: {
    name: string
    email: string
    password: string
    ageGroup?: string
    occupation?: string
  }) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  changeLevel: (level: Difficulty) => Promise<void>
  patchProfile: (patch: api.ProfilePatch) => Promise<void>
  markTutorialSeen: (slug: string) => Promise<void>
  retryConnection: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    ;(async () => {
      setLoading(true)
      try {
        const me = await api.fetchMe()
        if (!active) return
        setConnectionError(null)

        if (me) {
          // The profile is created before the browser's zone is known, so
          // correct it on first sight. Streaks depend on getting this right.
          const tz = detectTimezone()
          if (tz !== 'UTC' && me.timezone !== tz) {
            try {
              setProfile(await api.updateProfile({ timezone: tz }))
            } catch {
              setProfile(me) // a failed correction must not block sign-in
            }
          } else {
            setProfile(me)
          }
        } else {
          setProfile(null)
        }
      } catch (err) {
        if (!active) return
        setProfile(null)
        setConnectionError(err instanceof Error ? err.message : 'Could not reach the server.')
      } finally {
        if (active) {
          setLoading(false)
          setReady(true)
        }
      }
    })()

    return () => {
      active = false
    }
  }, [attempt])

  const signUp = useCallback<AuthState['signUp']>(async (args) => {
    const { user } = await api.signUp({ ...args, timezone: detectTimezone() })
    setProfile(user)
    setConnectionError(null)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { user } = await api.signIn(email, password)
    setProfile(user)
    setConnectionError(null)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.signOut()
    } finally {
      // Clear locally even if the request failed, so the UI cannot get stuck.
      setProfile(null)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    const me = await api.fetchMe()
    setProfile(me)
  }, [])

  const changeLevel = useCallback(async (level: Difficulty) => {
    setProfile(await api.updateProfile({ selected_level: level }))
  }, [])

  const patchProfile = useCallback(async (patch: api.ProfilePatch) => {
    setProfile(await api.updateProfile(patch))
  }, [])

  const markTutorialSeen = useCallback(async (slug: string) => {
    const { seen_tutorials } = await api.markTutorialSeen(slug)
    setProfile((p) => (p ? { ...p, seen_tutorials } : p))
  }, [])

  const retryConnection = useCallback(() => setAttempt((a) => a + 1), [])

  const value = useMemo<AuthState>(
    () => ({
      loading,
      ready,
      profile,
      signedIn: profile !== null,
      connectionError,
      signUp,
      signIn,
      signOut,
      refreshProfile,
      changeLevel,
      patchProfile,
      markTutorialSeen,
      retryConnection,
    }),
    [
      loading,
      ready,
      profile,
      connectionError,
      signUp,
      signIn,
      signOut,
      refreshProfile,
      changeLevel,
      patchProfile,
      markTutorialSeen,
      retryConnection,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
