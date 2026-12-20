/** "Online" (within the hour) or a relative "N days ago" label for a last-active timestamp. */
export function activeAgo(iso: string | null | undefined, t: (ns: string, key: string, vars?: Record<string, string | number>) => string): { online: boolean; text: string } | null {
  if (!iso) return null
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return { online: true, text: t('dashboard', 'online_now') }
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return { online: false, text: t('common', 'hours_ago', { n: hrs }) }
  const days = Math.floor(hrs / 24)
  if (days < 60) return { online: false, text: t('common', 'days_ago', { n: days }) }
  return { online: false, text: t('common', 'days_ago', { n: Math.min(days, 365) }) }
}
