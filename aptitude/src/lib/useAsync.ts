import { useCallback, useEffect, useRef, useState } from 'react'

interface AsyncState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

/**
 * Runs an async loader on mount and exposes a reload function. Guards against
 * writing state after unmount, and against a slow earlier call overwriting a
 * newer result.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true })
  const callId = useRef(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const run = useCallback(
    async (options?: { quiet?: boolean }) => {
      const id = ++callId.current
      if (!options?.quiet) {
        setState((s) => ({ ...s, loading: true, error: null }))
      }
      try {
        const data = await loader()
        if (mounted.current && id === callId.current) {
          setState({ data, error: null, loading: false })
        }
      } catch (err) {
        if (mounted.current && id === callId.current) {
          setState({
            data: null,
            error: err instanceof Error ? err.message : 'Something went wrong.',
            loading: false,
          })
        }
      }
    },
    // The loader is intentionally keyed by the caller's deps rather than by
    // identity, so an inline arrow function does not re-fire every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  )

  useEffect(() => {
    void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { ...state, reload: run }
}
