import { Navigate, Outlet, Route, BrowserRouter as Router, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { ThemeProvider } from '@/lib/theme'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider'
import { AppShell } from '@/components/layout/AppShell'
import { Landing } from '@/features/marketing/Landing'
import { AuthPage } from '@/features/auth/AuthPage'
import { Onboarding } from '@/features/onboarding/Onboarding'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { ChallengePage } from '@/features/challenge/ChallengePage'
import { ProgressPage } from '@/features/progress/ProgressPage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { ConnectionError } from '@/features/setup/ConnectionError'
import { StatsProvider, useStats } from '@/features/progress/StatsProvider'

function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <Loader2 className="size-7 animate-spin text-accent" aria-label="Loading" />
    </div>
  )
}

/** Signed-in only. Sends a user who has not chosen a level to onboarding. */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { ready, signedIn, profile } = useAuth()
  const location = useLocation()

  if (!ready) return <FullPageSpinner />
  if (!signedIn) return <Navigate to="/signin" replace state={{ from: location.pathname }} />
  if (profile && !profile.onboarded_at) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

/** Signed-out only, so a signed-in user is not shown the marketing pages. */
function RequireAnon({ children }: { children: React.ReactNode }) {
  const { ready, signedIn } = useAuth()
  if (!ready) return <FullPageSpinner />
  if (signedIn) return <Navigate to="/app" replace />
  return <>{children}</>
}

/**
 * A layout route, so the chrome persists across navigation instead of
 * remounting. StatsProvider keeps the header totals current.
 */
function AppLayout() {
  return (
    <StatsProvider>
      <ShellWithStats />
    </StatsProvider>
  )
}

function ShellWithStats() {
  const { stats } = useStats()
  return (
    <AppShell streak={stats?.current_streak} points={stats?.total_points}>
      <Outlet />
    </AppShell>
  )
}

/** Onboarding needs a session, but must not bounce back to itself. */
function OnboardingGate() {
  const { ready, signedIn, profile } = useAuth()
  if (!ready) return <FullPageSpinner />
  if (!signedIn) return <Navigate to="/signin" replace />
  if (profile?.onboarded_at) return <Navigate to="/app" replace />
  return <Onboarding />
}

/** Everything below the providers, so it can read the connection state. */
function Shell() {
  const { ready, connectionError, retryConnection } = useAuth()

  if (!ready) return <FullPageSpinner />
  if (connectionError) {
    return <ConnectionError message={connectionError} onRetry={retryConnection} />
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <RequireAnon>
            <Landing />
          </RequireAnon>
        }
      />
      <Route
        path="/signin"
        element={
          <RequireAnon>
            <AuthPage mode="signin" />
          </RequireAnon>
        }
      />
      <Route
        path="/signup"
        element={
          <RequireAnon>
            <AuthPage mode="signup" />
          </RequireAnon>
        }
      />

      <Route path="/onboarding" element={<OnboardingGate />} />

      <Route
        path="/app"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="challenge" element={<ChallengePage />} />
        <Route path="challenge/:challengeId" element={<ChallengePage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Router>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </Router>
      </ToastProvider>
    </ThemeProvider>
  )
}
