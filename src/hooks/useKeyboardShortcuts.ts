import { useEffect } from 'react'
import { usePlayerStore } from '../stores/player'
import { useSettingsStore } from '../stores/settings'
import { useUiStore } from '../stores/ui'

const SEEK_STEP = 10
const SEEK_STEP_FAST = 30
const VOLUME_STEP = 0.05

/**
 * Global keyboard shortcuts. Ignored while typing in form fields or when a
 * modifier key is held (so browser shortcuts keep working).
 */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      const player = usePlayerStore.getState()
      const ui = useUiStore.getState()
      const settings = useSettingsStore.getState()

      switch (event.key) {
        case ' ':
          event.preventDefault()
          player.toggle()
          break
        case 'ArrowLeft':
          event.preventDefault()
          player.seek(Math.max(0, player.position - (event.shiftKey ? SEEK_STEP_FAST : SEEK_STEP)))
          break
        case 'ArrowRight':
          event.preventDefault()
          player.seek(player.position + (event.shiftKey ? SEEK_STEP_FAST : SEEK_STEP))
          break
        case 'ArrowUp':
          event.preventDefault()
          player.setVolume(Math.min(1, settings.volume + VOLUME_STEP))
          break
        case 'ArrowDown':
          event.preventDefault()
          player.setVolume(Math.max(0, settings.volume - VOLUME_STEP))
          break
        case 'm':
        case 'M':
          player.toggleMute()
          break
        case 'n':
        case 'N':
          player.next()
          break
        case 'p':
        case 'P':
          player.previous()
          break
        case 's':
        case 'S':
          player.toggleShuffle()
          break
        case 'r':
        case 'R':
          player.cycleRepeat()
          break
        case 'l':
        case 'L':
          ui.toggleLyrics()
          break
        case 'q':
        case 'Q':
          ui.toggleQueue()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}