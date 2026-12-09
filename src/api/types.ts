/**
 * Entity types for the Subsonic/OpenSubsonic API as implemented by Navidrome.
 * Field names follow the API spec; optional fields may be absent because
 * Navidrome omits empty values.
 */

/** Normalised connection details for a Navidrome server. */
export interface ServerConfig {
  /** Origin without trailing slash, e.g. `https://music.example.com`. */
  baseUrl: string
  username: string
  /** Preferred auth method: an `nds_…` key from Players & API keys. */
  apiKey?: string
  /** Fallback auth method: plaintext password. */
  password?: string
}

export interface Album {
  id: string
  name: string
  artist?: string
  artistId?: string
  coverArt?: string
  songCount?: number
  /** Total duration in seconds. */
  duration?: number
  year?: number
  genre?: string
  playCount?: number
  played?: boolean
  starred?: string | null
  userRating?: number | null
  sortName?: string
  displayArtist?: string
  genres?: string[]
  firstPlayed?: string
  lastPlayed?: string
  releaseDate?: string
  averageRating?: number
  comment?: string
  musicBrainzId?: string
}

export interface Artist {
  id: string
  name: string
  coverArt?: string
  albumCount?: number
  sortName?: string
  roles?: string[]
  averageRating?: number
  userRating?: number | null
  starred?: string | null
  musicBrainzId?: string
}

export interface Song {
  id: string
  parent?: string
  title: string
  album?: string
  artist?: string
  albumId?: string
  coverArt?: string
  /** Duration in seconds. */
  duration?: number
  track?: number
  discNumber?: number
  year?: number
  genre?: string
  size?: number
  bitRate?: number
  format?: string
  contentType?: string
  playCount?: number
  played?: boolean
  starred?: string | null
  userRating?: number | null
  sortName?: string
  discSubtitle?: string
  displayArtist?: string
  displayAlbum?: string
  explicitStatus?: string
  moods?: string[]
  genres?: string[]
  isrc?: string
  musicBrainzId?: string
  comment?: string
  channelCount?: number
  samplingRate?: number
  bitDepth?: number
  bpm?: number
}

export interface Playlist {
  playlistId: string
  name: string
  owner?: string
  public?: boolean
  songCount?: number
  /** Total duration in seconds. */
  duration?: number
  coverArt?: string
  comment?: string
  changed?: string
  readonly?: boolean
}

export interface SearchResult {
  artists: Artist[]
  albums: Album[]
  songs: Song[]
}

/** Server identification returned by `ping` / `getLicense`. */
export interface ServerInfo {
  type?: string
  serverVersion?: string
  version?: string
  openSubsonic?: boolean
}

export interface LyricsLine {
  /** Start offset in milliseconds (synced lyrics only). */
  start?: number
  value: string
}

export interface StructuredLyrics {
  /** ISO 639 language code; `und`/`xxx` means unspecified. */
  lang?: string
  /** `main`, `translation` or `pronunciation` (enhanced lyrics). */
  kind?: string
  synced?: boolean
  /** Global offset in milliseconds. */
  offset?: number
  line?: LyricsLine[]
  displayArtist?: string
  displayTitle?: string
}

/** Envelope shared by every API response. */
export interface SubsonicResponse {
  status: 'ok' | 'failed'
  version?: string
  type?: string
  serverVersion?: string
  openSubsonic?: boolean
  error?: { code: number; message?: string }
  [key: string]: unknown
}

/** `getAlbumList2` list types supported by Navidrome. */
export type AlbumListType =
  | 'newest'
  | 'highest'
  | 'frequent'
  | 'recent'
  | 'random'
  | 'alphabetical'

/** Streaming quality preference; maps to `stream` request parameters. */
export type QualitySetting =
  | { readonly id: 'original' }
  | { readonly id: 'mp3'; readonly bitrate: number }
  | { readonly id: 'opus'; readonly bitrate: number }