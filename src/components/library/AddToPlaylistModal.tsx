import { useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { ListPlus, Plus } from 'lucide-react'
import { createPlaylist, getPlaylists, updatePlaylist } from '../../api/navidrome'
import type { Song } from '../../api/types'
import { useAsync } from '../../hooks/useAsync'
import { Empty, ErrorState, Loading } from '../common/States'
import { Modal } from '../common/Modal'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'
import './AddToPlaylistModal.css'

interface AddToPlaylistModalProps {
  song: Song
  onClose: () => void
}

/** Pick an existing playlist (or create one) for a song. */
export function AddToPlaylistModal({ song, onClose }: AddToPlaylistModalProps): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const playlists = useAsync(
    () => (config ? getPlaylists(config) : Promise.resolve([])),
    [config],
  )
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  async function addTo(playlistId: string): Promise<void> {
    if (!config || busyId) return
    setBusyId(playlistId)
    try {
      await updatePlaylist(config, playlistId, { songIdsToAdd: [song.id] })
      const playlist = playlists.data?.find((item) => item.playlistId === playlistId)
      useUiStore.getState().notify(t('playlists.addedTo', { name: playlist?.name ?? '' }))
      onClose()
    } catch {
      useUiStore.getState().notify(t('common.error'), 'error')
      setBusyId(null)
    }
  }

  async function createNew(event: FormEvent): Promise<void> {
    event.preventDefault()
    const trimmed = name.trim()
    if (!config || !trimmed) return
    setBusyId('new')
    try {
      await createPlaylist(config, { name: trimmed, songIds: [song.id] })
      useUiStore.getState().notify(t('playlists.created', { name: trimmed }))
      onClose()
    } catch {
      useUiStore.getState().notify(t('common.error'), 'error')
      setBusyId(null)
    }
  }

  return (
    <Modal title={t('track.addToPlaylist')} onClose={onClose}>
      {creating ? (
        <form onSubmit={(event) => void createNew(event)}>
          <label className="playlist-form-label" htmlFor="add-playlist-name">
            {t('playlists.name')}
          </label>
          <input
            id="add-playlist-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('playlists.namePlaceholder')}
            autoFocus
          />
          <div className="playlist-form-actions">
            <button type="button" className="btn" onClick={() => setCreating(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={!name.trim()}>
              {t('playlists.create')}
            </button>
          </div>
        </form>
      ) : playlists.loading ? (
        <Loading />
      ) : playlists.error ? (
        <ErrorState error={playlists.error} onRetry={playlists.reload} />
      ) : (playlists.data?.length ?? 0) === 0 ? (
        <Empty message={t('playlists.empty')} />
      ) : (
        <>
          <ul className="add-playlist-list">
            {playlists.data?.map((playlist) => (
              <li key={playlist.playlistId}>
                <button
                  type="button"
                  className="add-playlist-item"
                  onClick={() => void addTo(playlist.playlistId)}
                  disabled={playlist.readonly || busyId !== null}
                >
                  <ListPlus size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span className="add-playlist-name">{playlist.name}</span>
                  {playlist.readonly && (
                    <span className="add-playlist-tag">{t('playlists.readonly')}</span>
                  )}
                  {playlist.songCount !== undefined && (
                    <span className="add-playlist-count">{playlist.songCount}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn--sm add-playlist-new" onClick={() => setCreating(true)}>
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            {t('playlists.new')}
          </button>
        </>
      )}
    </Modal>
  )
}