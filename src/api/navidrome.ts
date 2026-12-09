import { listOf, request } from './client'
import type {
  Album,
  AlbumListType,
  Artist,
  Playlist,
  SearchResult,
  ServerConfig,
  ServerInfo,
  Song,
  StructuredLyrics,
} from './types'

/** Verify connectivity and credentials; returns server identification. */
export async function ping(config: ServerConfig): Promise<ServerInfo> {
  const root = await request(config, 'ping')
  return {
    type: root.type,
    serverVersion: root.serverVersion,
    version: root.version,
    openSubsonic: root.openSubsonic,
  }
}

/** Album lists (`getAlbumList2`). `offset`/`size` support paging. */
export async function getAlbumList2(
  config: ServerConfig,
  type: AlbumListType,
  offset: number,
  size: number,
): Promise<Album[]> {
  const root = await request(config, 'getAlbumList2', { type, offset, size })
  return listOf<Album>(root.albumList2, 'album')
}

/** Random songs (`getRandomSongs`), up to 500. */
export async function getRandomSongs(config: ServerConfig, size: number): Promise<Song[]> {
  const root = await request(config, 'getRandomSongs', { size })
  return listOf<Song>(root.randomSongs, 'song')
}

/** All album artists, flattened out of the alphabetical index. */
export async function getArtists(config: ServerConfig): Promise<Artist[]> {
  const root = await request(config, 'getArtists')
  const indexes = listOf<{ name?: string; artist?: unknown }>(root.artists, 'index')
  return indexes.flatMap((index) => listOf<Artist>(index, 'artist'))
}

export interface ArtistDetails {
  artist: Artist
  albums: Album[]
}

/** Artist details plus their albums (`getArtist`). */
export async function getArtist(config: ServerConfig, id: string): Promise<ArtistDetails> {
  const root = await request(config, 'getArtist', { id })
  const artist = (root.artist ?? {}) as Artist
  return { artist, albums: listOf<Album>(root.artist, 'album') }
}

export interface AlbumDetails {
  album: Album
  songs: Song[]
}

/** Album details plus its tracks (`getAlbum`). */
export async function getAlbum(config: ServerConfig, id: string): Promise<AlbumDetails> {
  const root = await request(config, 'getAlbum', { id })
  const album = (root.album ?? {}) as Album
  return { album, songs: listOf<Song>(root.album, 'song') }
}

export async function getSong(config: ServerConfig, id: string): Promise<Song> {
  const root = await request(config, 'getSong', { id })
  return root.song as Song
}

export interface SearchOptions {
  query: string
  artistCount?: number
  albumCount?: number
  songCount?: number
  songOffset?: number
}

/**
 * Full-text search (`search3`). An empty query with paging returns the whole
 * library, which is how the Songs page loads every track.
 */
export async function search3(config: ServerConfig, options: SearchOptions): Promise<SearchResult> {
  const root = await request(config, 'search3', {
    query: options.query,
    artistCount: options.artistCount ?? 0,
    albumCount: options.albumCount ?? 0,
    songCount: options.songCount ?? 0,
    songOffset: options.songOffset,
  })
  const result = (root.searchResult3 ?? {}) as Record<string, unknown>
  return {
    artists: listOf<Artist>(result, 'artist'),
    albums: listOf<Album>(result, 'album'),
    songs: listOf<Song>(result, 'song'),
  }
}

export interface StarredItems {
  artists: Artist[]
  albums: Album[]
  songs: Song[]
}

/** Starred songs, albums and artists (`getStarred2`). */
export async function getStarred2(config: ServerConfig): Promise<StarredItems> {
  const root = await request(config, 'getStarred2')
  const result = (root.starred2 ?? {}) as Record<string, unknown>
  return {
    artists: listOf<Artist>(result, 'artist'),
    albums: listOf<Album>(result, 'album'),
    songs: listOf<Song>(result, 'song'),
  }
}

export async function star(config: ServerConfig, id: string): Promise<void> {
  await request(config, 'star', { id })
}

export async function unstar(config: ServerConfig, id: string): Promise<void> {
  await request(config, 'unstar', { id })
}

/** Set a 1–5 star user rating on a song, album, artist or playlist. */
export async function setRating(config: ServerConfig, id: string, rating: number): Promise<void> {
  await request(config, 'setRating', { id, rating })
}

export async function getPlaylists(config: ServerConfig): Promise<Playlist[]> {
  const root = await request(config, 'getPlaylists')
  return listOf<Playlist & { id?: string }>(root.playlists, 'playlist').map((playlist) => ({
    ...playlist,
    // Older servers report the identifier as `id`.
    playlistId: playlist.playlistId ?? playlist.id ?? '',
  }))
}

export interface PlaylistDetails {
  playlist: Playlist
  songs: Song[]
}

/** Playlist metadata plus its tracks (`getPlaylist`). */
export async function getPlaylist(config: ServerConfig, id: string): Promise<PlaylistDetails> {
  const root = await request(config, 'getPlaylist', { id })
  const playlist = (root.playlist ?? {}) as Playlist
  const songs =
    listOf<Song>(root.entry, 'entry').length > 0
      ? listOf<Song>(root.entry, 'entry')
      : listOf<Song>(root.playlist, 'entry')
  return { playlist, songs }
}

export interface CreatePlaylistOptions {
  name: string
  songIds?: string[]
  /** When given, replaces every song in that playlist (rename is ignored). */
  playlistId?: string
}

/** Create a playlist, or replace the songs of an existing one. */
export async function createPlaylist(
  config: ServerConfig,
  options: CreatePlaylistOptions,
): Promise<void> {
  await request(config, 'createPlaylist', {
    name: options.name,
    playlistId: options.playlistId,
    songId: options.songIds,
  })
}

export interface UpdatePlaylistOptions {
  songIdsToAdd?: string[]
  /** Zero-based indices of songs to remove. */
  songIndicesToRemove?: number[]
}

/** Add and/or remove songs in a playlist (`updatePlaylist`). */
export async function updatePlaylist(
  config: ServerConfig,
  playlistId: string,
  options: UpdatePlaylistOptions,
): Promise<void> {
  await request(config, 'updatePlaylist', {
    playlistId,
    songIdToAdd: options.songIdsToAdd,
    songIndexToRemove: options.songIndicesToRemove,
  })
}

export async function deletePlaylist(config: ServerConfig, id: string): Promise<void> {
  await request(config, 'deletePlaylist', { id })
}

/** Synced/unsynced lyrics for a song (`getLyricsBySongId`, songLyrics ext). */
export async function getLyricsBySongId(
  config: ServerConfig,
  id: string,
): Promise<StructuredLyrics[]> {
  const root = await request(config, 'getLyricsBySongId', { id })
  return listOf<StructuredLyrics>(root.lyricsList, 'structuredLyrics')
}

/** Plain lyrics lookup by artist/title (core `getLyrics` fallback). */
export async function getLyrics(
  config: ServerConfig,
  artist: string,
  title: string,
): Promise<string> {
  const root = await request(config, 'getLyrics', { artist, title })
  const lyrics = root.lyrics
  if (typeof lyrics === 'string') return lyrics
  if (lyrics && typeof lyrics === 'object') {
    const value = (lyrics as { value?: unknown }).value
    if (typeof value === 'string') return value
  }
  return ''
}

/** Songs similar to the given one (`getSimilarSongs2`). */
export async function getSimilarSongs2(
  config: ServerConfig,
  id: string,
  count: number,
): Promise<Song[]> {
  const root = await request(config, 'getSimilarSongs2', { id, count })
  const container = root.similarSongs2 ?? root.similarSongs
  return listOf<Song>(container, 'song')
}

/** Popular tracks for an artist (`getTopSongs`). */
export async function getTopSongs(
  config: ServerConfig,
  artistName: string,
  count: number,
  artistId?: string,
): Promise<Song[]> {
  const root = await request(config, 'getTopSongs', {
    artist: artistName,
    count,
    id: artistId,
  })
  return listOf<Song>(root.topSongs, 'song')
}

/** Register a completed play (`scrobble`). */
export async function scrobble(config: ServerConfig, id: string): Promise<void> {
  await request(config, 'scrobble', { id, submission: true })
}

/**
 * Notify the server a track has started playing (`scrobble` with
 * `submission: false`), which scrobbler integrations forward as a
 * Last.fm "now playing" event.
 */
export async function notifyNowPlaying(config: ServerConfig, id: string): Promise<void> {
  await request(config, 'scrobble', { id, submission: false })
}