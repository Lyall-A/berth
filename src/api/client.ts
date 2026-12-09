import type { QualitySetting, ServerConfig, SubsonicResponse } from './types'

/** Subsonic API version Navidrome implements. */
export const API_VERSION = '1.16.1'

/**
 * Fixed client name so Navidrome recognises this player across sessions
 * (players are keyed by `c`, username and User-Agent).
 */
export const CLIENT_NAME = 'berth'

export type ApiErrorKind = 'network' | 'auth' | 'api'

export class ApiError extends Error {
  readonly code: number
  readonly kind: ApiErrorKind

  constructor(message: string, code: number, kind: ApiErrorKind) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.kind = kind
  }
}

/**
 * Normalise user input into a clean origin: adds a scheme when missing and
 * strips trailing slashes and any trailing `/rest` segment.
 */
export function normalizeBaseUrl(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`
  try {
    const url = new URL(withScheme)
    let pathname = url.pathname.replace(/\/+$/, '')
    if (pathname.endsWith('/rest')) {
      pathname = pathname.slice(0, -'/rest'.length)
    }
    url.pathname = pathname
    return url.toString().replace(/\/+$/, '')
  } catch {
    return ''
  }
}

type ParamValue = string | number | boolean | undefined | ParamValue[]

function buildParams(config: ServerConfig, extra: Record<string, ParamValue>): URLSearchParams {
  const params = new URLSearchParams()
  params.set('v', API_VERSION)
  params.set('c', CLIENT_NAME)
  params.set('f', 'json')
  params.set('u', config.username)
  if (config.apiKey) {
    params.set('apiKey', config.apiKey)
  } else if (config.password) {
    params.set('p', config.password)
  }
  for (const [key, value] of Object.entries(extra)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined) params.append(key, String(item))
      }
    } else {
      params.set(key, String(value))
    }
  }
  return params
}

/**
 * Perform one API call and return the unwrapped `subsonic-response` object.
 * Throws {@link ApiError} for network, HTTP-level and Subsonic-level failures.
 */
export async function request(
  config: ServerConfig,
  endpoint: string,
  extra: Record<string, ParamValue> = {},
): Promise<SubsonicResponse> {
  const url = `${config.baseUrl}/rest/${endpoint}?${buildParams(config, extra)}`

  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new ApiError('Network error', 0, 'network')
  }

  if (!response.ok) {
    const kind: ApiErrorKind = response.status === 401 ? 'auth' : 'api'
    throw new ApiError(`HTTP ${response.status}`, response.status, kind)
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new ApiError('Malformed response', 0, 'api')
  }

  const root = (body as { 'subsonic-response'?: SubsonicResponse })['subsonic-response']
  if (!root || typeof root !== 'object') {
    throw new ApiError('Malformed response', 0, 'api')
  }
  if (root.status !== 'ok' || root.error) {
    const code = root.error?.code ?? 0
    const kind: ApiErrorKind = code === 40 || code === 43 || code === 44 ? 'auth' : 'api'
    throw new ApiError(root.error?.message ?? 'Request failed', code, kind)
  }
  return root
}

/**
 * Extract a list of entities from a response field, tolerating the shapes
 * Subsonic servers use: a bare array, an object wrapping the array under a
 * child key (`{ album: [...] }`), or a single object.
 */
export function listOf<T>(value: unknown, ...keys: string[]): T[] {
  if (Array.isArray(value)) return value as T[]
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of keys) {
      const inner = record[key]
      if (Array.isArray(inner)) return inner as T[]
      if (inner && typeof inner === 'object') return [inner as T]
    }
  }
  return []
}

/**
 * Direct stream URL for a song, honouring the quality preference.
 * `timeOffset` (seconds) starts a transcoded stream part-way through.
 */
export function streamUrl(
  config: ServerConfig,
  songId: string,
  quality: QualitySetting,
  timeOffset?: number,
): string {
  const extra: Record<string, ParamValue> = { id: songId }
  if (quality.id === 'mp3') {
    extra.format = 'mp3'
    extra.maxBitRate = quality.bitrate
  } else if (quality.id === 'opus') {
    extra.format = 'opus'
    extra.maxBitRate = quality.bitrate
  }
  if (timeOffset && timeOffset > 0) extra.timeOffset = Math.floor(timeOffset)
  return `${config.baseUrl}/rest/stream?${buildParams(config, extra)}`
}

/**
 * Cover-art URL. The `coverArt` value must be passed through exactly as the
 * API returned it — never derived from an item id.
 */
export function coverArtUrl(config: ServerConfig, coverArt: string, size: number): string {
  const params = buildParams(config, { id: coverArt, size })
  return `${config.baseUrl}/rest/getCoverArt?${params}`
}