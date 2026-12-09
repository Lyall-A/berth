import { useState, type DragEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { ListPlus, X } from 'lucide-react'
import { CreatePlaylistModal } from '../library/CreatePlaylistModal'
import { Empty } from '../common/States'
import { usePlayerStore } from '../../stores/player'
import { useUiStore } from '../../stores/ui'
import { formatTime } from '../../utils/format'
import './QueuePanel.css'

/** Right-hand panel listing the current play queue. */
export function QueuePanel(): JSX.Element {
  const { t } = useTranslation()
  const queue = usePlayerStore((state) => state.queue)
  const index = usePlayerStore((state) => state.index)
  const playAt = usePlayerStore((state) => state.playAt)
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue)
  const moveInQueue = usePlayerStore((state) => state.moveInQueue)
  const clearQueue = usePlayerStore((state) => state.clearQueue)
  const setQueueOpen = useUiStore((state) => state.setQueueOpen)
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  function onDrop(event: DragEvent, target: number): void {
    event.preventDefault()
    if (dragFrom !== null) moveInQueue(dragFrom, target)
    setDragFrom(null)
  }

  return (
    <>
      <div className="panel-header">
        <h2 className="panel-title">{t('player.queue')}</h2>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => setQueueOpen(false)}
          aria-label={t('common.close')}
        >
          <X size={17} strokeWidth={1.75} />
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="panel-body">
          <Empty message={t('player.queueEmpty')} />
        </div>
      ) : (
        <>
          <p className="queue-hint">{t('playlists.dragHint')}</p>
          <ol className="queue-list">
            {queue.map((song, position) => (
              <li
                key={`${song.id}-${position}`}
                className={
                  position === index ? 'queue-item queue-item--current' : 'queue-item'
                }
                draggable
                onDragStart={() => setDragFrom(position)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onDrop(event, position)}
                onDragEnd={() => setDragFrom(null)}
              >
                <button
                  type="button"
                  className="queue-item-main"
                  onClick={() => playAt(position)}
                  title={song.title}
                >
                  <span className="queue-item-title">{song.title}</span>
                  <span className="queue-item-artist">
                    {song.artist ?? song.album ?? ''}
                  </span>
                  <span className="queue-item-duration">{formatTime(song.duration ?? 0)}</span>
                </button>
                <button
                  type="button"
                  className="queue-item-remove"
                  onClick={() => removeFromQueue(position)}
                  aria-label={t('player.removeFromQueue')}
                  title={t('player.removeFromQueue')}
                >
                  <X size={14} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ol>
          <div className="queue-footer">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setSaving(true)}
              title={t('player.saveQueue')}
            >
              <ListPlus size={15} strokeWidth={1.75} aria-hidden="true" />
              {t('player.saveQueue')}
            </button>
            <button type="button" className="btn btn--sm btn--danger" onClick={clearQueue}>
              {t('player.clearQueue')}
            </button>
          </div>
        </>
      )}

      {saving && (
        <CreatePlaylistModal
          initialSongIds={queue.map((song) => song.id)}
          onClose={() => setSaving(false)}
        />
      )}
    </>
  )
}