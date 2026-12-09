# Berth

A web-based music player for [Navidrome](https://www.navidrome.org/), built with React, TypeScript, and Vite. It speaks the Navidrome Subsonic/OpenSubsonic API directly from the browser — no backend of its own.

Berth is deliberately understated: a dark, flat interface, no glow, no drama. Just your library and a player that gets out of the way.

## Features

**Library**

- Home page with album rows for recently added, most played, top rated, random picks, and your starred albums
- Browse albums, artists, and all songs; artist pages with top songs and album lists
- Full-text search across artists, albums, and songs
- Starred tracks and favorites (star + rating aware)
- Star rating and favorites editing that updates the server immediately

**Playback**

- Persistent player bar with queue and progress, seekable on any format the server can transcode
- Queue panel with drag-to-reorder, click-to-play, and clear
- Synced lyrics panel that highlights the current line as playback advances, with per-line click-to-seek and plain lyrics fallback; multi-language lyrics via the OpenSubsonic `songLyrics` extension when the server supports it
- Playback speed control (0.5×–2×) with optional pitch preservation
- Stream quality selection (original, MP3, or Opus at various bitrates)
- Shuffle and repeat (all / one); Last.fm now-playing events and completed scrobbles submitted automatically (scrobbles at the 50%/240 s mark)
- Media Session integration: lock-screen and OS-level playback controls

**Playlists**

- Create, rename, delete, and reorder playlists (drag rows)
- Add any track to a playlist from its context menu; remove tracks from a playlist
- Smart "play all" / "shuffle" actions on every collection

**OpenSubsonic aware**

Berth probes the server's OpenSubsonic extensions on connect and uses what it offers: structured lyrics, top songs, playback reports, and transcode-offset seeking. On a plain Subsonic server it degrades gracefully to the core API.

**Quality of life**

- Keyboard shortcuts for everything you reach for constantly
- Dark and light themes
- Localized UI (English shipped; adding another language is one JSON file in `src/i18n/locales/`)
- Optimistic UI: stars, ratings, and queue edits apply instantly and reconcile with the server

## Getting started

Requirements: Node.js `^20.19.0 || >=22.12.0` and [pnpm](https://pnpm.io/).

```sh
pnpm install
pnpm dev
```

Then open the URL Vite prints (usually `http://localhost:5173`) and sign in.

Other scripts:

```sh
pnpm build    # type-check and build to dist/
pnpm preview  # serve the production build locally
pnpm lint     # oxlint
```

## Connecting to Navidrome

1. In the Navidrome web interface, open the user menu → **Players & API keys** and create an API key (it starts with `nds_`). Alternatively you can sign in with your username and password.
2. In Berth, enter your server URL (e.g. `https://music.example.com` — a trailing `/rest` is fine, it gets stripped), your username, and the key.

Your credentials are stored only in this browser's `localStorage` (under `berth.session`); they are sent only to the server you configured. You can sign out from Settings, which clears them.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` / `→` | Seek back / forward 10 s (`Shift` for 30 s) |
| `↑` / `↓` | Volume up / down |
| `M` | Mute / unmute |
| `N` / `P` | Next / previous track |
| `S` | Toggle shuffle |
| `R` | Cycle repeat mode |
| `L` | Toggle lyrics panel |
| `Q` | Toggle queue panel |

## Project layout

```
src/
  api/          Subsonic/OpenSubsonic client, endpoint wrappers, extension probing, types
  audio/        <audio> engine wrapper (playback, seeking, prefetch, speed)
  components/   UI building blocks (common/), app shell (layout/), library views, player
  hooks/        useAsync, useKeyboardShortcuts, useMediaSession
  i18n/         i18next setup and locales (English)
  pages/        Route components (home, albums, artists, songs, search, playlists, settings, …)
  stores/       Zustand stores: auth, player, settings, ui (all persisted where it matters)
  utils/        Formatting, error description, shuffle helpers
  styles/       Global design tokens and base styles
```

State management is intentionally flat: one Zustand store per concern, with settings and auth persisted to `localStorage` and ephemeral UI state (panels, modals) kept in `ui`.

## Tech stack

- [Vite](https://vite.dev/) + [React 19](https://react.dev/) + TypeScript (strict)
- [react-router-dom](https://reactrouter.com/) (hash routing, so the build works from any static host)
- [Zustand](https://zustand.docs.pmnd.rs/) for state
- [i18next](https://www.i18next.com/) / react-i18next for localization
- [lucide-react](https://lucide.dev/) for icons
- [oxlint](https://oxlint.rs/) for linting; plain CSS with custom properties for styling (no CSS framework)