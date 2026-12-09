import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { QualitySetting } from '../api/types'

export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const

/** Quality choices offered in Settings; maps to `stream` parameters. */
export const QUALITY_OPTIONS: readonly QualitySetting[] = [
  { id: 'original' },
  { id: 'mp3', bitrate: 320 },
  { id: 'mp3', bitrate: 256 },
  { id: 'mp3', bitrate: 192 },
  { id: 'mp3', bitrate: 128 },
  { id: 'opus', bitrate: 256 },
  { id: 'opus', bitrate: 160 },
  { id: 'opus', bitrate: 128 },
  { id: 'opus', bitrate: 96 },
]

interface SettingsState {
  theme: 'dark' | 'light'
  quality: QualitySetting
  /** 0..1 */
  volume: number
  speed: number
  /** Keep the original pitch when playback speed differs from 1×. */
  preservePitch: boolean
  setTheme: (theme: 'dark' | 'light') => void
  setQuality: (quality: QualitySetting) => void
  setVolume: (volume: number) => void
  setSpeed: (speed: number) => void
  setPreservePitch: (preserve: boolean) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      quality: { id: 'original' },
      volume: 0.8,
      speed: 1,
      preservePitch: true,
      setTheme: (theme) => set({ theme }),
      setQuality: (quality) => set({ quality }),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
      setSpeed: (speed) => set({ speed }),
      setPreservePitch: (preserve) => set({ preservePitch: preserve }),
    }),
    { name: 'berth.settings' },
  ),
)