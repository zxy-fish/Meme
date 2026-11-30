import { describe, expect, it } from 'vitest'
import { safeHref } from '../src/lib/utils'

describe('safeHref', () => {
  it('allows http, https, and mailto URLs', () => {
    expect(safeHref('https://bgm.tv/subject/1')).toBe('https://bgm.tv/subject/1')
    expect(safeHref('http://example.com')).toBe('http://example.com')
    expect(safeHref('mailto:test@example.com')).toBe('mailto:test@example.com')
  })

  it('blocks dangerous protocols and empty input', () => {
    expect(safeHref('javascript:alert(1)')).toBeUndefined()
    expect(safeHref('JAVASCRIPT:alert(1)')).toBeUndefined()
    expect(safeHref('data:text/html,<script>alert(1)</script>')).toBeUndefined()
    expect(safeHref('vbscript:msgbox(1)')).toBeUndefined()
    expect(safeHref('')).toBeUndefined()
    expect(safeHref('   ')).toBeUndefined()
    expect(safeHref(undefined)).toBeUndefined()
  })
})
