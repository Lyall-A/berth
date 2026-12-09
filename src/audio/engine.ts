/**
 * Thin wrapper around a single HTMLAudioElement. All playback state flows
 * out through the event callbacks; the player store owns the decisions.
 */

export interface AudioEngineEvents {
  onPosition(seconds: number): void
  onDuration(seconds: number): void
  onEnded(): void
  onPlayingChange(playing: boolean): void
  onLoadingChange(loading: boolean): void
  onError(message: string): void
}

export interface AudioEngineHandle {
  readonly element: HTMLAudioElement
  load(url: string, options?: { autoplay?: boolean; startAt?: number }): void
  play(): void
  pause(): void
  toggle(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  setRate(rate: number): void
  setPreservesPitch(preserve: boolean): void
  /** Whether the browser can seek within the current source. */
  canSeek(): boolean
  readonly position: number
  readonly duration: number
}

/**
 * `preservesPitch` is standard, but Safari and older Firefox only honour the
 * vendor-prefixed spellings.
 */
interface PitchAwareMedia extends HTMLAudioElement {
  webkitPreservesPitch?: boolean
  mozPreservesPitch?: boolean
}

export function createAudioEngine(events: AudioEngineEvents): AudioEngineHandle {
  const element = new Audio() as PitchAwareMedia
  element.preload = 'auto'

  // The browser may reset playbackRate and pitch preservation when the
  // source changes, so keep the desired values and re-apply them per load.
  let desiredRate = 1
  let preservePitch = true

  let pendingStart = 0
  let lastError = ''

  function applyPlaybackSettings(): void {
    element.playbackRate = desiredRate
    element.preservesPitch = preservePitch
    element.webkitPreservesPitch = preservePitch
    element.mozPreservesPitch = preservePitch
  }

  element.addEventListener('timeupdate', () => {
    events.onPosition(element.currentTime)
  })
  element.addEventListener('loadedmetadata', () => {
    applyPlaybackSettings()
    events.onDuration(element.duration)
    if (pendingStart > 0) {
      element.currentTime = Math.min(pendingStart, element.duration || pendingStart)
      pendingStart = 0
    }
  })
  element.addEventListener('durationchange', () => {
    events.onDuration(element.duration)
  })
  element.addEventListener('ended', () => {
    events.onEnded()
  })
  element.addEventListener('play', () => {
    events.onPlayingChange(true)
  })
  element.addEventListener('pause', () => {
    events.onPlayingChange(false)
  })
  element.addEventListener('waiting', () => {
    events.onLoadingChange(true)
  })
  element.addEventListener('playing', () => {
    events.onLoadingChange(false)
    events.onPlayingChange(true)
  })
  element.addEventListener('canplay', () => {
    events.onLoadingChange(false)
  })
  element.addEventListener('error', () => {
    events.onLoadingChange(false)
    events.onPlayingChange(false)
    const code = element.error?.code
    lastError =
      code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
        ? 'The server could not provide a playable stream'
        : code === MediaError.MEDIA_ERR_NETWORK
          ? 'Network error while streaming'
          : 'Audio could not be played'
    events.onError(lastError)
  })

  return {
    element,
    load(url, options) {
      pendingStart = options?.startAt ?? 0
      lastError = ''
      element.src = url
      applyPlaybackSettings()
      element.load()
      if (options?.autoplay) {
        void element.play().catch(() => {
          // Autoplay can be rejected before user interaction; the error
          // listener surfaces a message only for genuine failures.
        })
      }
    },
    play() {
      void element.play().catch(() => {
        /* user gesture required — ignore */
      })
    },
    pause() {
      element.pause()
    },
    toggle() {
      if (element.paused) {
        this.play()
      } else {
        element.pause()
      }
    },
    seek(seconds) {
      const target = Math.max(0, seconds)
      if (element.duration && Number.isFinite(element.duration)) {
        element.currentTime = Math.min(target, element.duration)
      } else {
        pendingStart = target
      }
    },
    setVolume(volume) {
      element.volume = Math.min(1, Math.max(0, volume))
    },
    setRate(rate) {
      desiredRate = rate
      applyPlaybackSettings()
    },
    setPreservesPitch(preserve) {
      preservePitch = preserve
      applyPlaybackSettings()
    },
    canSeek() {
      // Transcoded streams without byte-range support report an empty
      // seekable range; those need a fresh request with `timeOffset`.
      try {
        return element.seekable.length > 0 || Number.isFinite(element.duration)
      } catch {
        return false
      }
    },
    get position() {
      return element.currentTime
    },
    get duration() {
      return Number.isFinite(element.duration) ? element.duration : 0
    },
  }
}