import { listOf, request } from './client'
import type { ServerConfig } from './types'

/** OpenSubsonic extensions relevant to this client. */
export interface ServerExtensions {
  /** `getLyricsBySongId` with synced-lyric support. */
  songLyrics: boolean
  /** `getTopSongs` accepts an artist `id` parameter. */
  topSongsByArtistId: boolean
  /** `reportPlayback` for play reporting. */
  playbackReport: boolean
  /** `timeOffset` on `stream` for seeking transcoded audio. */
  transcodeOffset: boolean
  /** API-key authentication. */
  apiKeyAuthentication: boolean
}

const NONE: ServerExtensions = {
  songLyrics: false,
  topSongsByArtistId: false,
  playbackReport: false,
  transcodeOffset: false,
  apiKeyAuthentication: false,
}

interface ExtensionEntry {
  name?: string
  versions?: number[]
}

let cached: ServerExtensions | null = null

/**
 * Query `getOpenSubsonicExtensions` (no credentials required) and cache the
 * result. Falls back to an empty extension set when the server is unknown.
 */
export async function loadExtensions(config: ServerConfig): Promise<ServerExtensions> {
  try {
    const root = await request(config, 'getOpenSubsonicExtensions')
    const entries = listOf<ExtensionEntry>(root.extensions, 'extension')
    const names = new Set(entries.map((entry) => entry.name))
    cached = {
      songLyrics: names.has('songLyrics'),
      topSongsByArtistId: names.has('topSongsByArtistId'),
      playbackReport: names.has('playbackReport'),
      transcodeOffset: names.has('transcodeOffset'),
      apiKeyAuthentication: names.has('apiKeyAuthentication'),
    }
  } catch {
    cached = NONE
  }
  return cached
}

export function getExtensions(): ServerExtensions {
  return cached ?? NONE
}

export function resetExtensions(): void {
  cached = null
}