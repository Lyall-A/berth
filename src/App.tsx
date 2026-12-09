import { useEffect, useState, type JSX } from 'react'
import { AppRouter } from './router'
import { useAuthStore } from './stores/auth'
import { useSettingsStore } from './stores/settings'
import './App.css'

export default function App(): JSX.Element {
  const [restored, setRestored] = useState(false)
  const theme = useSettingsStore((state) => state.theme)

  // Reconnect a saved session once before showing anything else.
  useEffect(() => {
    let cancelled = false
    useAuthStore
      .getState()
      .restore()
      .finally(() => {
        if (!cancelled) setRestored(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  if (!restored) {
    return (
      <div className="app-boot">
        <div className="spinner" role="status" aria-label="Loading" />
      </div>
    )
  }

  return <AppRouter />
}