import { cn } from '@/lib/utils'
import { ImageOff, RefreshCw } from 'lucide-react'
import React from 'react'

export interface ImageWithLoaderProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'onError' | 'onLoad'> {
  src: string
  alt: string
  /** Tiny/blurred placeholder shown until the full image loads (blur-up). */
  placeholderSrc?: string
  /** Wrapper aspect ratio utility, e.g. 'aspect-square' | 'aspect-[3/4]'. */
  ratio?: string
  /** Defer the network request until scrolled near the viewport (default true). */
  lazy?: boolean
  wrapperClassName?: string
}

/**
 * Image with a shimmer/blur-up placeholder, fade-in on load, and an error state
 * with retry. Loading is deferred via IntersectionObserver until the element is
 * near the viewport (degrades to eager where IO is unavailable).
 */
export function ImageWithLoader({
  src, alt, placeholderSrc, ratio = 'aspect-square', lazy = true, className, wrapperClassName, ...img
}: ImageWithLoaderProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const [inView, setInView] = React.useState(!lazy)
  const [loaded, setLoaded] = React.useState(false)
  const [error, setError] = React.useState(false)
  // Bump to force a fresh request on retry (cache-busting query param).
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    if (inView || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const el = wrapRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          obs.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [inView])

  const retry = () => {
    setError(false)
    setLoaded(false)
    setAttempt((a) => a + 1)
  }

  const resolvedSrc = attempt > 0 ? `${src}${src.includes('?') ? '&' : '?'}r=${attempt}` : src

  return (
    <div ref={wrapRef} className={cn('relative overflow-hidden bg-slate-100', ratio, wrapperClassName)}>
      {/* Placeholder / shimmer under the image until it loads. */}
      {!loaded && !error && (
        placeholderSrc ? (
          <img src={placeholderSrc} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-105 object-cover blur-xl" />
        ) : (
          <div className="skeleton-shimmer animate-shimmer absolute inset-0" />
        )
      )}

      {inView && !error && (
        <img
          src={resolvedSrc}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={cn(
            'h-full w-full object-cover transition-opacity duration-500',
            loaded ? 'opacity-100' : 'opacity-0',
            className,
          )}
          {...img}
        />
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50 text-slate-400">
          <ImageOff size={24} />
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}
    </div>
  )
}
