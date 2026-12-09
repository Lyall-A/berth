import { useState, type JSX, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { setRating } from '../../api/navidrome'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'
import './RatingStars.css'

interface RatingStarsProps {
  id: string
  rating: number | null | undefined
  /** Called optimistically; the parent keeps the value on success. */
  onChange: (rating: number) => void
  size?: number
}

/** 1–5 star user rating (`setRating`). Clicking the current value clears it. */
export function RatingStars({ id, rating, onChange, size = 16 }: RatingStarsProps): JSX.Element {
  const config = useAuthStore((state) => state.config)
  const { t } = useTranslation()
  const [hovered, setHovered] = useState<number | null>(null)

  const current = rating ?? 0
  const shown = hovered ?? current

  async function select(stars: number): Promise<void> {
    if (!config) return
    const next = stars === current ? 0 : stars
    onChange(next)
    try {
      await setRating(config, id, next)
    } catch {
      onChange(current)
      useUiStore.getState().notify(t('common.error'), 'error')
    }
  }

  return (
    <div
      className="rating-stars"
      role="group"
      aria-label={t('common.rate')}
      onMouseLeave={() => setHovered(null)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={star <= shown ? 'rating-star rating-star--on' : 'rating-star'}
          onClick={(event: MouseEvent) => {
            event.stopPropagation()
            void select(star)
          }}
          onMouseEnter={() => setHovered(star)}
          aria-label={`${t('common.rate')}: ${star}`}
        >
          <Star
            size={size}
            strokeWidth={star <= shown ? 0 : 1.5}
            fill={star <= shown ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  )
}