import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  BarChart3,
  Bookmark,
  BookOpen,
  CornerDownLeft,
  LibraryBig,
  Moon,
  Search,
  Settings2,
  StickyNote,
  Sun,
  X,
} from 'lucide-react'
import { db } from '@/lib/db'
import { STATUS_LABELS, TYPE_LABELS } from '@/lib/types'
import { cn, hostname, safeHref } from '@/lib/utils'
import { useSettings } from '@/store/settings'

interface PaletteItem {
  id: string
  group: string
  title: string
  subtitle?: string
  icon: typeof LibraryBig
  run: () => void
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const snapshot = useLiveQuery(async () => {
    if (!open) return null
    const [media, books, notes, bookmarks] = await Promise.all([
      db.media.toArray(),
      db.books.toArray(),
      db.notes.toArray(),
      db.bookmarks.toArray(),
    ])
    return {
      media: media.filter((item) => !item.deletedAt),
      books: books.filter((item) => !item.deletedAt),
      notes: notes.filter((item) => !item.deletedAt),
      bookmarks: bookmarks.filter((item) => !item.deletedAt),
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const raf = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(raf)
  }, [open])

  const items = useMemo<PaletteItem[]>(() => {
    const keyword = query.trim().toLowerCase()
    const list: PaletteItem[] = []

    const go = (to: string) => () => {
      onClose()
      navigate(to)
    }

    if (!keyword) {
      list.push(
        { id: 'nav-library', group: '快捷跳转', title: '我的媒体库', subtitle: '番剧 · 影视 · 小说 · 漫画', icon: LibraryBig, run: go('/') },
        { id: 'nav-notes', group: '快捷跳转', title: '备忘录', subtitle: 'Markdown 笔记与待办', icon: StickyNote, run: go('/notes') },
        { id: 'nav-books', group: '快捷跳转', title: '我的书架', subtitle: 'TXT / PDF / 漫画阅读器', icon: BookOpen, run: go('/books') },
        { id: 'nav-bookmarks', group: '快捷跳转', title: '网页书签', subtitle: '常用站点与标签收藏', icon: Bookmark, run: go('/bookmarks') },
        { id: 'nav-stats', group: '快捷跳转', title: '统计洞察', subtitle: '分布与阅读时长', icon: BarChart3, run: go('/stats') },
        { id: 'nav-settings', group: '快捷跳转', title: '设置与同步', subtitle: '外观 · TMDB · GitHub 同步', icon: Settings2, run: go('/settings') },
        {
          id: 'act-theme',
          group: '操作',
          title: theme === 'light' ? '切换到深色外观' : '切换到浅色外观',
          subtitle: '立即生效',
          icon: theme === 'light' ? Moon : Sun,
          run: () => {
            setTheme(theme === 'light' ? 'dark' : 'light')
            onClose()
          },
        },
      )
      return list
    }

    if (snapshot) {
      for (const item of snapshot.media) {
        const hay = [item.title, item.originalTitle, ...item.tags].filter(Boolean).join(' ').toLowerCase()
        if (hay.includes(keyword)) {
          list.push({
            id: `media-${item.id}`,
            group: '媒体库',
            title: item.title,
            subtitle: [TYPE_LABELS[item.type], STATUS_LABELS[item.status], item.year].filter(Boolean).join(' · '),
            icon: LibraryBig,
            run: go(`/item/${item.id}`),
          })
        }
      }
      for (const book of snapshot.books) {
        const hay = [book.title, book.author, ...book.tags].filter(Boolean).join(' ').toLowerCase()
        if (hay.includes(keyword)) {
          list.push({
            id: `book-${book.id}`,
            group: '书架',
            title: book.title,
            subtitle: `${book.format === 'comic' ? '漫画' : book.format.toUpperCase()} · ${book.percent ?? 0}%`,
            icon: BookOpen,
            run: go(`/read/${book.id}`),
          })
        }
      }
      for (const note of snapshot.notes) {
        const hay = [note.title, note.content, ...note.tags].join(' ').toLowerCase()
        if (hay.includes(keyword)) {
          list.push({
            id: `note-${note.id}`,
            group: '备忘录',
            title: note.title.trim() || '无标题备忘录',
            subtitle: note.tags.join(' · ') || note.content.slice(0, 48).replace(/\s+/g, ' '),
            icon: StickyNote,
            run: go('/notes'),
          })
        }
      }
      for (const bm of snapshot.bookmarks) {
        const hay = [bm.title, bm.url, bm.description, ...bm.tags].filter(Boolean).join(' ').toLowerCase()
        if (hay.includes(keyword)) {
          const href = safeHref(bm.url)
          list.push({
            id: `bm-${bm.id}`,
            group: '书签',
            title: bm.title,
            subtitle: hostname(bm.url),
            icon: Bookmark,
            run: () => {
              onClose()
              if (href) window.open(href, '_blank', 'noopener,noreferrer')
            },
          })
        }
      }
    }

    return list.slice(0, 16)
  }, [query, snapshot, navigate, onClose, theme, setTheme])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0))
      } else if (event.key === 'Enter' && items[activeIndex]) {
        event.preventDefault()
        items[activeIndex].run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, items, activeIndex, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[65] flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[3px] animate-fade-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全局搜索"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[var(--shadow-soft)] animate-scale-in"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search size={17} className="shrink-0 text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索媒体库、书架、备忘录、书签或快捷跳转…"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-faint"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="flex h-6 w-6 items-center justify-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
              aria-label="清空"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-faint sm:inline">
              ESC
            </kbd>
          )}
        </div>

        <div className="max-h-[54vh] overflow-y-auto p-2">
          {items.length ? (
            items.map((item, index) => {
              const showGroup = index === 0 || items[index - 1].group !== item.group
              const active = index === activeIndex
              return (
                <div key={item.id}>
                  {showGroup ? (
                    <p className="px-2.5 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-faint first:pt-1">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={item.run}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors',
                      active ? 'bg-accent-soft text-ink' : 'text-ink-soft hover:bg-surface-2',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        active ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-muted',
                      )}
                    >
                      <item.icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {item.title}
                      </span>
                      {item.subtitle ? (
                        <span className="block truncate text-[11px] text-muted">
                          {item.subtitle}
                        </span>
                      ) : null}
                    </span>
                    {active ? <CornerDownLeft size={13} className="shrink-0 text-accent" /> : null}
                  </button>
                </div>
              )
            })
          ) : (
            <div className="px-4 py-10 text-center text-[12.5px] text-faint">
              没有找到与「{query}」相关的内容
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surface-2/40 px-4 py-2 text-[10.5px] text-faint">
          <span>↑↓ 选择 · Enter 打开</span>
          <span>⌘K / Ctrl+K 随时呼出</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
