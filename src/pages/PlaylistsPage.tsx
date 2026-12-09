import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { MoreVertical, Plus, Trash2 } from 'lucide-react'
import { deletePlaylist, getPlaylists } from '../api/navidrome'
import type { Playlist } from '../api/types'
import { CoverArt } from '../components/common/CoverArt'
import { Modal } from '../components/common/Modal'
import { Menu } from '../components/common/Menu'
import { Empty, ErrorState, Loading } from '../components/common/States'
import { CreatePlaylistModal } from '../components/library/CreatePlaylistModal'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import { formatDuration } from '../utils/format'
import './PlaylistsPage.css'

/** Grid of the user's playlists with create and delete actions. */
export function PlaylistsPage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)
  const notify = useUiStore((state) => state.notify)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Playlist | null>(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, error, reload } = useAsync(async () => {
    if (!config) throw new Error('No server configured')
    return getPlaylists(config)
  }, [config])

  async function confirmDelete(): Promise<void> {
    if (!config || !deleting || busy) return
    setBusy(true)
    try {
      await deletePlaylist(config, deleting.playlistId)
      notify(t('playlists.deleted'))
      setDeleting(null)
      reload()
    } catch {
      notify(t('common.error'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page playlists-page">
      <header className="page-header">
        <h1 className="page-title">{t('playlists.title')}</h1>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setCreating(true)}
        >
          <Plus size={15} strokeWidth={2} aria-hidden="true" />
          {t('playlists.new')}
        </button>
      </header>

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && data.length === 0 && <Empty message={t('playlists.empty')} />}

      {data && data.length > 0 && (
        <div className="card-grid">
          {data.map((playlist) => (
            <article className="playlist-card card" key={playlist.playlistId}>
              <Link
                to={`/playlist/${playlist.playlistId}`}
                className="playlist-card-main"
              >
                <CoverArt
                  coverArt={playlist.coverArt}
                  alt={playlist.name}
                  fluid
                />
                <span className="playlist-card-name" title={playlist.name}>
                  {playlist.name}
                </span>
                {playlist.songCount !== undefined && (
                  <span className="playlist-card-meta">
                    {t('playlists.tracksDuration', {
                      tracks: t('common.track', { count: playlist.songCount }),
                      duration: formatDuration(playlist.duration ?? 0, t),
                    })}
                  </span>
                )}
                {(playlist.readonly || playlist.public) && (
                  <span className="playlist-card-badges">
                    {playlist.readonly && (
                      <span className="badge">{t('playlists.readonly')}</span>
                    )}
                    {playlist.public && (
                      <span className="badge">{t('playlists.public')}</span>
                    )}
                  </span>
                )}
              </Link>
              <div className="playlist-card-menu">
                <Menu
                  trigger={<MoreVertical size={16} aria-hidden="true" />}
                  ariaLabel={playlist.name}
                  items={[
                    {
                      label: t('common.delete'),
                      icon: <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />,
                      danger: true,
                      onSelect: () => setDeleting(playlist),
                    },
                  ]}
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {creating && (
        <CreatePlaylistModal onClose={() => { setCreating(false); reload() }} />
      )}

      {deleting && (
        <Modal
          title={t('common.delete')}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button
                type="button"
                className="btn"
                onClick={() => setDeleting(null)}
                disabled={busy}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => void confirmDelete()}
                disabled={busy}
              >
                {t('common.delete')}
              </button>
            </>
          }
        >
          <p className="muted">
            {t('playlists.deleteConfirm', { name: deleting.name })}
          </p>
        </Modal>
      )}
    </div>
  )
}