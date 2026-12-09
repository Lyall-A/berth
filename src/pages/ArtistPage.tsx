import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Play, Shuffle } from 'lucide-react'
import { getExtensions } from '../api/extensions'
import { getArtist, getTopSongs } from '../api/navidrome'
import { AlbumCard } from '../components/library/AlbumCard'
import { CoverArt } from '../components/common/CoverArt'
import { ErrorState, Loading } from '../components/common/States'
import { RatingStars } from '../components/common/RatingStars'
import { StarButton } from '../components/common/StarButton'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'
import { shuffle } from '../utils/shuffle'
import './ArtistPage.css'

export function ArtistPage(): JSX.Element {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const config = useAuthStore((state) => state.config)
  const loadQueue = usePlayerStore((state) => state.loadQueue)
  const [starred, setStarred] = useState<boolean | null>(null)
  const [rating, setRating] = useState<number | null>(null)

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config || !id) throw new Error('No artist selected')
    return getArtist(config, id)
  }, [config, id])

  const artistName = data?.artist.name ?? ''

  // Popular tracks; `getTopSongs` prefers the artist id when the server
  // advertises the topSongsByArtistId extension.
  const { data: topSongs } = useAsync(async () => {
    if (!config || !id || !artistName) return []
    const { topSongsByArtistId } = getExtensions()
    return getTopSongs(config, artistName, 10, topSongsByArtistId ? id : undefined)
  }, [config, id, artistName])

  if (loading && !data) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <Loading />

  const { artist, albums } = data
  const popular = topSongs ?? []

  return (
    <div className="page artist-page">
      <div className="hero-row">
        <div className="hero-art">
          <CoverArt coverArt={artist.coverArt} alt={artist.name} size={180} round />
        </div>
        <div className="hero-info">
          <span className="hero-kind">{t('artistPage.kind')}</span>
          <h1 className="hero-name">{artist.name}</h1>
          <p className="hero-meta">
            {t('artistPage.albumsCount', { count: albums.length })}
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="play-fab"
              onClick={() => loadQueue(popular, 0)}
              disabled={popular.length === 0}
              aria-label={t('albumPage.playAlbum')}
              title={t('albumPage.playAlbum')}
            >
              <Play size={22} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="play-fab play-fab--secondary"
              onClick={() => loadQueue(shuffle(popular), 0)}
              disabled={popular.length === 0}
              aria-label={t('albumPage.shuffleAlbum')}
              title={t('albumPage.shuffleAlbum')}
            >
              <Shuffle size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <StarButton
              id={artist.id}
              starred={starred ?? Boolean(artist.starred)}
              onChange={setStarred}
              size={20}
            />
            <RatingStars
              id={artist.id}
              rating={rating ?? artist.userRating}
              onChange={setRating}
              size={18}
            />
          </div>
        </div>
      </div>

      {popular.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('artists.topSongs')}</h2>
          </div>
          <TrackTable songs={popular} hideAlbum />
        </section>
      )}

      {albums.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('artists.albums')}</h2>
          </div>
          <div className="card-grid">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}