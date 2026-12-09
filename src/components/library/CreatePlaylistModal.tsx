import { useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { createPlaylist } from '../../api/navidrome'
import { Modal } from '../common/Modal'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'

interface CreatePlaylistModalProps {
  /** Songs seeded into the new playlist, in order. */
  initialSongIds?: string[]
  onClose: () => void
}

/** Dialog for creating a playlist, optionally pre-filled with songs. */
export function CreatePlaylistModal({ initialSongIds, onClose }: CreatePlaylistModalProps): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault()
    const trimmed = name.trim()
    if (!config || !trimmed || busy) return
    setBusy(true)
    try {
      await createPlaylist(config, { name: trimmed, songIds: initialSongIds })
      useUiStore.getState().notify(t('playlists.created', { name: trimmed }))
      onClose()
    } catch {
      useUiStore.getState().notify(t('common.error'), 'error')
      setBusy(false)
    }
  }

  return (
    <Modal title={t('playlists.new')} onClose={onClose}>
      <form onSubmit={(event) => void onSubmit(event)}>
        <label className="playlist-form-label" htmlFor="new-playlist-name">
          {t('playlists.name')}
        </label>
        <input
          id="new-playlist-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('playlists.namePlaceholder')}
          autoFocus
        />
        <div className="playlist-form-actions">
          <button type="button" className="btn" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn--primary" disabled={!name.trim() || busy}>
            {busy ? t('common.loading') : t('playlists.create')}
          </button>
        </div>
      </form>
    </Modal>
  )
}