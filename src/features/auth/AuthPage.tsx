import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Select } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from './AuthProvider'
import { BRAND } from '@/config/brand'

const AGE_GROUPS = ['Under 18', '18–24', '25–34', '35–44', '45–54', '55+']
const OCCUPATIONS = [
  'School student',
  'College student',
  'Working professional',
  'Graduate',
  'Preparing for an exam',
  'Teacher or educator',
  'Other',
]

type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>

export function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const isSignUp = mode === 'signup'
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ageGroup, setAgeGroup] = useState('')
  const [occupation, setOccupation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  function validate(): Errors {
    const next: Errors = {}
    if (isSignUp && name.trim().length < 2) next.name = 'Please enter your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim()))
      next.email = 'Please enter a valid email address.'
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    return next
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      if (isSignUp) {
        await signUp({
          name: name.trim(),
          email: email.trim(),
          password,
          ageGroup,
          occupation,
        })
        navigate('/onboarding', { replace: true })
      } else {
        await signIn(email.trim(), password)
        navigate('/app', { replace: true })
      }
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Something went wrong.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthFrame>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-extrabold">
            {isSignUp ? 'Start your streak' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-fg-muted">
            {isSignUp ? BRAND.tagline : 'Your challenge is waiting.'}
          </p>
        </div>

        <Card padding="lg">
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {isSignUp && (
              <Input
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                icon={<User className="size-4" />}
                placeholder="Your name"
                autoComplete="name"
                autoFocus
              />
            )}

            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              icon={<Mail className="size-4" />}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus={!isSignUp}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              icon={<Lock className="size-4" />}
              placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="grid size-9 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-hover hover:text-fg"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              }
            />

            {isSignUp && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Age group"
                  hint="Optional"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  {AGE_GROUPS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Occupation"
                  hint="Optional"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  {OCCUPATIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {isSignUp && (
              <p className="text-xs text-fg-subtle">
                Neither answer changes your difficulty — you pick your own level next.
              </p>
            )}

            {errors.form && (
              <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger">
                {errors.form}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={busy}
              trailing={!busy && <ArrowRight className="size-4" />}
            >
              {isSignUp ? 'Create account' : 'Sign in'}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-fg-muted">
          {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
          <Link
            to={isSignUp ? '/signin' : '/signup'}
            className="font-semibold text-accent hover:underline"
          >
            {isSignUp ? 'Sign in' : 'Sign up free'}
          </Link>
        </p>
      </motion.div>
    </AuthFrame>
  )
}

function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh bg-bg">
      <div aria-hidden className="grid-backdrop pointer-events-none absolute inset-0 opacity-40" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 size-[30rem] -translate-x-1/2 rounded-full opacity-20 blur-[110px]"
        style={{ background: 'radial-gradient(circle, var(--accent), transparent 65%)' }}
      />
      <div className="relative flex min-h-dvh flex-col">
        <header className="flex items-center justify-between p-4 sm:p-6">
          <Link to="/" aria-label="Synapse home">
            <Logo />
          </Link>
          <ThemeToggle />
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pt-2 pb-12 sm:px-6">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  )
}
