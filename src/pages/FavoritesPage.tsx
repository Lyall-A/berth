import { type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { getStarred2 } from '../api/navidrome'
import { AlbumCard } from '../components/library/AlbumCard'
import { ArtistCard } from '../components/library/ArtistCard'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import './FavoritesPage.css'

/** Everything the user has starred, grouped by entity type. */
export function FavoritesPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config) throw new Error('No server configured')
    return getStarred2(config)
  }, [config])

  const hasAny =
    data !== undefined &&
    (data.albums.length > 0 || data.artists.length > 0 || data.songs.length > 0)

  return (
    <div className="page favorites-page">
      <header className="page-header">
        <h1 className="page-title">{t('favorites.title')}</h1>
      </header>

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && !hasAny && <Empty message={t('favorites.empty')} />}

      {data && data.albums.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('favorites.albums')}</h2>
          </div>
          <div className="card-grid">
            {data.albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      {data && data.artists.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('favorites.artists')}</h2>
          </div>
          <div className="card-grid">
            {data.artists.map((artist) => (
              <ArtistCard key={artist.id} artist={artist} />
            ))}
          </div>
        </section>
      )}

      {data && data.songs.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('favorites.songs')}</h2>
          </div>
          <TrackTable songs={data.songs} hideAlbum />
        </section>
      )}
    </div>
  )
}