import { create } from 'zustand'
import { createAudioEngine, type AudioEngineHandle } from '../audio/engine'
import { streamUrl } from '../api/client'
import { getExtensions } from '../api/extensions'
import { notifyNowPlaying, scrobble } from '../api/navidrome'
import { shuffle } from '../utils/shuffle'
import i18n from '../i18n'
import { useAuthStore } from './auth'
import { useSettingsStore } from './settings'
import { useUiStore } from './ui'
import type { Song } from '../api/types'

export type RepeatMode = 'off' | 'all' | 'one'

/** Navidrome counts a play at 50% of the track or after 4 minutes. */
const SCROBBLE_MIN_SECONDS = 240

interface PlayerState {
  queue: Song[]
  /** Un-shuffled queue snapshot, used to restore the order. */
  originalQueue: Song[]
  index: number
  current: Song | null
  playing: boolean
  /** Seconds into the current track. */
  position: number
  duration: number
  buffering: boolean
  error: string | null
  repeat: RepeatMode
  shuffleEnabled: boolean
  muted: boolean
  lastVolume: number

  loadQueue: (
    tracks: Song[],
    startIndex?: number,
    options?: { shuffle?: boolean; autoplay?: boolean },
  ) => void
  /** Start playback at a slot of the current queue. */
  playAt: (index: number) => void
  toggle: () => void
  next: () => void
  previous: () => void
  seek: (seconds: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  setSpeed: (rate: number) => void
  setPreservePitch: (preserve: boolean) => void
  cycleRepeat: () => void
  toggleShuffle: () => void
  addToQueue: (song: Song) => void
  playNext: (song: Song) => void
  removeFromQueue: (position: number) => void
  moveInQueue: (from: number, to: number) => void
  clearQueue: () => void
}

/** Id of the song already scrobbled for the current load. */
let scrobbledSongId: string | null = null
/** Id of the song already reported as "now playing" for the current load. */
let nowPlayingSongId: string | null = null

function maybeScrobble(position: number): void {
  const { current, duration } = usePlayerStore.getState()
  if (!current || duration <= 0 || scrobbledSongId === current.id) return
  const threshold = Math.min(duration * 0.5, SCROBBLE_MIN_SECONDS)
  if (position < threshold) return
  scrobbledSongId = current.id
  const config = useAuthStore.getState().config
  if (config) void scrobble(config, current.id).catch(() => {})
}

/** Tell the server playback started, so scrobbler integrations can send a
 * Last.fm "now playing" event (once per track). */
function maybeNotifyNowPlaying(): void {
  const { current } = usePlayerStore.getState()
  if (!current || nowPlayingSongId === current.id) return
  nowPlayingSongId = current.id
  const config = useAuthStore.getState().config
  if (config) void notifyNowPlaying(config, current.id).catch(() => {})
}

const engine: AudioEngineHandle = createAudioEngine({
  onPosition: (seconds) => {
    usePlayerStore.setState({ position: seconds })
    maybeScrobble(seconds)
  },
  onDuration: (seconds) => {
    if (seconds > 0) usePlayerStore.setState({ duration: seconds })
  },
  onEnded: () => {
    const { repeat } = usePlayerStore.getState()
    if (repeat === 'one') {
      engine.seek(0)
      engine.play()
      return
    }
    usePlayerStore.getState().next()
  },
  onPlayingChange: (playing) => {
    usePlayerStore.setState({ playing })
    if (playing) maybeNotifyNowPlaying()
  },
  onLoadingChange: (buffering) => usePlayerStore.setState({ buffering }),
  onError: (message) => {
    usePlayerStore.setState({
      error: message,
      playing: false,
      buffering: false,
    })
    useUiStore
      .getState()
      .notify(i18n.t('player.playbackError', { message }), 'error')
  },
})

/** Point the audio element at the current queue slot. */
function loadCurrent(autoplay: boolean): void {
  const { queue, index } = usePlayerStore.getState()
  const song = queue[index]
  const config = useAuthStore.getState().config
  if (!song || !config) return
  scrobbledSongId = null
  nowPlayingSongId = null
  const settings = useSettingsStore.getState()
  engine.setRate(settings.speed)
  engine.setPreservesPitch(settings.preservePitch)
  // `settings.volume` tracks mute state (toggleMute sets it to 0 and restores).
  engine.setVolume(settings.volume)
  engine.load(streamUrl(config, song.id, settings.quality), { autoplay })
  usePlayerStore.setState({
    current: song,
    position: 0,
    duration: song.duration ?? 0,
    error: null,
    buffering: autoplay,
  })
}

function advance(): void {
  const { queue, index, repeat } = usePlayerStore.getState()
  if (queue.length === 0) return
  const nextIndex = index + 1
  if (nextIndex >= queue.length) {
    if (repeat === 'all') {
      usePlayerStore.setState({ index: 0 })
      loadCurrent(true)
    } else {
      engine.pause()
    }
    return
  }
  usePlayerStore.setState({ index: nextIndex })
  loadCurrent(true)
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  queue: [],
  originalQueue: [],
  index: 0,
  current: null,
  playing: false,
  position: 0,
  duration: 0,
  buffering: false,
  error: null,
  repeat: 'off',
  shuffleEnabled: false,
  muted: false,
  lastVolume: 0.8,

  loadQueue: (tracks, startIndex = 0, options = {}) => {
    if (tracks.length === 0) return
    const shuffled = options.shuffle ?? false
    const queue = shuffled ? shuffle(tracks) : [...tracks]
    const index = Math.min(Math.max(startIndex, 0), queue.length - 1)
    set({
      queue,
      originalQueue: shuffled ? [...tracks] : [],
      index,
      shuffleEnabled: shuffled,
      error: null,
    })
    loadCurrent(options.autoplay ?? true)
  },

  playAt: (index) => {
    const { queue } = get()
    if (index < 0 || index >= queue.length) return
    set({ index })
    loadCurrent(true)
  },

  toggle: () => {
    const { current, queue } = get()
    if (!current) {
      if (queue.length > 0) {
        set({ index: 0 })
        loadCurrent(true)
      }
      return
    }
    engine.toggle()
  },

  next: () => {
    const { queue, repeat } = get()
    if (queue.length === 0) return
    if (repeat === 'one') {
      engine.seek(0)
      engine.play()
      return
    }
    advance()
  },

  previous: () => {
    const { queue, index, repeat } = get()
    if (queue.length === 0) return
    // Restart the track first, like most players do.
    if (engine.position > 3) {
      engine.seek(0)
      return
    }
    const prevIndex = index - 1
    if (prevIndex < 0) {
      if (repeat === 'all') {
        set({ index: queue.length - 1 })
        loadCurrent(true)
      } else {
        engine.seek(0)
      }
      return
    }
    set({ index: prevIndex })
    loadCurrent(true)
  },

  seek: (seconds) => {
    const target = Math.max(0, seconds)
    const song = get().current
    const config = useAuthStore.getState().config
    // Transcoded streams may report no seekable range; Navidrome then wants a
    // fresh request with `timeOffset` instead.
    if (song && config && !engine.canSeek() && getExtensions().transcodeOffset) {
      const settings = useSettingsStore.getState()
      engine.load(streamUrl(config, song.id, settings.quality, target), {
        autoplay: get().playing,
      })
      set({ position: target })
      return
    }
    engine.seek(target)
    set({ position: target })
  },

  setVolume: (volume) => {
    const clamped = Math.min(1, Math.max(0, volume))
    engine.setVolume(clamped)
    useSettingsStore.getState().setVolume(clamped)
    set({ muted: false, lastVolume: clamped })
  },

  toggleMute: () => {
    const { muted, lastVolume } = get()
    const settings = useSettingsStore.getState()
    if (muted) {
      const volume = lastVolume > 0 ? lastVolume : 0.8
      engine.setVolume(volume)
      settings.setVolume(volume)
      set({ muted: false })
    } else {
      const current = engine.element.volume
      set({ muted: true, lastVolume: current > 0 ? current : lastVolume })
      engine.setVolume(0)
      settings.setVolume(0)
    }
  },

  setSpeed: (rate) => {
    engine.setRate(rate)
    useSettingsStore.getState().setSpeed(rate)
  },

  setPreservePitch: (preserve) => {
    engine.setPreservesPitch(preserve)
    useSettingsStore.getState().setPreservePitch(preserve)
  },

  cycleRepeat: () => {
    const order: RepeatMode[] = ['off', 'all', 'one']
    const next = order[(order.indexOf(get().repeat) + 1) % order.length]
    set({ repeat: next })
  },

  toggleShuffle: () => {
    const { queue, index, shuffleEnabled, originalQueue, current } = get()
    if (queue.length === 0) {
      set({ shuffleEnabled: false })
      return
    }
    if (!shuffleEnabled) {
      // Keep the playing track first, shuffle everything after it.
      const rest = queue.filter((_, i) => i !== index)
      set({
        originalQueue: [...queue],
        shuffleEnabled: true,
        queue: [...queue.slice(index, index + 1), ...shuffle(rest)],
        index: 0,
      })
      return
    }
    const restored = originalQueue.length > 0 ? originalQueue : queue
    const newIndex = current
      ? Math.max(
          0,
          restored.findIndex((song) => song.id === current.id),
        )
      : Math.min(index, restored.length - 1)
    set({ shuffleEnabled: false, queue: restored, index: newIndex })
  },

  addToQueue: (song) => {
    const { queue, current } = get()
    if (!current) {
      set({ queue: [song], originalQueue: [], index: 0 })
      loadCurrent(true)
      return
    }
    set({ queue: [...queue, song] })
  },

  playNext: (song) => {
    const { queue, index, current } = get()
    if (!current) {
      get().loadQueue([song], 0)
      return
    }
    const next = [...queue]
    next.splice(index + 1, 0, song)
    set({ queue: next })
  },

  removeFromQueue: (position) => {
    const state = get()
    if (position < 0 || position >= state.queue.length) return
    const queue = [...state.queue]
    const [removed] = queue.splice(position, 1)
    const originalQueue = state.originalQueue.filter((song) => song.id !== removed.id)
    if (!state.current) {
      set({ queue, originalQueue })
      return
    }
    if (position === state.index) {
      if (queue.length === 0) {
        get().clearQueue()
        return
      }
      set({ queue, originalQueue, index: Math.min(position, queue.length - 1) })
      loadCurrent(state.playing)
    } else {
      set({
        queue,
        originalQueue,
        index: position < state.index ? state.index - 1 : state.index,
      })
    }
  },

  moveInQueue: (from, to) => {
    const state = get()
    if (from === to || from < 0 || from >= state.queue.length) return
    const queue = [...state.queue]
    const [song] = queue.splice(from, 1)
    queue.splice(to, 0, song)
    let { index } = state
    if (from === state.index) {
      index = to
    } else if (from < state.index && to >= state.index) {
      index -= 1
    } else if (from > state.index && to <= state.index) {
      index += 1
    }
    set({ queue, index })
  },

  clearQueue: () => {
    engine.pause()
    engine.element.removeAttribute('src')
    scrobbledSongId = null
    nowPlayingSongId = null
    set({
      queue: [],
      originalQueue: [],
      index: 0,
      current: null,
      playing: false,
      position: 0,
      duration: 0,
      buffering: false,
      error: null,
    })
  },
}))