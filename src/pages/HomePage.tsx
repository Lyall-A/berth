import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { getAlbumList2, getStarred2 } from '../api/navidrome'
import type { Album } from '../api/types'
import { AlbumCard } from '../components/library/AlbumCard'
import { SectionRow } from '../components/library/SectionRow'
import { ErrorState, Loading } from '../components/common/States'
import { useAsync } from '../hooks/useAsync'
import { useAuthStore } from '../stores/auth'
import './HomePage.css'

const SECTION_SIZE = 24

interface HomeData {
  recentlyAdded: Album[]
  mostPlayed: Album[]
  topRated: Album[]
  randomMix: Album[]
  fromFavorites: Album[]
}

export function HomePage(): JSX.Element {
  const { t } = useTranslation()
  const config = useAuthStore((state) => state.config)

  const { data, loading, error, reload } = useAsync<HomeData>(async () => {
    if (!config) throw new Error('No server configured')
    const [recentlyAdded, mostPlayed, topRated, randomMix, starred] = await Promise.all([
      getAlbumList2(config, 'newest', 0, SECTION_SIZE),
      getAlbumList2(config, 'frequent', 0, SECTION_SIZE),
      getAlbumList2(config, 'highest', 0, SECTION_SIZE),
      getAlbumList2(config, 'random', 0, SECTION_SIZE),
      getStarred2(config),
    ])
    return {
      recentlyAdded,
      mostPlayed,
      topRated,
      randomMix,
      fromFavorites: starred.albums,
    }
  }, [config])

  if (loading && !data) return <Loading />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <Loading />

  const sections = [
    { title: t('home.recentlyAdded'), albums: data.recentlyAdded },
    { title: t('home.mostPlayed'), albums: data.mostPlayed },
    { title: t('home.topRated'), albums: data.topRated },
    { title: t('home.randomMix'), albums: data.randomMix },
    { title: t('home.fromFavorites'), albums: data.fromFavorites },
  ].filter((section) => section.albums.length > 0)

  return (
    <div className="page home-page">
      <header className="page-header">
        <h1 className="page-title">{t('home.greeting')}</h1>
        <p className="page-subtitle">{t('app.tagline')}</p>
      </header>
      {sections.map(({ title, albums }) => (
        <SectionRow key={title} title={title}>
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </SectionRow>
      ))}
    </div>
  )
}