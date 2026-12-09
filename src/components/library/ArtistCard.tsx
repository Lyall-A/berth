import { type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Artist } from '../../api/types'
import { CoverArt } from '../common/CoverArt'
import './ArtistCard.css'

interface ArtistCardProps {
  artist: Artist
}

/** Round artist tile linking to the artist page. */
export function ArtistCard({ artist }: ArtistCardProps): JSX.Element {
  const { t } = useTranslation()
  return (
    <Link to={`/artist/${artist.id}`} className="artist-card">
      <CoverArt coverArt={artist.coverArt} alt={artist.name} fluid round />
      <span className="artist-card-name" title={artist.name}>
        {artist.name}
      </span>
      {artist.albumCount !== undefined && (
        <span className="artist-card-meta">
          {t('artists.albumsCount', { count: artist.albumCount })}
        </span>
      )}
    </Link>
  )
}