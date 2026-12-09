import { useState, type JSX } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ListOrdered,
  Pause,
  Play,
  Repeat,
  Repeat1,
  ScrollText,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { CoverArt } from '../common/CoverArt'
import { SPEED_MAX, SPEED_MIN, SPEED_STEP, useSettingsStore } from '../../stores/settings'
import { usePlayerStore } from '../../stores/player'
import { useUiStore } from '../../stores/ui'
import { formatSpeed, formatTime } from '../../utils/format'
import './PlayerBar.css'

/** Bottom playback bar: transport controls, seek and volume. */
export function PlayerBar(): JSX.Element {
  const { t } = useTranslation()
  const current = usePlayerStore((state) => state.current)
  const playing = usePlayerStore((state) => state.playing)
  const buffering = usePlayerStore((state) => state.buffering)
  const position = usePlayerStore((state) => state.position)
  const duration = usePlayerStore((state) => state.duration)
  const shuffleEnabled = usePlayerStore((state) => state.shuffleEnabled)
  const repeat = usePlayerStore((state) => state.repeat)
  const muted = usePlayerStore((state) => state.muted)
  const toggle = usePlayerStore((state) => state.toggle)
  const next = usePlayerStore((state) => state.next)
  const previous = usePlayerStore((state) => state.previous)
  const seek = usePlayerStore((state) => state.seek)
  const setVolume = usePlayerStore((state) => state.setVolume)
  const toggleMute = usePlayerStore((state) => state.toggleMute)
  const setSpeed = usePlayerStore((state) => state.setSpeed)
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat)
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle)

  const volume = useSettingsStore((state) => state.volume)
  const speed = useSettingsStore((state) => state.speed)
  const lyricsOpen = useUiStore((state) => state.lyricsOpen)
  const queueOpen = useUiStore((state) => state.queueOpen)
  const toggleLyrics = useUiStore((state) => state.toggleLyrics)
  const toggleQueue = useUiStore((state) => state.toggleQueue)

  // While dragging the seek slider we show the scrub value, not the live position.
  const [scrub, setScrub] = useState<number | null>(null)

  const repeatLabel =
    repeat === 'off' ? t('player.repeatOff') : repeat === 'all' ? t('player.repeatAll') : t('player.repeatOne')
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

  function commitSeek(): void {
    if (scrub === null) return
    seek(scrub)
    setScrub(null)
  }

  return (
    <div className="player-bar">
      <div className="player-bar-now">
        {current ? (
          <>
            <CoverArt coverArt={current.coverArt} alt={current.title} size={56} />
            <div className="player-bar-info">
              {current.albumId ? (
                <Link to={`/album/${current.albumId}`} className="player-bar-title">
                  {current.title}
                </Link>
              ) : (
                <span className="player-bar-title">{current.title}</span>
              )}
              <span className="player-bar-artist">{current.artist ?? current.album ?? ''}</span>
            </div>
          </>
        ) : (
          <span className="player-bar-idle">{t('player.nothingPlaying')}</span>
        )}
      </div>

      <div className="player-bar-center">
        <div className="player-bar-controls">
          <button
            type="button"
            className={shuffleEnabled ? 'btn btn--icon player-bar-toggle--on' : 'btn btn--icon'}
            onClick={toggleShuffle}
            aria-pressed={shuffleEnabled}
            aria-label={shuffleEnabled ? t('player.shuffleOff') : t('player.shuffleOn')}
            title={shuffleEnabled ? t('player.shuffleOff') : t('player.shuffleOn')}
          >
            <Shuffle size={17} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="btn btn--icon"
            onClick={previous}
            disabled={!current}
            aria-label={t('player.previous')}
            title={t('player.previous')}
          >
            <SkipBack size={19} strokeWidth={1.75} fill="currentColor" />
          </button>
          <button
            type="button"
            className="player-bar-play"
            onClick={toggle}
            disabled={!current}
            aria-label={playing ? t('player.pause') : t('player.play')}
            title={playing ? t('player.pause') : t('player.play')}
          >
            {buffering ? (
              <span className="spinner" aria-hidden="true" />
            ) : playing ? (
              <Pause size={22} strokeWidth={1.75} fill="currentColor" />
            ) : (
              <Play size={22} strokeWidth={1.75} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            className="btn btn--icon"
            onClick={next}
            disabled={!current}
            aria-label={t('player.next')}
            title={t('player.next')}
          >
            <SkipForward size={19} strokeWidth={1.75} fill="currentColor" />
          </button>
          <button
            type="button"
            className={repeat !== 'off' ? 'btn btn--icon player-bar-toggle--on' : 'btn btn--icon'}
            onClick={cycleRepeat}
            aria-pressed={repeat !== 'off'}
            aria-label={repeatLabel}
            title={repeatLabel}
          >
            <RepeatIcon size={17} strokeWidth={1.75} />
          </button>
        </div>

        <div className="player-bar-seek">
          <span className="player-bar-time">{formatTime(scrub ?? position)}</span>
          <input
            type="range"
            className="player-bar-seek-input"
            min={0}
            max={duration || 0}
            step={0.1}
            value={scrub ?? position}
            disabled={!current || duration <= 0}
            aria-label={current?.title ?? t('player.nothingPlaying')}
            onChange={(event) => setScrub(Number(event.target.value))}
            onPointerUp={commitSeek}
            onKeyUp={commitSeek}
            onBlur={commitSeek}
          />
          <span className="player-bar-time">{formatTime(duration)}</span>
        </div>
      </div>

      <div className="player-bar-right">
        <div className="player-bar-speed">
          <input
            type="range"
            className="player-bar-speed-input"
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={SPEED_STEP}
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
            aria-label={t('player.speed')}
            title={t('player.speed')}
          />
          <button
            type="button"
            className={
              speed !== 1
                ? 'player-bar-speed-value player-bar-speed-value--on'
                : 'player-bar-speed-value'
            }
            onClick={() => setSpeed(1)}
            disabled={speed === 1}
            aria-label={t('player.resetSpeed')}
            title={t('player.resetSpeed')}
          >
            {formatSpeed(speed)}
          </button>
        </div>
        <button
          type="button"
          className={lyricsOpen ? 'btn btn--icon player-bar-toggle--on' : 'btn btn--icon'}
          onClick={toggleLyrics}
          aria-pressed={lyricsOpen}
          aria-label={t('player.lyrics')}
          title={t('player.lyrics')}
        >
          <ScrollText size={18} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className={queueOpen ? 'btn btn--icon player-bar-toggle--on' : 'btn btn--icon'}
          onClick={toggleQueue}
          aria-pressed={queueOpen}
          aria-label={t('player.queue')}
          title={t('player.queue')}
        >
          <ListOrdered size={18} strokeWidth={1.75} />
        </button>
        <div className="player-bar-volume">
          <button
            type="button"
            className="btn btn--icon"
            onClick={toggleMute}
            aria-label={muted ? t('player.unmute') : t('player.mute')}
            title={muted ? t('player.unmute') : t('player.mute')}
          >
            <VolumeIcon size={18} strokeWidth={1.75} />
          </button>
          <input
            type="range"
            className="player-bar-volume-input"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label={t('player.volume')}
            title={t('player.volume')}
          />
        </div>
      </div>
    </div>
  )
}