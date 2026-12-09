import { useState, type JSX } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Anchor,
  CircleUserRound,
  Disc3,
  Heart,
  Home,
  ListMusic,
  ListPlus,
  LogOut,
  type LucideIcon,
  Mic2,
  Search,
  Settings,
} from 'lucide-react'
import { Modal } from '../common/Modal'
import { useAuthStore } from '../../stores/auth'
import { usePlayerStore } from '../../stores/player'
import './Sidebar.css'

interface NavItem {
  to: string
  labelKey: string
  icon: LucideIcon
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home, end: true },
  { to: '/albums', labelKey: 'nav.albums', icon: Disc3 },
  { to: '/artists', labelKey: 'nav.artists', icon: Mic2 },
  { to: '/songs', labelKey: 'nav.songs', icon: ListMusic },
  { to: '/playlists', labelKey: 'nav.playlists', icon: ListPlus },
  { to: '/favorites', labelKey: 'nav.favorites', icon: Heart },
  { to: '/search', labelKey: 'nav.search', icon: Search },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
]

export function Sidebar(): JSX.Element {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const username = useAuthStore((state) => state.config?.username)
  const [confirmLogout, setConfirmLogout] = useState(false)

  function logout(): void {
    usePlayerStore.getState().clearQueue()
    useAuthStore.getState().disconnect()
    setConfirmLogout(false)
    navigate('/login')
  }

  return (
    <nav className="sidebar" aria-label={t('app.name')}>
      <div className="sidebar-brand">
        <Anchor size={22} strokeWidth={1.75} aria-hidden="true" />
        <span className="sidebar-brand-name">{t('app.name')}</span>
      </div>

      <ul className="sidebar-nav">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'sidebar-link sidebar-link--active' : 'sidebar-link')}>
              <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
              <span>{t(labelKey)}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        {username && (
          <span className="sidebar-user" title={t('settings.signedInAs', { username })}>
            <CircleUserRound size={19} strokeWidth={1.75} aria-hidden="true" />
            <span className="sidebar-user-name">{username}</span>
          </span>
        )}
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => setConfirmLogout(true)}
          aria-label={t('common.logout')}
          title={t('common.logout')}
        >
          <LogOut size={18} strokeWidth={1.75} />
        </button>
      </div>

      {confirmLogout && (
        <Modal
          title={t('common.logout')}
          onClose={() => setConfirmLogout(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirmLogout(false)}>
                {t('common.cancel')}
              </button>
              <button type="button" className="btn btn--danger" onClick={logout}>
                {t('common.logout')}
              </button>
            </>
          }
        >
          <p className="muted">{t('settings.logoutConfirm')}</p>
        </Modal>
      )}
    </nav>
  )
}