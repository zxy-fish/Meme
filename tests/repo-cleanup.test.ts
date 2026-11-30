import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/lib/db'
import { deleteBook, purgeDeletedContent } from '../src/lib/repo'

describe('purgeDeletedContent', () => {
  beforeEach(async () => {
    await db.books.clear()
    await db.contents.clear()
    await db.pages.clear()
  })

  it('reclaims deleted book content/pages while keeping tombstones for sync', async () => {
    const now = Date.now()
    await db.books.put({
      id: 'book-deleted',
      title: '已删除测试书',
      format: 'txt',
      fileName: 'test.txt',
      fileSize: 100,
      chapterCount: 1,
      tags: [],
      createdAt: now,
      updatedAt: now,
    })
    await db.contents.put({
      id: 'book-deleted',
      text: '正文内容',
      chapters: [{ title: '第一章', start: 0, end: 4 }],
    })
    await db.pages.put({
      id: 'book-deleted:0',
      bookId: 'book-deleted',
      index: 0,
      blob: new Blob(['img'], { type: 'image/png' }),
      mime: 'image/png',
    })

    await deleteBook('book-deleted')
    const result = await purgeDeletedContent()

    expect(result.books).toBe(1)
    expect(result.contents).toBe(1)
    expect(result.pages).toBe(1)

    // Heavy blobs are gone
    expect(await db.contents.get('book-deleted')).toBeUndefined()
    expect(await db.pages.where('bookId').equals('book-deleted').count()).toBe(0)

    // Tombstone remains so GitHub sync does not resurrect the deleted book
    const tombstone = await db.books.get('book-deleted')
    expect(tombstone).toBeDefined()
    expect(tombstone?.deletedAt).toBeTypeOf('number')

    // Running cleanup a second time finds nothing left to reclaim
    const second = await purgeDeletedContent()
    expect(second.books).toBe(0)
  })
})
