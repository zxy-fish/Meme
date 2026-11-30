import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Moon, Search, Sun } from 'lucide-react'
import { Sidebar, Logo } from './Sidebar'
import { BottomNav } from './BottomNav'
import { CommandPalette } from './CommandPalette'
import { Toaster } from '@/components/ui/Toaster'
import { useSettings } from '@/store/settings'

export function AppShell() {
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-dvh">
      <Sidebar onOpenSearch={() => setPaletteOpen(true)} />

      <div className="lg:pl-[256px]">
        <header className="safe-top sticky top-0 z-30 flex min-h-14 items-center justify-between border-b border-line bg-app/85 px-4 backdrop-blur-xl lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="全局搜索"
            >
              <Search size={16} />
            </button>
            <Link
              to="/settings"
              className="rounded-lg px-2 py-1.5 text-[11px] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              同步
            </Link>
            <button
              type="button"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="切换主题"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </header>

        <main className="pb-nav mx-auto w-full max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          <Outlet />
        </main>
      </div>

      <BottomNav />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toaster />
    </div>
  )
}
