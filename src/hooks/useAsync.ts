import { useCallback, useEffect, useRef, useState } from 'react'

export interface AsyncState<T> {
  data: T | undefined
  loading: boolean
  error: Error | null
  /** Re-run the loader. */
  reload: () => void
  /** Optimistically replace the data without refetching. */
  setData: (value: T) => void
}

/**
 * Run an async loader whenever `deps` change, exposing data/loading/error.
 * Late results are discarded if the effect was superseded.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [data, setDataState] = useState<T | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const fnRef = useRef(fn)

  useEffect(() => {
    fnRef.current = fn
    let cancelled = false
    // A refetch must flip the loading state synchronously with the deps change.
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setError(null)
    Promise.resolve()
      .then(() => fnRef.current())
      .then(
        (result) => {
          if (cancelled) return
          setDataState(result)
          setError(null)
        },
        (cause: unknown) => {
          if (cancelled) return
          setError(cause instanceof Error ? cause : new Error(String(cause)))
        },
      )
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // The loader identity is stable via fnRef; deps drive refetching.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])
  const setData = useCallback((value: T) => setDataState(value), [])

  return { data, loading, error, reload, setData }
}