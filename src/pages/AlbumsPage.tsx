import { useMemo, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { getAlbumList2 } from '../api/navidrome'
import type { Album, AlbumListType } from '../api/types'
import { AlbumCard } from '../components/library/AlbumCard'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import './AlbumsPage.css'

const PAGE_SIZE = 100
/** Safety cap so a misbehaving server cannot loop forever. */
const MAX_ALBUMS = 10_000
const INITIAL_VISIBLE = 60

const SORT_OPTIONS: { value: AlbumListType; labelKey: string }[] = [
  { value: 'newest', labelKey: 'albums.sortNewest' },
  { value: 'alphabetical', labelKey: 'albums.sortAlphabetical' },
  { value: 'highest', labelKey: 'albums.sortTopRated' },
  { value: 'frequent', labelKey: 'albums.sortMostPlayed' },
  { value: 'random', labelKey: 'albums.sortRandom' },
]

export function AlbumsPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const [sort, setSort] = useState<AlbumListType>('newest')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)

  // Loads the full (paged) list once per sort choice; "load more" then only
  // reveals more of what is already in memory.
  const { data, loading, error, reload } = useAsync<Album[]>(async () => {
    if (!config) throw new Error('No server configured')
    const albums: Album[] = []
    let offset = 0
    while (offset < MAX_ALBUMS) {
      const batch = await getAlbumList2(config, sort, offset, PAGE_SIZE)
      albums.push(...batch)
      if (batch.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }
    return albums
  }, [config, sort])

  const albums = useMemo(() => data ?? [], [data])
  const visible = albums.slice(0, visibleCount)

  return (
    <div className="page albums-page">
      <header className="page-header albums-header">
        <h1 className="page-title">{t('albums.title')}</h1>
        <label className="albums-sort">
          <span className="muted-sm">{t('albums.sort')}</span>
          <select
            className="select"
            value={sort}
            onChange={(event) => setSort(event.target.value as AlbumListType)}
          >
            {SORT_OPTIONS.map(({ value, labelKey }) => (
              <option key={value} value={value}>
                {t(labelKey)}
              </option>
            ))}
          </select>
        </label>
      </header>

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && albums.length === 0 && <Empty message={t('albums.empty')} />}
      {data && albums.length > 0 && (
        <>
          <div className="card-grid">
            {visible.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
          {visibleCount < albums.length && (
            <div className="albums-more">
              <button
                type="button"
                className="btn"
                onClick={() => setVisibleCount((count) => count + INITIAL_VISIBLE)}
              >
                {t('common.loadMore')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}