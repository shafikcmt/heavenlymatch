import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Swipeable photo slideshow (CSS scroll-snap): one slide per image, dots, a
 * "n / total" counter and arrow buttons on wider screens.
 */
export function PhotoSlider({
  urls,
  alt = '',
  className,
  aspect = 'aspect-[4/5]',
}: {
  urls: string[]
  alt?: string
  className?: string
  aspect?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)

  const go = (i: number) => {
    const el = ref.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    setIdx(i)
  }
  const onScroll = () => {
    const el = ref.current
    if (!el || el.clientWidth === 0) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== idx) setIdx(i)
  }

  if (urls.length === 0) return null

  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-slate-100', aspect, className)}>
      <div ref={ref} onScroll={onScroll} className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto scroll-smooth scrollbar-none">
        {urls.map((u, i) => (
          <img key={i} src={u} alt={alt} className="h-full w-full shrink-0 snap-center object-cover" draggable={false} />
        ))}
      </div>

      {urls.length > 1 && (
        <>
          {idx > 0 && (
            <button type="button" onClick={() => go(idx - 1)} aria-label="Previous" className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm sm:flex">
              <ChevronLeft size={18} />
            </button>
          )}
          {idx < urls.length - 1 && (
            <button type="button" onClick={() => go(idx + 1)} aria-label="Next" className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm sm:flex">
              <ChevronRight size={18} />
            </button>
          )}
          <span className="absolute bottom-3 right-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {idx + 1} / {urls.length}
          </span>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {urls.map((_, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={`${i + 1}`} className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/60')} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
