import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Shuffle } from 'lucide-react'
import { getRandomSongs, search3 } from '../api/navidrome'
import type { Song } from '../api/types'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { TrackTable } from '../components/library/TrackTable'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import { usePlayerStore } from '../stores/player'
import './SongsPage.css'

const PAGE_SIZE = 200
const MAX_SONGS = 2_000
const RANDOM_COUNT = 500
const INITIAL_VISIBLE = 400

type SongMode = 'all' | 'random'

/** Library-wide song list: either every track or a random sample. */
export function SongsPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const loadQueue = usePlayerStore((state) => state.loadQueue)
  const [mode, setMode] = useState<SongMode>('all')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config) throw new Error('No server configured')
    if (mode === 'random') {
      return getRandomSongs(config, RANDOM_COUNT)
    }
    // An empty search query pages through the whole library.
    const songs: Song[] = []
    while (songs.length < MAX_SONGS) {
      const batch = (
        await search3(config, {
          query: '',
          songCount: PAGE_SIZE,
          songOffset: songs.length,
        })
      ).songs
      songs.push(...batch)
      if (batch.length < PAGE_SIZE) break
    }
    return songs
  }, [config, mode])

  const songs = data ?? []
  const visible = mode === 'all' ? songs.slice(0, visibleCount) : songs

  function switchMode(next: SongMode): void {
    setMode(next)
    setVisibleCount(INITIAL_VISIBLE)
  }

  return (
    <div className="page songs-page">
      <header className="page-header songs-header">
        <h1 className="page-title">{t('songs.title')}</h1>
        <div className="songs-actions">
          <div className="songs-modes" role="group" aria-label={t('songs.title')}>
            <button
              type="button"
              className="songs-mode"
              aria-pressed={mode === 'all'}
              onClick={() => switchMode('all')}
            >
              {t('songs.modeAll')}
            </button>
            <button
              type="button"
              className="songs-mode"
              aria-pressed={mode === 'random'}
              onClick={() => switchMode('random')}
            >
              {t('songs.modeRandom')}
            </button>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => loadQueue(songs, 0, { shuffle: true })}
            disabled={songs.length === 0}
          >
            <Shuffle size={15} strokeWidth={1.75} aria-hidden="true" />
            {t('songs.shuffleAll')}
          </button>
        </div>
      </header>

      {mode === 'random' && songs.length > 0 && (
        <p className="muted-sm songs-hint">
          {t('songs.randomHint', { shown: songs.length })}
        </p>
      )}

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && songs.length === 0 && <Empty message={t('songs.empty')} />}
      {data && songs.length > 0 && (
        <>
          <TrackTable songs={visible} />
          {mode === 'all' && visible.length < songs.length && (
            <div className="songs-more">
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