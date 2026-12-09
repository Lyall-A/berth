import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Play, Shuffle } from 'lucide-react'
import { getAlbum } from '../api/navidrome'
import { CoverArt } from '../components/common/CoverArt'
import { ErrorState, Loading } from '../components/common/States'
import { RatingStars } from '../components/common/RatingStars'
import { StarButton } from '../components/common/StarButton'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'
import { formatDuration } from '../utils/format'
import './AlbumPage.css'

export function AlbumPage(): JSX.Element {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const config = useAuthStore((state) => state.config)
  const loadQueue = usePlayerStore((state) => state.loadQueue)
  const [starred, setStarred] = useState<boolean | null>(null)
  const [rating, setRating] = useState<number | null>(null)

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config || !id) throw new Error('No album selected')
    return getAlbum(config, id)
  }, [config, id])

  if (loading && !data) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <Loading />

  const { album, songs } = data
  const totalDuration = songs.reduce((sum, song) => sum + (song.duration ?? 0), 0)
  const metaParts: string[] = []
  if (album.artist) metaParts.push(t('albumPage.by', { artist: album.artist }))
  if (album.year) metaParts.push(String(album.year))
  metaParts.push(t('common.track', { count: songs.length }))
  if (totalDuration > 0) metaParts.push(formatDuration(totalDuration, t))

  return (
    <div className="page album-page">
      <div className="hero-row">
        <div className="hero-art">
          <CoverArt coverArt={album.coverArt} alt={album.name} size={180} />
        </div>
        <div className="hero-info">
          <span className="hero-kind">{t('albumPage.kind')}</span>
          <h1 className="hero-name">{album.name}</h1>
          <p className="hero-meta">{metaParts.join(' · ')}</p>
          <div className="hero-actions">
            <button
              type="button"
              className="play-fab"
              onClick={() => loadQueue(songs, 0)}
              disabled={songs.length === 0}
              aria-label={t('albumPage.playAlbum')}
              title={t('albumPage.playAlbum')}
            >
              <Play size={22} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="play-fab play-fab--secondary"
              onClick={() => loadQueue(songs, 0, { shuffle: true })}
              disabled={songs.length === 0}
              aria-label={t('albumPage.shuffleAlbum')}
              title={t('albumPage.shuffleAlbum')}
            >
              <Shuffle size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <StarButton
              id={album.id}
              starred={starred ?? Boolean(album.starred)}
              onChange={setStarred}
              size={20}
            />
            <RatingStars id={album.id} rating={rating ?? album.userRating} onChange={setRating} size={18} />
          </div>
        </div>
      </div>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('albumPage.tracklist')}</h2>
        </div>
        {songs.length > 0 ? (
          <TrackTable songs={songs} hideAlbum />
        ) : (
          <p className="muted">{t('common.empty')}</p>
        )}
      </section>
    </div>
  )
}