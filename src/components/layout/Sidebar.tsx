import { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  BarChart3,
  Bookmark,
  BookOpen,
  Cloud,
  LibraryBig,
  Moon,
  Search,
  Settings2,
  StickyNote,
  Sun,
} from 'lucide-react'
import { db } from '@/lib/db'
import { cn } from '@/lib/utils'
import { useSettings } from '@/store/settings'

const secondary = [
  { to: '/stats', label: '统计', icon: BarChart3 },
  { to: '/settings', label: '设置', icon: Settings2 },
]

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-3">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-[13px] bg-gradient-to-br from-[#be8331] to-[#8f5c16] text-[#fff6eb] shadow-[0_10px_28px_-12px_rgba(169,112,33,0.75)] ring-1 ring-inset ring-white/15 transition-transform duration-200 group-hover:scale-[1.03]">
        <span className="font-display text-[26px] font-bold leading-none">m</span>
        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#fff6eb]/90" />
      </span>
      {!compact ? (
        <span className="leading-tight">
          <span className="block font-display text-[21px] font-semibold tracking-wide text-ink">
            Meme
          </span>
          <span className="block text-[10px] uppercase tracking-[0.22em] text-faint">
            media memo
          </span>
        </span>
      ) : null}
    </Link>
  )
}

export function Sidebar({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  const sync = useSettings((state) => state.sync)
  const [lastSync, setLastSync] = useState(() => Number(localStorage.getItem('meme:lastSync') ?? 0))

  useEffect(() => {
    const onSynced = () => setLastSync(Number(localStorage.getItem('meme:lastSync') ?? 0))
    window.addEventListener('meme:synced', onSynced)
    return () => window.removeEventListener('meme:synced', onSynced)
  }, [])

  const counts = useLiveQuery(async () => {
    const [media, bookmarks, books, notes] = await Promise.all([
      db.media.toArray(),
      db.bookmarks.toArray(),
      db.books.toArray(),
      db.notes.toArray(),
    ])
    return {
      media: media.filter((item) => !item.deletedAt).length,
      bookmarks: bookmarks.filter((item) => !item.deletedAt).length,
      books: books.filter((item) => !item.deletedAt).length,
      notes: notes.filter((item) => !item.deletedAt).length,
      doing: media.filter((item) => !item.deletedAt && item.status === 'doing').length,
      recentBook: books
        .filter((item) => !item.deletedAt && item.lastReadAt && (item.percent ?? 0) < 100)
        .sort((a, b) => (b.lastReadAt ?? 0) - (a.lastReadAt ?? 0))[0],
    }
  }, [])

  const primary = [
    { to: '/notes', label: '备忘录', icon: StickyNote, count: counts?.notes },
    { to: '/', label: '媒体库', icon: LibraryBig, count: counts?.media },
    { to: '/bookmarks', label: '书签', icon: Bookmark, count: counts?.bookmarks },
    { to: '/books', label: '阅读', icon: BookOpen, count: counts?.books },
  ]

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col border-r border-line bg-surface/65 px-4 py-6 backdrop-blur-xl lg:flex">
      <div className="px-2">
        <Logo />
      </div>

      {onOpenSearch ? (
        <button
          type="button"
          onClick={onOpenSearch}
          className="mt-5 flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-[12px] text-muted transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink"
        >
          <Search size={14} className="shrink-0 text-faint" />
          <span className="flex-1 text-left">快速搜索…</span>
          <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 text-[9.5px] font-medium text-faint">
            ⌘K
          </kbd>
        </button>
      ) : null}

      <nav className="mt-6 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
          资料库
        </p>
        {primary.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-all duration-150',
                isActive
                  ? 'bg-accent-soft font-medium text-ink shadow-[inset_0_0_0_1px_rgba(232,176,106,0.16)]'
                  : 'text-muted hover:bg-surface-2 hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                ) : null}
                <item.icon
                  size={17}
                  className={cn('shrink-0 transition-colors', isActive ? 'text-accent' : 'text-faint group-hover:text-ink-soft')}
                />
                <span className="flex-1">{item.label}</span>
                {item.count ? (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                      isActive ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-faint',
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        ))}

        <p className="px-3 pb-2 pt-5 text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
          系统
        </p>
        {secondary.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-all duration-150',
                isActive
                  ? 'bg-accent-soft font-medium text-ink shadow-[inset_0_0_0_1px_rgba(232,176,106,0.16)]'
                  : 'text-muted hover:bg-surface-2 hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                ) : null}
                <item.icon
                  size={17}
                  className={cn('shrink-0 transition-colors', isActive ? 'text-accent' : 'text-faint group-hover:text-ink-soft')}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-2.5">
        {counts?.recentBook ? (
          <Link
            to={`/read/${counts.recentBook.id}`}
            className="card-elevated group block rounded-2xl border border-line bg-surface-2/55 px-3.5 py-3 hover:border-accent/35 hover:bg-surface-2"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <BookOpen size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[9px] uppercase tracking-[0.18em] text-faint">
                  继续阅读
                </span>
                <span className="mt-0.5 block truncate text-[12px] font-medium text-ink-soft group-hover:text-ink">
                  {counts.recentBook.title}
                </span>
              </span>
              <span className="shrink-0 text-[10px] tabular-nums text-faint">
                {counts.recentBook.percent ?? 0}%
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.max(counts.recentBook.percent ?? 0, 1)}%` }}
              />
            </div>
          </Link>
        ) : null}

        {counts?.doing ? (
          <div className="flex items-baseline justify-between rounded-2xl border border-line bg-surface-2/45 px-3.5 py-2.5">
            <span className="text-[10.5px] uppercase tracking-[0.16em] text-faint">正在追</span>
            <p className="font-display text-xl font-semibold tabular-nums text-ink">
              {counts.doing}
              <span className="ml-1 font-ui text-[11px] font-normal text-muted">部</span>
            </p>
          </div>
        ) : null}

        <Link
          to="/settings"
          className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/30 px-3.5 py-2.5 transition-colors hover:border-line-strong hover:bg-surface-2"
        >
          <Cloud size={15} className={cn('mt-0.5 shrink-0', sync.enabled && sync.token ? 'text-teal' : 'text-faint')} />
          <span className="min-w-0">
            <span className="block text-[12px] font-medium text-ink-soft">GitHub 同步</span>
            <span className="mt-0.5 block truncate text-[10.5px] text-faint">
              {sync.enabled && sync.token
                ? lastSync
                  ? `上次同步 ${new Date(lastSync).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`
                  : '等待首次同步'
                : '未开启 · 点击配置'}
            </span>
          </span>
        </Link>

        <div className="flex items-center justify-between px-1 pt-0.5">
          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'light' ? '夜间' : '日间'}
          </button>
          <span className="text-[10px] tabular-nums text-faint">v{__APP_VERSION__}</span>
        </div>
      </div>
    </aside>
  )
}
