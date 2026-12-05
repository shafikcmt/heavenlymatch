import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'

/** Heart toggle backed by the shared `favoriteIds` Inertia prop (optimistic). */
export function useFavorite(id: string) {
  const ids = ((usePage().props as { favoriteIds?: string[] }).favoriteIds ?? [])
  const [fav, setFav] = useState(ids.includes(id))
  const [busy, setBusy] = useState(false)

  const toggle = (e?: { preventDefault: () => void; stopPropagation: () => void }) => {
    e?.preventDefault(); e?.stopPropagation()
    if (busy) return
    setFav(v => !v); setBusy(true)
    router.post(route('favorites.toggle'), { target_id: id }, {
      preserveState: true, preserveScroll: true,
      onError: () => setFav(v => !v),
      onFinish: () => setBusy(false),
    })
  }
  return { fav, busy, toggle }
}
