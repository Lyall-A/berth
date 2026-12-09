import { useState, type DragEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { ListMusic, ListPlus, MoreHorizontal, SkipForward, Trash2 } from 'lucide-react'
import type { Song } from '../../api/types'
import { formatTime } from '../../utils/format'
import { Menu, type MenuEntry } from '../common/Menu'
import { RatingStars } from '../common/RatingStars'
import { StarButton } from '../common/StarButton'
import { usePlayerStore } from '../../stores/player'
import { AddToPlaylistModal } from './AddToPlaylistModal'
import './TrackTable.css'

interface TrackTableProps {
  songs: Song[]
  /** Hides the album column (album and playlist pages). */
  hideAlbum?: boolean
  /** Shows the column header row. */
  showHeader?: boolean
  /** Adds a destructive "remove from playlist" menu entry. */
  onRemove?: (index: number) => void
  /** Enables drag reordering and reports the move. */
  reorderable?: boolean
  onReorder?: (from: number, to: number) => void
}

/** Optimistic star/rating edits, valid only for the exact list they were made against. */
interface OverrideState {
  source: Song[]
  stars: Record<string, boolean>
  ratings: Record<string, number>
}

/** Clickable list of tracks; a row click plays the list from that position. */
export function TrackTable({
  songs,
  hideAlbum = false,
  showHeader = true,
  onRemove,
  reorderable = false,
  onReorder,
}: TrackTableProps): JSX.Element {
  const { t } = useTranslation()
  const loadQueue = usePlayerStore((state) => state.loadQueue)
  const addToQueue = usePlayerStore((state) => state.addToQueue)
  const playNext = usePlayerStore((state) => state.playNext)
  const currentId = usePlayerStore((state) => state.current?.id)
  const [modalSong, setModalSong] = useState<Song | null>(null)
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [overrideState, setOverrideState] = useState<OverrideState | null>(null)
  // Edits only apply to the list they were made on; a replaced list drops them.
  const overrides = overrideState?.source === songs ? overrideState : null
  const starOverrides = overrides?.stars ?? {}
  const ratingOverrides = overrides?.ratings ?? {}

  function setStarOverride(id: string, starred: boolean): void {
    setOverrideState((prev) => ({
      source: songs,
      stars: { ...(prev?.source === songs ? prev.stars : {}), [id]: starred },
      ratings: prev?.source === songs ? prev.ratings : {},
    }))
  }

  function setRatingOverride(id: string, rating: number): void {
    setOverrideState((prev) => ({
      source: songs,
      stars: prev?.source === songs ? prev.stars : {},
      ratings: { ...(prev?.source === songs ? prev.ratings : {}), [id]: rating },
    }))
  }

  function rowClasses(position: number, song: Song): string {
    const classes = ['track-row']
    if (hideAlbum) classes.push('track-row--no-album')
    if (song.id === currentId) classes.push('track-row--current')
    if (dragFrom === position) classes.push('track-row--dragging')
    return classes.join(' ')
  }

  function onDrop(event: DragEvent, target: number): void {
    event.preventDefault()
    if (reorderable && dragFrom !== null) onReorder?.(dragFrom, target)
    setDragFrom(null)
  }

  function menuItems(song: Song, position: number): MenuEntry[] {
    const items: MenuEntry[] = [
      {
        label: t('track.playNext'),
        icon: <SkipForward size={15} strokeWidth={1.75} aria-hidden="true" />,
        onSelect: () => playNext(song),
      },
      {
        label: t('track.addToQueue'),
        icon: <ListMusic size={15} strokeWidth={1.75} aria-hidden="true" />,
        onSelect: () => addToQueue(song),
      },
      {
        label: t('track.addToPlaylist'),
        icon: <ListPlus size={15} strokeWidth={1.75} aria-hidden="true" />,
        onSelect: () => setModalSong(song),
      },
    ]
    if (onRemove) {
      items.push(
        { separator: true },
        {
          label: t('track.removeFromPlaylist'),
          icon: <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />,
          danger: true,
          onSelect: () => onRemove(position),
        },
      )
    }
    return items
  }

  return (
    <>
      <div className="track-table">
        {showHeader && (
          <div className={`track-row track-row--head ${hideAlbum ? 'track-row--no-album' : ''}`}>
            <span className="track-cell track-cell--index" aria-hidden="true">
              #
            </span>
            <span className="track-cell track-cell--title">{t('track.title')}</span>
            <span className="track-cell track-cell--artist">{t('track.artist')}</span>
            {!hideAlbum && <span className="track-cell track-cell--album">{t('track.album')}</span>}
            <span className="track-cell track-cell--duration" aria-hidden="true" />
            <span className="track-cell track-cell--star" aria-hidden="true" />
            <span className="track-cell track-cell--rating" aria-hidden="true" />
            <span className="track-cell track-cell--menu" aria-hidden="true" />
          </div>
        )}
        {songs.map((song, position) => (
          <div
            key={`${song.id}-${position}`}
            className={rowClasses(position, song)}
            role="button"
            tabIndex={0}
            aria-label={song.title}
            draggable={reorderable}
            onDragStart={() => setDragFrom(position)}
            onDragOver={(event) => {
              if (reorderable) event.preventDefault()
            }}
            onDrop={(event) => onDrop(event, position)}
            onDragEnd={() => setDragFrom(null)}
            onClick={() => loadQueue(songs, position)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                loadQueue(songs, position)
              }
            }}
          >
            <span className="track-cell track-cell--index">
              {song.id === currentId ? (
                <span className="eq" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                (song.track ?? position + 1)
              )}
            </span>
            <span className="track-cell track-cell--title" title={song.title}>
              {song.title}
            </span>
            <span className="track-cell track-cell--artist" title={song.artist}>
              {song.artist ?? ''}
            </span>
            {!hideAlbum && (
              <span className="track-cell track-cell--album" title={song.album}>
                {song.album ?? ''}
              </span>
            )}
            <span className="track-cell track-cell--duration">
              {formatTime(song.duration ?? 0)}
            </span>
            <span
              className="track-cell track-cell--star"
              onClick={(event) => event.stopPropagation()}
            >
              <StarButton
                id={song.id}
                starred={starOverrides[song.id] ?? Boolean(song.starred)}
                onChange={(starred) => setStarOverride(song.id, starred)}
              />
            </span>
            <span
              className="track-cell track-cell--rating"
              onClick={(event) => event.stopPropagation()}
            >
              <RatingStars
                id={song.id}
                rating={ratingOverrides[song.id] ?? song.userRating}
                onChange={(rating) => setRatingOverride(song.id, rating)}
              />
            </span>
            <span
              className="track-cell track-cell--menu"
              onClick={(event) => event.stopPropagation()}
            >
              <Menu
                ariaLabel={song.title}
                trigger={<MoreHorizontal size={17} strokeWidth={1.75} />}
                items={menuItems(song, position)}
              />
            </span>
          </div>
        ))}
      </div>
      {modalSong && <AddToPlaylistModal song={modalSong} onClose={() => setModalSong(null)} />}
    </>
  )
}