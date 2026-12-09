import { useEffect, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { search3 } from '../api/navidrome'
import { AlbumCard } from '../components/library/AlbumCard'
import { ArtistCard } from '../components/library/ArtistCard'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import './SearchPage.css'

const DEBOUNCE_MS = 300

/** Library-wide search across songs, albums and artists. */
export function SearchPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config) throw new Error('No server configured')
    if (!debounced) return null
    return search3(config, {
      query: debounced,
      artistCount: 10,
      albumCount: 20,
      songCount: 50,
    })
  }, [config, debounced])

  const results = data ?? null
  const hasResults =
    results !== null &&
    (results.songs.length > 0 ||
      results.albums.length > 0 ||
      results.artists.length > 0)

  return (
    <div className="page search-page">
      <header className="page-header search-header">
        <div>
          <h1 className="page-title">{t('search.title')}</h1>
          {debounced && results && (
            <p className="page-subtitle">
              {t('search.resultsFor', { query: debounced })}
            </p>
          )}
        </div>
      </header>

      <input
        className="input search-input"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.title')}
        autoFocus
      />

      {!debounced && <div className="state-box">{t('search.startTyping')}</div>}

      {debounced && loading && !results && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {debounced && results && !hasResults && (
        <Empty message={t('search.noResults', { query: debounced })} />
      )}

      {results && hasResults && (
        <>
          {results.songs.length > 0 && (
            <section className="section">
              <div className="section-header">
                <h2 className="section-title">{t('search.songs')}</h2>
              </div>
              <TrackTable songs={results.songs} />
            </section>
          )}
          {results.albums.length > 0 && (
            <section className="section">
              <div className="section-header">
                <h2 className="section-title">{t('search.albums')}</h2>
              </div>
              <div className="card-grid">
                {results.albums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            </section>
          )}
          {results.artists.length > 0 && (
            <section className="section">
              <div className="section-header">
                <h2 className="section-title">{t('search.artists')}</h2>
              </div>
              <div className="card-grid">
                {results.artists.map((artist) => (
                  <ArtistCard key={artist.id} artist={artist} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}