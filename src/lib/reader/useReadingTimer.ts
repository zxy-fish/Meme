import { useEffect } from 'react'
import { db } from '../db'
import { localDateKey } from '../reading-stats'
import type { Book } from '../types'

/**
 * Counts only time while the page is visible and aggregates into one daily
 * record per (book, local date) so IndexedDB and GitHub sync stay compact.
 */
export function useReadingTimer(book?: Book) {
  useEffect(() => {
    if (!book) return

    const startedAt = Date.now()
    const date = localDateKey(new Date(startedAt))
    const sessionId = `${book.id}:${date}`

    let baseSeconds = 0
    let baseStartedAt = startedAt
    let loaded = false
    let sessionSeconds = 0
    let segmentStart: number | null =
      document.visibilityState === 'visible' ? performance.now() : null

    const loadPromise = db.readingSessions
      .get(sessionId)
      .then((existing) => {
        if (existing) {
          baseSeconds = existing.seconds
          baseStartedAt = Math.min(existing.startedAt || startedAt, startedAt)
        }
        loaded = true
      })
      .catch(() => {
        loaded = true
      })

    const takeSegment = () => {
      if (segmentStart === null) return
      sessionSeconds += (performance.now() - segmentStart) / 1000
      segmentStart = null
    }

    const startSegment = () => {
      if (segmentStart === null && document.visibilityState === 'visible') {
        segmentStart = performance.now()
      }
    }

    const save = () => {
      const delta = Math.round(sessionSeconds)
      if (delta < 5) return
      const write = () => {
        const now = Date.now()
        void db.readingSessions.put({
          id: sessionId,
          bookId: book.id,
          mediaId: book.mediaId,
          title: book.title,
          format: book.format,
          date,
          seconds: baseSeconds + delta,
          startedAt: baseStartedAt,
          endedAt: now,
          updatedAt: now,
        })
      }
      if (loaded) write()
      else void loadPromise.then(write)
    }

    const flush = () => {
      takeSegment()
      save()
      startSegment()
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        takeSegment()
        save()
      } else {
        startSegment()
      }
    }

    const onPageHide = () => {
      takeSegment()
      save()
    }

    const interval = window.setInterval(flush, 20_000)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      takeSegment()
      save()
    }
  }, [book?.id])
}
