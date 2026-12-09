import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { getExtensions } from '../../api/extensions'
import { getLyrics, getLyricsBySongId } from '../../api/navidrome'
import type { StructuredLyrics } from '../../api/types'
import { useAsync } from '../../hooks/useAsync'
import { Empty, ErrorState, Loading } from '../common/States'
import { useAuthStore } from '../../stores/auth'
import { usePlayerStore } from '../../stores/player'
import { useUiStore } from '../../stores/ui'
import './LyricsPanel.css'

interface LyricsPanelData {
  /** Structured lyrics from the `songLyrics` extension (may be empty). */
  structured: StructuredLyrics[]
  /** Plain-text lyrics from the core `getLyrics` endpoint. */
  plain: string
}

type Translate = (key: string) => string

function entryLabel(entry: StructuredLyrics, t: Translate): string {
  if (entry.kind === 'translation') return t('lyrics.translation')
  if (entry.kind === 'pronunciation') return t('lyrics.pronunciation')
  return entry.lang ?? entry.kind ?? t('lyrics.language')
}

/** Right-hand panel with synced and plain lyrics for the current track. */
export function LyricsPanel(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const current = usePlayerStore((state) => state.current)
  const position = usePlayerStore((state) => state.position)
  const seek = usePlayerStore((state) => state.seek)
  const setLyricsOpen = useUiStore((state) => state.setLyricsOpen)
  const [tab, setTab] = useState<{ songId: string | undefined; index: number }>({
    songId: undefined,
    index: 0,
  })

  const songId = current?.id
  const { data, loading, error, reload } = useAsync<LyricsPanelData>(
    async (): Promise<LyricsPanelData> => {
      if (!config || !current) return { structured: [], plain: '' }
      if (getExtensions().songLyrics) {
        return { structured: await getLyricsBySongId(config, current.id), plain: '' }
      }
      if (!current.artist) return { structured: [], plain: '' }
      const plain = await getLyrics(config, current.artist, current.title)
      return { structured: [], plain }
    },
    [config, songId],
  )

  // A tab choice belongs to the song it was made on; a new song starts at the first tab.
  const activeTab = tab.songId === songId ? tab.index : 0

  const entries = data?.structured ?? []
  const entry = entries.length > 0 ? entries[Math.min(activeTab, entries.length - 1)] : undefined

  const lines = useMemo(() => {
    if (!entry?.synced || !entry.line) return []
    const offset = entry.offset ?? 0
    return entry.line.map((line) => ({
      value: line.value,
      time: ((line.start ?? 0) + offset) / 1000,
    }))
  }, [entry])

  // The last line whose start time has been reached.
  const activeLine = useMemo(() => {
    let index = -1
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].time <= position) index = i
    }
    return index
  }, [lines, position])

  const lineRefs = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (activeLine < 0) return
    lineRefs.current[activeLine]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [activeLine])

  return (
    <>
      <div className="panel-header">
        <h2 className="panel-title">{t('lyrics.title')}</h2>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => setLyricsOpen(false)}
          aria-label={t('common.close')}
        >
          <X size={17} strokeWidth={1.75} />
        </button>
      </div>

      <div className="lyrics-body">
        {!current ? (
          <Empty message={t('lyrics.noSong')} />
        ) : loading ? (
          <Loading />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : entries.length > 0 ? (
          <>
            {entries.length > 1 && (
              <div className="lyrics-tabs">
                {entries.map((item, index) => (
                  <button
                    key={`${entryLabel(item, t)}-${index}`}
                    type="button"
                    aria-pressed={index === activeTab}
                    className={
                      index === activeTab ? 'lyrics-tab lyrics-tab--active' : 'lyrics-tab'
                    }
                    onClick={() => setTab({ songId, index })}
                  >
                    {entryLabel(item, t)}
                  </button>
                ))}
              </div>
            )}
            {lines.length > 0 ? (
              <div className="lyrics-lines">
                {lines.map((line, index) => (
                  <button
                    key={index}
                    type="button"
                    ref={(node) => {
                      lineRefs.current[index] = node
                    }}
                    className={
                      index === activeLine ? 'lyrics-line lyrics-line--active' : 'lyrics-line'
                    }
                    onClick={() => seek(line.time)}
                  >
                    {line.value || ' '}
                  </button>
                ))}
              </div>
            ) : (
              <div className="lyrics-plain">
                {(entry?.line ?? []).map((line, index) => (
                  <p key={index}>{line.value || ' '}</p>
                ))}
              </div>
            )}
          </>
        ) : data?.plain ? (
          <div className="lyrics-plain">
            {data.plain.split('\n').map((line, index) => (
              <p key={index}>{line || ' '}</p>
            ))}
          </div>
        ) : (
          <Empty message={t('lyrics.none')} />
        )}
      </div>
    </>
  )
}