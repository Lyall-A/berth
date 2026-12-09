import type { TFunction } from 'i18next'

/** Formatting helpers shared across the UI. All durations are in seconds. */

/** The `t` function from `useTranslation()`, for use inside formatting helpers. */
export type Translate = TFunction

/** `m:ss` or `h:mm:ss` — for seek bars and track lists. */
export function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00'
  const seconds = Math.floor(totalSeconds % 60)
  const minutes = Math.floor((totalSeconds / 60) % 60)
  const hours = Math.floor(totalSeconds / 3600)
  const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes)
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}

/** "1 hr 23 min" / "45 min" — for playlists and album headers. */
export function formatDuration(totalSeconds: number, t: Translate): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return t('common.minute', { count: 0 })
  }
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.round((totalSeconds % 3600) / 60)
  if (hours <= 0) return t('common.minute', { count: Math.max(1, minutes) })
  if (minutes === 0) return t('common.hour', { count: hours })
  return `${t('common.hour', { count: hours })} ${t('common.minute', { count: minutes })}`
}

/** "1×", "1.25×", "0.5×" — playback rate labels, trailing zeros trimmed. */
export function formatSpeed(rate: number): string {
  const trimmed = Number(rate.toFixed(2)).toString()
  return `${trimmed}×`
}

/** Compact number for play counts etc. */
export function formatCount(value: number | undefined): string {
  if (!value) return '0'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`
  return String(value)
}