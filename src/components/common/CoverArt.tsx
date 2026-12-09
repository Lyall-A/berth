import { useEffect, useRef, useState, type JSX } from 'react'
import { Music } from 'lucide-react'
import { coverArtUrl } from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import './CoverArt.css'

interface CoverArtProps {
  /** The `coverArt` value exactly as the API returned it. */
  coverArt?: string | null
  alt: string
  /** Rendered size in pixels (square). Ignored when `fluid` is set. */
  size?: number
  /** Fill the grid cell instead of using a fixed pixel size. */
  fluid?: boolean
  round?: boolean
  className?: string
}

/** Album/artist art loaded from the server, with a graceful placeholder. */
export function CoverArt({
  coverArt,
  alt,
  size = 160,
  fluid = false,
  round = false,
  className,
}: CoverArtProps): JSX.Element {
  const config = useAuthStore((state) => state.config)
  // Remember which cover failed; a new `coverArt` value starts fresh on its own.
  const [failedArt, setFailedArt] = useState<string | null>(null)
  const failed = coverArt != null && failedArt === coverArt

  const imageRef = useRef<HTMLImageElement>(null)
  const supportsObserver = typeof IntersectionObserver !== 'undefined'
  // Without IntersectionObserver there is no gating, so load immediately.
  const [inView, setInView] = useState(!supportsObserver)

  const classes = [
    'cover-art',
    fluid ? 'cover-art--fluid' : '',
    round ? 'cover-art--round' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  const url = config && coverArt && !failed ? coverArtUrl(config, coverArt, 512) : ''
  const dimensions = fluid ? undefined : { width: size, height: size }

  // Only request the image once the placeholder is close to the viewport,
  // so a page full of cards doesn't pull every cover at once.
  useEffect(() => {
    if (!url || !supportsObserver) return
    const node = imageRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [url, supportsObserver])

  if (!url) {
    return (
      <div className={classes} style={dimensions} aria-hidden="true">
        <Music size={Math.round(size * 0.35)} strokeWidth={1.5} />
      </div>
    )
  }

  return (
    <img
      ref={imageRef}
      className={classes}
      style={dimensions}
      src={inView ? url : undefined}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailedArt(coverArt ?? null)}
    />
  )
}