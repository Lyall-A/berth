import { type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Play, Shuffle } from 'lucide-react'
import { createPlaylist, getPlaylist, updatePlaylist } from '../api/navidrome'
import { CoverArt } from '../components/common/CoverArt'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'
import { useUiStore } from '../stores/ui'
import { formatDuration } from '../utils/format'
import './PlaylistPage.css'

/** A single playlist: hero, track list with reorder and remove. */
export function PlaylistPage(): JSX.Element {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const config = useAuthStore((state) => state.config)
  const loadQueue = usePlayerStore((state) => state.loadQueue)
  const notify = useUiStore((state) => state.notify)

  const { data, loading, error, reload, setData } = useAsync(async () => {
    if (!config || !id) throw new Error('No playlist selected')
    return getPlaylist(config, id)
  }, [config, id])

  if (loading && !data) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <Loading />

  const { playlist, songs } = data
  const readonly = playlist.readonly === true

  async function handleRemove(index: number): Promise<void> {
    if (!config || !id) return
    try {
      await updatePlaylist(config, id, { songIndicesToRemove: [index] })
      notify(t('playlists.removed'))
      reload()
    } catch {
      notify(t('common.error'), 'error')
    }
  }

  async function handleReorder(from: number, to: number): Promise<void> {
    if (!config || !id) return
    const reordered = [...songs]
    const [moved] = reordered.splice(from, 1)
    reordered.splice(to, 0, moved)
    setData({ playlist, songs: reordered })
    try {
      // Re-sending the full ordered list replaces every song in the playlist.
      await createPlaylist(config, {
        name: playlist.name,
        playlistId: id,
        songIds: reordered.map((song) => song.id),
      })
      notify(t('playlists.orderSaved'))
    } catch {
      notify(t('playlists.orderFailed'), 'error')
      reload()
    }
  }

  const meta =
    playlist.songCount !== undefined
      ? t('playlists.tracksDuration', {
          tracks: t('common.track', { count: playlist.songCount }),
          duration: formatDuration(playlist.duration ?? 0, t),
        })
      : null

  return (
    <div className="page playlist-page">
      <div className="hero-row">
        <div className="hero-art">
          <CoverArt coverArt={playlist.coverArt} alt={playlist.name} size={180} />
        </div>
        <div className="hero-info">
          <span className="hero-kind">{t('playlists.kind')}</span>
          <h1 className="hero-name">{playlist.name}</h1>
          <p className="hero-meta">
            {meta}
            {(readonly || playlist.public) && (
              <span className="playlist-hero-badges">
                {readonly && <span className="badge">{t('playlists.readonly')}</span>}
                {playlist.public && (
                  <span className="badge">{t('playlists.public')}</span>
                )}
              </span>
            )}
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="play-fab"
              onClick={() => loadQueue(songs, 0)}
              disabled={songs.length === 0}
              aria-label={t('player.play')}
              title={t('player.play')}
            >
              <Play size={22} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="play-fab play-fab--secondary"
              onClick={() => loadQueue(songs, 0, { shuffle: true })}
              disabled={songs.length === 0}
              aria-label={t('player.shuffleOn')}
              title={t('player.shuffleOn')}
            >
              <Shuffle size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {songs.length === 0 ? (
        <Empty message={t('playlists.emptyPlaylist')} />
      ) : (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{playlist.name}</h2>
            {!readonly && <span className="muted-sm">{t('playlists.dragHint')}</span>}
          </div>
          <TrackTable
            songs={songs}
            hideAlbum
            onRemove={readonly ? undefined : (index) => void handleRemove(index)}
            reorderable={!readonly}
            onReorder={!readonly ? (from, to) => void handleReorder(from, to) : undefined}
          />
        </section>
      )}
    </div>
  )
}