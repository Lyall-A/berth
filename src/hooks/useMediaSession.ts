import { useEffect } from 'react'
import { coverArtUrl } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'

/**
 * Wire up the Media Session API so OS/lock-screen controls and headphone
 * buttons drive the player, with album artwork from the server.
 */
export function useMediaSession(): void {
  const current = usePlayerStore((state) => state.current)
  const playing = usePlayerStore((state) => state.playing)
  const config = useAuthStore((state) => state.config)
  const toggle = usePlayerStore((state) => state.toggle)
  const next = usePlayerStore((state) => state.next)
  const previous = usePlayerStore((state) => state.previous)
  const seek = usePlayerStore((state) => state.seek)

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    if (current && config) {
      const artwork: MediaImage[] = current.coverArt
        ? [
            { src: coverArtUrl(config, current.coverArt, 512), sizes: '512x512' },
            { src: coverArtUrl(config, current.coverArt, 256), sizes: '256x256' },
          ]
        : []
      try {
        session.metadata = new MediaMetadata({
          title: current.title,
          artist: current.artist ?? current.album ?? '',
          album: current.album ?? '',
          artwork,
        })
      } catch {
        // MediaMetadata can throw on restrictive artwork sizes; ignore.
      }
    } else {
      session.metadata = null
    }
    session.playbackState = playing ? 'playing' : 'paused'
  }, [current, playing, config])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    session.setActionHandler('play', () => toggle())
    session.setActionHandler('pause', () => toggle())
    session.setActionHandler('nexttrack', () => next())
    session.setActionHandler('previoustrack', () => previous())
    session.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) seek(details.seekTime)
    })
    return () => {
      session.setActionHandler('play', null)
      session.setActionHandler('pause', null)
      session.setActionHandler('nexttrack', null)
      session.setActionHandler('previoustrack', null)
      session.setActionHandler('seekto', null)
    }
  }, [toggle, next, previous, seek])
}