import { RefreshCw, ServerCrash, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Logo } from '@/components/layout/Logo'
import { BRAND } from '@/config/brand'

/**
 * Shown when the API cannot be reached at all — usually the Worker is not
 * running in development. Being specific here saves a lot of guessing.
 */
export function ConnectionError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4 py-12">
      <div className="w-full max-w-xl">
        <Logo className="mb-8" />
        <Card padding="lg">
          <div className="grid size-11 place-items-center rounded-xl bg-danger-soft text-danger">
            <ServerCrash className="size-5" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Can't reach the server</h1>
          <p className="mt-3 text-fg-muted">
            {BRAND.name} keeps every streak, point and attempt in the database — nothing is
            faked in the browser — so it needs its API to be running.
          </p>

          <p className="mt-4 rounded-lg bg-surface-sunken px-3.5 py-2.5 text-sm font-medium text-fg-muted">
            {message}
          </p>

          <div className="mt-6 rounded-xl border border-border bg-surface-sunken p-4">
            <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-fg-subtle uppercase">
              <Terminal className="size-3.5" />
              In development
            </p>
            <ol className="mt-3 space-y-2 text-sm text-fg-muted">
              <li>
                1. Apply the migrations:{' '}
                <code className="rounded bg-surface px-1.5 py-0.5 text-fg">npm run db:migrate</code>
              </li>
              <li>
                2. Start the API:{' '}
                <code className="rounded bg-surface px-1.5 py-0.5 text-fg">npm run dev:worker</code>
              </li>
              <li>
                3. Start the app:{' '}
                <code className="rounded bg-surface px-1.5 py-0.5 text-fg">npm run dev</code>
              </li>
            </ol>
          </div>

          <Button className="mt-6" onClick={onRetry} icon={<RefreshCw className="size-4" />}>
            Try again
          </Button>
        </Card>
      </div>
    </div>
  )
}
