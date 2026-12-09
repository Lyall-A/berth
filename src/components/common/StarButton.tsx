import { useState, type JSX, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { star, unstar } from '../../api/navidrome'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'
import './StarButton.css'

interface StarButtonProps {
  id: string
  starred: boolean
  /** Called after a successful toggle so parents can update optimistically. */
  onChange: (starred: boolean) => void
  size?: number
}

/** Favorite toggle wired to `star`/`unstar`. */
export function StarButton({ id, starred, onChange, size = 18 }: StarButtonProps): JSX.Element {
  const config = useAuthStore((state) => state.config)
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)

  async function onClick(event: MouseEvent): Promise<void> {
    // Keep star clicks from also triggering the row's play action.
    event.stopPropagation()
    event.preventDefault()
    if (!config || busy) return
    setBusy(true)
    try {
      if (starred) {
        await unstar(config, id)
        onChange(false)
        useUiStore.getState().notify(t('favorites.unstarred'))
      } else {
        await star(config, id)
        onChange(true)
        useUiStore.getState().notify(t('favorites.starred'))
      }
    } catch {
      useUiStore.getState().notify(t('common.error'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={starred ? 'star-button star-button--on' : 'star-button'}
      onClick={(event) => void onClick(event)}
      aria-label={starred ? t('common.unstar') : t('common.star')}
      aria-pressed={starred}
      title={starred ? t('common.unstar') : t('common.star')}
    >
      <Star size={size} strokeWidth={starred ? 0 : 1.5} fill={starred ? 'currentColor' : 'none'} />
    </button>
  )
}