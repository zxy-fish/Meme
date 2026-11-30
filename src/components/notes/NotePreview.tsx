import type { ReactNode } from 'react'
import { CheckSquare2, Square } from 'lucide-react'
import { cn, safeHref } from '@/lib/utils'

function renderInline(text: string): ReactNode[] {
  const parts = text.split(
    /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g,
  )
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {renderInline(part.slice(2, -2))}
        </strong>
      )
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={index} className="text-faint line-through">
          {renderInline(part.slice(2, -2))}
        </del>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={index}>{renderInline(part.slice(1, -1))}</em>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const href = safeHref(link[2])
      if (!href) return <span key={index}>{link[1]}</span>
      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent"
        >
          {link[1]}
        </a>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function isTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(line.trim())
}

function parseTableRow(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return cleaned.split('|').map((cell) => cell.trim())
}

export function NotePreview({
  content,
  onToggleTask,
}: {
  content: string
  onToggleTask?: (index: number) => void
}) {
  if (!content.trim()) {
    return (
      <p className="text-[13px] text-faint">
        还没有内容。切回编辑，写点什么。
      </p>
    )
  }

  const lines = content.split('\n')
  const blocks: ReactNode[] = []
  let taskIndex = 0

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const trimmed = line.trim()

    // Fenced code blocks (```lang ... ```)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim()
      const codeLines: string[] = []
      let j = i + 1
      while (j < lines.length && !lines[j].trim().startsWith('```')) {
        codeLines.push(lines[j])
        j += 1
      }
      blocks.push(
        <div
          key={`code-${i}`}
          className="my-2 overflow-hidden rounded-xl border border-line bg-surface-2/80"
        >
          {lang ? (
            <div className="border-b border-line px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
              {lang}
            </div>
          ) : null}
          <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-ink">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      )
      i = j
      continue
    }

    // Markdown tables
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(trimmed)
      const rows: string[][] = []
      let j = i + 2
      while (j < lines.length && lines[j].trim().includes('|') && lines[j].trim() !== '') {
        rows.push(parseTableRow(lines[j]))
        j += 1
      }
      blocks.push(
        <div key={`table-${i}`} className="my-2 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-surface-2/70 text-ink">
              <tr>
                {headers.map((cell, ci) => (
                  <th key={ci} className="border-b border-line px-3 py-2 font-medium">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className="border-b border-line last:border-b-0">
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2 text-ink-soft">
                      {renderInline(row[ci] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      i = j - 1
      continue
    }

    if (!trimmed) {
      blocks.push(<div key={i} className="h-1.5" />)
      continue
    }

    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1 key={i} className="pt-1 font-display text-2xl font-semibold text-ink">
          {renderInline(trimmed.slice(2))}
        </h1>,
      )
      continue
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2 key={i} className="pt-1 font-display text-xl font-semibold text-ink">
          {renderInline(trimmed.slice(3))}
        </h2>,
      )
      continue
    }
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={i} className="pt-0.5 font-display text-lg font-semibold text-ink">
          {renderInline(trimmed.slice(4))}
        </h3>,
      )
      continue
    }
    if (trimmed === '---' || trimmed === '***') {
      blocks.push(<hr key={i} className="my-3 border-line" />)
      continue
    }
    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={i}
          className="rounded-r-xl border-l-2 border-accent/50 bg-surface-2/40 py-1.5 pl-3.5 pr-3 text-[13.5px] italic text-muted"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      )
      continue
    }

    const check = trimmed.match(/^- \[( |x|X)\] (.*)$/)
    if (check) {
      const checked = check[1].toLowerCase() === 'x'
      const current = taskIndex
      taskIndex += 1
      blocks.push(
        <div key={i} className="flex items-start gap-2">
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={checked ? '标记未完成' : '标记完成'}
            disabled={!onToggleTask}
            onClick={() => onToggleTask?.(current)}
            className={cn(
              'mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors',
              onToggleTask ? 'hover:bg-accent-soft' : 'cursor-default',
              checked ? 'text-accent' : 'text-faint',
            )}
          >
            {checked ? <CheckSquare2 size={15} /> : <Square size={15} />}
          </button>
          <span className={checked ? 'text-faint line-through' : undefined}>
            {renderInline(check[2])}
          </span>
        </div>,
      )
      continue
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      blocks.push(
        <div key={i} className="flex items-start gap-2">
          <span className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/65" />
          <span>{renderInline(trimmed.slice(2))}</span>
        </div>,
      )
      continue
    }

    const numbered = trimmed.match(/^(\d+)\. (.*)$/)
    if (numbered) {
      blocks.push(
        <div key={i} className="flex items-start gap-2">
          <span className="w-5 shrink-0 text-right text-[12px] tabular-nums text-faint">
            {numbered[1]}.
          </span>
          <span>{renderInline(numbered[2])}</span>
        </div>,
      )
      continue
    }

    blocks.push(<p key={i}>{renderInline(line)}</p>)
  }

  return <div className="space-y-2.5 text-[14.5px] leading-[1.9] text-ink-soft">{blocks}</div>
}
