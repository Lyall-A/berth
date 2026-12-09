import { create } from 'zustand'

export interface Toast {
  id: number
  message: string
  kind: 'info' | 'error'
}

interface UiState {
  lyricsOpen: boolean
  queueOpen: boolean
  toast: Toast | null
  setLyricsOpen: (open: boolean) => void
  toggleLyrics: () => void
  setQueueOpen: (open: boolean) => void
  toggleQueue: () => void
  notify: (message: string, kind?: 'info' | 'error') => void
  dismissToast: () => void
}

let nextToastId = 1

export const useUiStore = create<UiState>()((set, get) => ({
  lyricsOpen: false,
  queueOpen: false,
  toast: null,

  // The two right-hand panels share one slot, so opening one closes the other.
  setLyricsOpen: (lyricsOpen) => set({ lyricsOpen, queueOpen: lyricsOpen ? false : get().queueOpen }),
  toggleLyrics: () => {
    const open = !get().lyricsOpen
    set({ lyricsOpen: open, queueOpen: open ? false : get().queueOpen })
  },
  setQueueOpen: (queueOpen) => set({ queueOpen, lyricsOpen: queueOpen ? false : get().lyricsOpen }),
  toggleQueue: () => {
    const open = !get().queueOpen
    set({ queueOpen: open, lyricsOpen: open ? false : get().lyricsOpen })
  },

  notify: (message, kind = 'info') => set({ toast: { id: nextToastId++, message, kind } }),
  dismissToast: () => set({ toast: null }),
}))