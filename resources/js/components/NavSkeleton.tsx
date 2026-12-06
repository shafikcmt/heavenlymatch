import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'

/** Shimmer placeholder cards shown when a page navigation takes longer than ~250ms. */
export default function NavSkeleton() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const off1 = router.on('start', e => {
      const v = (e.detail.visit as any)
      if (v.method !== 'get' || v.only?.length || v.preserveState === true) return
      t = setTimeout(() => setShow(true), 250)
    })
    const off2 = router.on('finish', () => { clearTimeout(t); setShow(false) })
    return () => { off1(); off2(); clearTimeout(t) }
  }, [])
  if (!show) return null
  return (
    <div className="absolute inset-0 z-10 space-y-4 bg-slate-50 p-4 lg:p-6" aria-hidden>
      {[0, 1, 2].map(i => (
        <div key={i} className="rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex gap-3">
            <div className="skeleton-shimmer animate-shimmer h-28 w-24 rounded-xl" />
            <div className="flex-1 space-y-2.5 pt-1">
              <div className="skeleton-shimmer animate-shimmer h-4 w-2/3 rounded" />
              <div className="skeleton-shimmer animate-shimmer h-3 w-1/3 rounded" />
              <div className="skeleton-shimmer animate-shimmer h-3 w-4/5 rounded" />
              <div className="skeleton-shimmer animate-shimmer h-3 w-3/5 rounded" />
            </div>
          </div>
          <div className="skeleton-shimmer animate-shimmer mt-3 h-10 rounded-xl" />
        </div>
      ))}
    </div>
  )
}
