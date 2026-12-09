import { type JSX } from 'react'
import { Outlet } from 'react-router-dom'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useMediaSession } from '../../hooks/useMediaSession'
import { Toast } from '../common/Toast'
import { LyricsPanel } from '../player/LyricsPanel'
import { PlayerBar } from '../player/PlayerBar'
import { QueuePanel } from '../player/QueuePanel'
import { useUiStore } from '../../stores/ui'
import { Sidebar } from './Sidebar'
import './AppLayout.css'

export function AppLayout(): JSX.Element {
  useMediaSession()
  useKeyboardShortcuts()

  const lyricsOpen = useUiStore((state) => state.lyricsOpen)
  const queueOpen = useUiStore((state) => state.queueOpen)

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-body">
        <main className="app-content">
          <Outlet />
        </main>
        {lyricsOpen && (
          <aside className="app-panel">
            <LyricsPanel />
          </aside>
        )}
        {queueOpen && (
          <aside className="app-panel">
            <QueuePanel />
          </aside>
        )}
      </div>
      <footer className="player-bar-slot">
        <PlayerBar />
      </footer>
      <Toast />
    </div>
  )
}