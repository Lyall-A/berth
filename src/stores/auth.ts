import { create } from 'zustand'
import { ApiError, normalizeBaseUrl } from '../api/client'
import { loadExtensions, resetExtensions } from '../api/extensions'
import { ping } from '../api/navidrome'
import type { ServerConfig, ServerInfo } from '../api/types'

export type AuthStatus = 'initial' | 'connecting' | 'authenticated' | 'unauthenticated'

interface AuthState {
  config: ServerConfig | null
  status: AuthStatus
  serverInfo: ServerInfo | null
  lastError: ApiError | null
  /** Validate credentials and remember the session. Returns the error, if any. */
  connect: (input: {
    baseUrl: string
    username: string
    apiKey?: string
    password?: string
  }) => Promise<ApiError | null>
  /** Reconnect from a previously saved session, if one exists. */
  restore: () => Promise<void>
  disconnect: () => void
}

const STORAGE_KEY = 'berth.session'

function saveSession(config: ServerConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* storage unavailable — session just won't persist */
  }
}

function readSession(): ServerConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ServerConfig>
    if (typeof parsed.baseUrl !== 'string' || typeof parsed.username !== 'string') return null
    if (!parsed.apiKey && !parsed.password) return null
    return parsed as ServerConfig
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState>()((set) => ({
  config: null,
  status: 'initial',
  serverInfo: null,
  lastError: null,

  connect: async (input) => {
    const baseUrl = normalizeBaseUrl(input.baseUrl)
    if (!baseUrl) {
      const error = new ApiError('Invalid server URL', 0, 'api')
      set({ status: 'unauthenticated', lastError: error })
      return error
    }
    const username = input.username.trim()
    if (!username || (!input.apiKey && !input.password)) {
      const error = new ApiError('Missing credentials', 0, 'api')
      set({ status: 'unauthenticated', lastError: error })
      return error
    }

    const config: ServerConfig = {
      baseUrl,
      username,
      ...(input.apiKey ? { apiKey: input.apiKey } : { password: input.password }),
    }
    set({ status: 'connecting', lastError: null })

    try {
      const serverInfo = await ping(config)
      await loadExtensions(config)
      saveSession(config)
      set({ config, status: 'authenticated', serverInfo, lastError: null })
      return null
    } catch (cause) {
      const error =
        cause instanceof ApiError ? cause : new ApiError('Network error', 0, 'network')
      set({ config: null, status: 'unauthenticated', serverInfo: null, lastError: error })
      return error
    }
  },

  restore: async () => {
    const saved = readSession()
    if (!saved) {
      set({ status: 'unauthenticated' })
      return
    }
    // `connect` re-validates the saved session against the server.
    await useAuthStore.getState().connect(saved)
  },

  disconnect: () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    resetExtensions()
    set({ config: null, status: 'initial', serverInfo: null, lastError: null })
  },
}))