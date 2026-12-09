import { type JSX } from 'react'
import { Link } from 'react-router-dom'
import type { Album } from '../../api/types'
import { CoverArt } from '../common/CoverArt'
import './AlbumCard.css'

interface AlbumCardProps {
  album: Album
}

/** Square album tile linking to the album page. */
export function AlbumCard({ album }: AlbumCardProps): JSX.Element {
  return (
    <Link to={`/album/${album.id}`} className="album-card">
      <CoverArt coverArt={album.coverArt} alt={album.name} fluid />
      <span className="album-card-name" title={album.name}>
        {album.name}
      </span>
      {album.artist && (
        <span className="album-card-artist" title={album.artist}>
          {album.artist}
        </span>
      )}
    </Link>
  )
}