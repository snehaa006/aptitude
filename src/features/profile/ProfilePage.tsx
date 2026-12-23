import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, Globe, LogOut, Save, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Input, Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/features/auth/AuthProvider'
import { useToast } from '@/components/ui/Toast'
import { detectTimezone } from '@/lib/api'
import { cn, initials } from '@/lib/utils'
import { LEVELS, type Difficulty } from '@/types/domain'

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

export function ProfilePage() {
  const { profile, patchProfile, changeLevel, signOut } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [name, setName] = useState(profile?.name ?? '')
  const [ageGroup, setAgeGroup] = useState(profile?.age_group ?? '')
  const [occupation, setOccupation] = useState(profile?.occupation ?? '')
  const [savingDetails, setSavingDetails] = useState(false)
  const [levelBusy, setLevelBusy] = useState<Difficulty | null>(null)

  useEffect(() => {
    setName(profile?.name ?? '')
    setAgeGroup(profile?.age_group ?? '')
    setOccupation(profile?.occupation ?? '')
  }, [profile])

  const browserTz = detectTimezone()
  const tzMismatch = profile && profile.timezone !== browserTz

  async function saveDetails() {
    setSavingDetails(true)
    try {
      await patchProfile({
        name: name.trim() || profile?.name || '',
        age_group: ageGroup || null,
        occupation: occupation || null,
      })
      toast({ title: 'Profile updated', tone: 'success' })
    } catch (err) {
      toast({
        title: 'Could not save',
        description: err instanceof Error ? err.message : undefined,
        tone: 'error',
      })
    } finally {
      setSavingDetails(false)
    }
  }

  async function pickLevel(level: Difficulty) {
    if (level === profile?.selected_level) return
    setLevelBusy(level)
    try {
      await changeLevel(level)
      toast({
        title: `Now at Level ${level}`,
        description: "Tomorrow's challenge will match this level.",
        tone: 'success',
      })
    } catch (err) {
      toast({
        title: 'Could not change level',
        description: err instanceof Error ? err.message : undefined,
        tone: 'error',
      })
    } finally {
      setLevelBusy(null)
    }
  }

  async function syncTimezone() {
    try {
      await patchProfile({ timezone: browserTz })
      toast({ title: 'Timezone updated', description: browserTz, tone: 'success' })
    } catch (err) {
      toast({
        title: 'Could not update timezone',
        description: err instanceof Error ? err.message : undefined,
        tone: 'error',
      })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Profile</h1>
        <p className="mt-1.5 text-fg-muted">Your details, your level, and your timezone.</p>
      </motion.div>

      {/* ---------------------------------------------------------- identity */}
      <Card padding="lg">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent to-violet text-xl font-extrabold text-white">
            {initials(profile?.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{profile?.name || 'Your account'}</p>
            <p className="truncate text-sm text-fg-subtle">{profile?.email}</p>
            {profile?.is_admin && (
              <Badge tone="violet" size="sm" className="mt-2">
                Administrator
              </Badge>
            )}
          </div>
        </div>

        <div className="mt-7 space-y-4">
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            icon={<User className="size-4" />}
            autoComplete="name"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Age group"
              hint="Optional, and never used to set your level"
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
          <Button onClick={saveDetails} loading={savingDetails} icon={<Save className="size-4" />}>
            Save changes
          </Button>
        </div>
      </Card>

      {/* ------------------------------------------------------------- level */}
      <Card padding="lg">
        <CardHeader
          title="Difficulty level"
          description="Change it whenever you like — it takes effect from the next challenge."
        />
        <div className="mt-6 space-y-2.5">
          {LEVELS.map(({ level, name: levelLabel, blurb }) => {
            const active = profile?.selected_level === level
            return (
              <button
                key={level}
                onClick={() => pickLevel(level)}
                disabled={levelBusy !== null}
                className={cn(
                  'flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all duration-200',
                  active
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface-sunken hover:border-border-strong hover:bg-surface-hover',
                  levelBusy !== null && !active && 'opacity-60',
                )}
              >
                <span
                  className={cn(
                    'tabular grid size-9 shrink-0 place-items-center rounded-lg font-extrabold',
                    active ? 'bg-accent text-accent-fg' : 'bg-surface text-fg-muted',
                  )}
                >
                  {level}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{levelLabel}</span>
                  <span className="block text-sm text-fg-muted">{blurb}</span>
                </span>
                {active && (
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-accent-fg">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      {/* ---------------------------------------------------------- timezone */}
      <Card padding="lg">
        <CardHeader
          title="Timezone"
          description="Your streak rolls over at midnight in this zone."
          icon={<Globe className="size-5" />}
        />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-sunken p-4">
          <div>
            <p className="font-bold">{profile?.timezone ?? 'UTC'}</p>
            {tzMismatch && (
              <p className="mt-1 text-sm text-fg-muted">
                This device reports <span className="font-semibold text-fg">{browserTz}</span>.
              </p>
            )}
          </div>
          {tzMismatch && (
            <Button variant="secondary" size="sm" onClick={syncTimezone}>
              Use {browserTz}
            </Button>
          )}
        </div>
      </Card>

      {/* ----------------------------------------------------------- sign out */}
      <Card padding="lg">
        <Button
          variant="ghost"
          icon={<LogOut className="size-4" />}
          className="text-danger hover:bg-danger-soft"
          onClick={async () => {
            await signOut()
            navigate('/')
          }}
        >
          Sign out
        </Button>
      </Card>
    </div>
  )
}
