import { useEffect, type JSX } from 'react'
import { useUiStore } from '../../stores/ui'

const TOAST_DURATION_MS = 3500

/** Auto-dismissing notification strip rendered at the bottom of the screen. */
export function Toast(): JSX.Element | null {
  const toast = useUiStore((state) => state.toast)
  const dismissToast = useUiStore((state) => state.dismissToast)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(dismissToast, TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div className={toast.kind === 'error' ? 'toast toast--error' : 'toast'} role="status">
      {toast.message}
    </div>
  )
}