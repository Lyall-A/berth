import { useMemo, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { getArtists } from '../api/navidrome'
import { ArtistCard } from '../components/library/ArtistCard'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import './ArtistsPage.css'

export function ArtistsPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const [filter, setFilter] = useState('')

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config) throw new Error('No server configured')
    return getArtists(config)
  }, [config])

  const artists = useMemo(() => data ?? [], [data])
  const query = filter.trim().toLowerCase()
  const visible = query
    ? artists.filter((artist) => artist.name.toLowerCase().includes(query))
    : artists

  return (
    <div className="page artists-page">
      <header className="page-header artists-header">
        <h1 className="page-title">{t('artists.title')}</h1>
        <input
          className="input artists-filter"
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={t('artists.filter')}
          aria-label={t('artists.filter')}
        />
      </header>

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && artists.length === 0 && <Empty message={t('artists.empty')} />}
      {data && artists.length > 0 && visible.length === 0 && (
        <Empty message={t('common.empty')} />
      )}
      {data && visible.length > 0 && (
        <div className="card-grid">
          {visible.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </div>
      )}
    </div>
  )
}