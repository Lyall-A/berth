import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Check, LogOut, X } from 'lucide-react'
import { API_VERSION, CLIENT_NAME } from '../api/client'
import { getExtensions } from '../api/extensions'
import type { QualitySetting } from '../api/types'
import { Modal } from '../components/common/Modal'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'
import {
  QUALITY_OPTIONS,
  SPEED_MAX,
  SPEED_MIN,
  SPEED_STEP,
  useSettingsStore,
} from '../stores/settings'
import { formatSpeed } from '../utils/format'
import './SettingsPage.css'

const UNKNOWN = '—'

function encodeQuality(quality: QualitySetting): string {
  return quality.id === 'original' ? 'original' : `${quality.id}:${quality.bitrate}`
}

function decodeQuality(value: string): QualitySetting {
  if (value === 'original') return { id: 'original' }
  const [id, bitrate] = value.split(':')
  return { id: id === 'opus' ? 'opus' : 'mp3', bitrate: Number(bitrate) }
}

interface ShortcutEntry {
  keys: string[]
  labelKey: string
}

const SHORTCUTS: readonly ShortcutEntry[] = [
  { keys: ['Space'], labelKey: 'shortcuts.space' },
  { keys: ['←'], labelKey: 'shortcuts.seekBack' },
  { keys: ['→'], labelKey: 'shortcuts.seekForward' },
  { keys: ['↑'], labelKey: 'shortcuts.volumeUp' },
  { keys: ['↓'], labelKey: 'shortcuts.volumeDown' },
  { keys: ['M'], labelKey: 'shortcuts.mute' },
  { keys: ['N'], labelKey: 'shortcuts.next' },
  { keys: ['P'], labelKey: 'shortcuts.previous' },
  { keys: ['S'], labelKey: 'shortcuts.shuffle' },
  { keys: ['R'], labelKey: 'shortcuts.repeat' },
  { keys: ['L'], labelKey: 'shortcuts.lyrics' },
  { keys: ['Q'], labelKey: 'shortcuts.queue' },
]

/** App preferences, server information and sign-out. */
export function SettingsPage(): JSX.Element {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const config = useAuthStore((state) => state.config)
  const serverInfo = useAuthStore((state) => state.serverInfo)
  const disconnect = useAuthStore((state) => state.disconnect)
  const clearQueue = usePlayerStore((state) => state.clearQueue)
  // Speed and pitch go through the player store so changes apply to the
  // running playback immediately, not just on the next track.
  const setSpeed = usePlayerStore((state) => state.setSpeed)
  const setPreservePitch = usePlayerStore((state) => state.setPreservePitch)
  const theme = useSettingsStore((state) => state.theme)
  const setTheme = useSettingsStore((state) => state.setTheme)
  const quality = useSettingsStore((state) => state.quality)
  const setQuality = useSettingsStore((state) => state.setQuality)
  const speed = useSettingsStore((state) => state.speed)
  const preservePitch = useSettingsStore((state) => state.preservePitch)
  const [confirmLogout, setConfirmLogout] = useState(false)

  const extensions = getExtensions()
  const extensionItems = [
    { labelKey: 'settings.extSongLyrics', enabled: extensions.songLyrics },
    { labelKey: 'settings.extTopSongs', enabled: extensions.topSongsByArtistId },
    { labelKey: 'settings.extPlaybackReport', enabled: extensions.playbackReport },
    { labelKey: 'settings.extTranscodeOffset', enabled: extensions.transcodeOffset },
    { labelKey: 'settings.extApiKey', enabled: extensions.apiKeyAuthentication },
  ]

  function qualityLabel(option: QualitySetting): string {
    if (option.id === 'original') return t('settings.qualityOriginal')
    if (option.id === 'mp3') {
      return t('settings.qualityMp3', { bitrate: option.bitrate })
    }
    return t('settings.qualityOpus', { bitrate: option.bitrate })
  }

  function signOut(): void {
    clearQueue()
    disconnect()
    navigate('/login')
  }

  return (
    <div className="page settings-page">
      <header className="page-header">
        <h1 className="page-title">{t('settings.title')}</h1>
      </header>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.appearance')}</h2>
        <div className="settings-row">
          <label className="settings-label" htmlFor="settings-theme">
            {t('settings.theme')}
          </label>
          <select
            id="settings-theme"
            className="select"
            value={theme}
            onChange={(event) => setTheme(event.target.value as 'dark' | 'light')}
          >
            <option value="dark">{t('settings.themeDark')}</option>
            <option value="light">{t('settings.themeLight')}</option>
          </select>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.audio')}</h2>
        <div className="settings-row">
          <label className="settings-label" htmlFor="settings-quality">
            {t('settings.quality')}
          </label>
          <select
            id="settings-quality"
            className="select"
            value={encodeQuality(quality)}
            onChange={(event) => setQuality(decodeQuality(event.target.value))}
          >
            {QUALITY_OPTIONS.map((option) => (
              <option key={encodeQuality(option)} value={encodeQuality(option)}>
                {qualityLabel(option)}
              </option>
            ))}
          </select>
        </div>
        <p className="muted-sm settings-hint">{t('settings.qualityHint')}</p>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.playback')}</h2>
        <div className="settings-row">
          <label className="settings-label" htmlFor="settings-speed">
            {t('settings.defaultSpeed')}
          </label>
          <div className="settings-speed">
            <input
              id="settings-speed"
              type="range"
              className="settings-speed-input"
              min={SPEED_MIN}
              max={SPEED_MAX}
              step={SPEED_STEP}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
            <span className="settings-speed-value">{formatSpeed(speed)}</span>
          </div>
        </div>
        <div className="settings-row">
          <label className="settings-label" htmlFor="settings-preserve-pitch">
            {t('settings.preservePitch')}
          </label>
          <input
            id="settings-preserve-pitch"
            type="checkbox"
            className="settings-checkbox"
            checked={preservePitch}
            onChange={(event) => setPreservePitch(event.target.checked)}
          />
        </div>
        <p className="muted-sm settings-hint">{t('settings.preservePitchHint')}</p>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.server')}</h2>
        <div className="settings-row">
          <span className="settings-label">{t('settings.serverUrl')}</span>
          <span className="settings-value">{config?.baseUrl ?? UNKNOWN}</span>
        </div>
        <div className="settings-row">
          <span className="settings-label">{t('settings.serverVersion')}</span>
          <span className="settings-value">
            {serverInfo?.serverVersion ?? serverInfo?.version ?? UNKNOWN}
          </span>
        </div>
        <div className="settings-row">
          <span className="settings-label">{t('settings.apiVersion')}</span>
          <span className="settings-value">{API_VERSION}</span>
        </div>
        <div className="settings-row settings-row--top">
          <span className="settings-label">{t('settings.registeredAs', { name: CLIENT_NAME })}</span>
        </div>
        <div className="settings-row settings-row--top">
          <span className="settings-label">{t('settings.extensions')}</span>
          <div className="settings-extensions">
            {extensionItems.map((item) => (
              <span
                key={item.labelKey}
                className={`settings-extension ${item.enabled ? 'settings-extension--on' : ''}`}
              >
                {item.enabled ? (
                  <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <X size={12} strokeWidth={2.5} aria-hidden="true" />
                )}
                {t(item.labelKey)}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.account')}</h2>
        <div className="settings-row">
          <span className="settings-label">
            {t('settings.signedInAs', { username: config?.username ?? UNKNOWN })}
          </span>
          <button
            type="button"
            className="btn btn--danger settings-logout"
            onClick={() => setConfirmLogout(true)}
          >
            <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
            {t('settings.logout')}
          </button>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.shortcuts')}</h2>
        <div className="settings-shortcuts">
          {SHORTCUTS.map((shortcut) => (
            <div className="settings-shortcut" key={shortcut.labelKey}>
              <span className="settings-shortcut-keys">
                {shortcut.keys.map((key) => (
                  <kbd key={key} className="kbd">
                    {key}
                  </kbd>
                ))}
              </span>
              <span className="muted-sm">{t(shortcut.labelKey)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">{t('settings.about')}</h2>
        <p className="muted-sm settings-hint">{t('settings.aboutText')}</p>
      </section>

      {confirmLogout && (
        <Modal
          title={t('settings.logout')}
          onClose={() => setConfirmLogout(false)}
          footer={
            <>
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmLogout(false)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  setConfirmLogout(false)
                  signOut()
                }}
              >
                <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
                {t('settings.logout')}
              </button>
            </>
          }
        >
          <p className="muted">{t('settings.logoutConfirm')}</p>
        </Modal>
      )}
    </div>
  )
}