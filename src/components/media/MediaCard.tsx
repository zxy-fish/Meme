import { Link } from 'react-router-dom'
import { Heart, Star } from 'lucide-react'
import { Cover } from '@/components/ui/Cover'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { regionLabel } from '@/lib/countries'
import { TYPE_LABELS, UNIT_LABELS, type MediaItem } from '@/lib/types'
import { cn, percentOf } from '@/lib/utils'

export function MediaCard({ item, index = 0 }: { item: MediaItem; index?: number }) {
  const progress = percentOf(item.progressCurrent, item.progressTotal)
  const unit = UNIT_LABELS[item.progressUnit]
  const classification = [item.year, regionLabel(item.type, item.country)].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/item/${item.id}`}
      className="group block animate-fade-up transition-transform duration-200 hover:-translate-y-1"
      style={{ animationDelay: `${Math.min(index, 12) * 28}ms` }}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-surface-2 shadow-[0_14px_30px_-20px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/10 transition-shadow duration-300 group-hover:shadow-[0_24px_46px_-20px_rgba(0,0,0,0.9)] group-hover:ring-accent/35">
        <Cover
          src={item.cover}
          title={item.title}
          className="h-full w-full shadow-none transition-transform duration-500 ease-out group-hover:scale-[1.045]"
          rounded="rounded-2xl"
        />

        <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-t from-black/75 via-black/10 to-black/15 opacity-85 transition-opacity duration-300 group-hover:opacity-100" />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
          <StatusBadge status={item.status} />
          {item.favorite ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/45 backdrop-blur-md ring-1 ring-white/10">
              <Heart size={12} className="fill-accent text-accent" />
            </span>
          ) : null}
        </div>

        <div className="absolute inset-x-0 bottom-0 p-2.5">
          {item.status === 'doing' && item.progressTotal ? (
            <>
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-white/85">
                <span>
                  {item.progressCurrent} / {item.progressTotal} {unit}
                </span>
                <span className="tabular-nums text-accent-strong">{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/20 backdrop-blur-sm">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent-strong shadow-[0_0_8px_var(--accent)]"
                  style={{ width: `${Math.max(progress, 3)}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between text-[10px] text-white/80">
              <span>
                {item.year ?? '—'} · {TYPE_LABELS[item.type]}
              </span>
              {item.rating ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-black/45 px-1.5 py-0.5 font-medium tabular-nums text-accent-strong backdrop-blur-sm">
                  <Star size={9} className="fill-accent text-accent" />
                  {item.rating.toFixed(1)}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 px-0.5">
        <h3 className="truncate text-[13.5px] font-medium tracking-tight text-ink transition-colors group-hover:text-accent">
          {item.title}
        </h3>
        <p className={cn('mt-0.5 truncate text-[11px] text-faint', item.status === 'doing' && 'text-muted')}>
          {item.status === 'doing' && item.progressTotal
            ? `${classification} · 看到第 ${item.progressCurrent} ${unit}`
            : classification}
        </p>
      </div>
    </Link>
  )
}
