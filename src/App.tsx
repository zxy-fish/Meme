import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ensureSeedData } from '@/lib/repo'
import { syncNow } from '@/lib/sync/github'
import { LibraryPage } from '@/pages/LibraryPage'
import { useSettings } from '@/store/settings'

const NotesPage = lazy(() => import('@/pages/NotesPage').then((m) => ({ default: m.NotesPage })))
const MediaDetailPage = lazy(() =>
  import('@/pages/MediaDetailPage').then((m) => ({ default: m.MediaDetailPage })),
)
const BookmarksPage = lazy(() =>
  import('@/pages/BookmarksPage').then((m) => ({ default: m.BookmarksPage })),
)
const BooksPage = lazy(() => import('@/pages/BooksPage').then((m) => ({ default: m.BooksPage })))
const ReaderPage = lazy(() =>
  import('@/pages/ReaderPage').then((m) => ({ default: m.ReaderPage })),
)
const StatsPage = lazy(() => import('@/pages/StatsPage').then((m) => ({ default: m.StatsPage })))
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-accent" />
    </div>
  )
}

function useTheme() {
  const theme = useSettings((state) => state.theme)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme
      document.documentElement.dataset.theme = resolved
      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', resolved === 'light' ? '#f5f2ea' : '#0b0c0f')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function useAutoSync(ready: boolean) {
  const sync = useSettings((state) => state.sync)

  useEffect(() => {
    if (!ready || !sync.enabled || !sync.token.trim()) return
    let active = true
    let running = false

    const run = async () => {
      if (!active || running || document.visibilityState === 'hidden') return
      running = true
      try {
        await syncNow(sync)
        window.dispatchEvent(new Event('meme:synced'))
      } catch (error) {
        console.warn('[meme] auto sync failed', error)
      } finally {
        running = false
      }
    }

    const first = window.setTimeout(run, 2500)
    const interval = window.setInterval(run, 5 * 60 * 1000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      active = false
      window.clearTimeout(first)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ready, sync])
}

export default function App() {
  const [ready, setReady] = useState(false)
  useTheme()
  useAutoSync(ready)

  useEffect(() => {
    let mounted = true
    ensureSeedData()
      .catch((error) => console.warn('[meme] seed failed', error))
      .finally(() => {
        if (mounted) setReady(true)
      })
    return () => {
      mounted = false
    }
  }, [])

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/read/:bookId" element={<ReaderPage />} />
        <Route element={<AppShell />}>
          <Route index element={<LibraryPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/item/:id" element={<MediaDetailPage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/books" element={<BooksPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<LibraryPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
