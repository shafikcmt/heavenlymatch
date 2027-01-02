/** "Online" (just now) or a relative "N minutes / hours / days ago" label for a last-active timestamp. */
export function activeAgo(iso: string | null | undefined, t: (ns: string, key: string, vars?: Record<string, string | number>) => string): { online: boolean; text: string } | null {
  if (!iso) return null
  const bn = document.documentElement.lang !== 'en'
  const n = (v: number) => (bn ? String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!) : v)
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 5) return { online: true, text: t('dashboard', 'online_now') }
  if (mins < 60) return { online: true, text: `${t('dashboard', 'active_prefix')} ${t('common', 'minutes_ago', { n: n(mins) })}` }
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return { online: false, text: `${t('dashboard', 'active_prefix')} ${t('common', 'hours_ago', { n: n(hrs) })}` }
  const days = Math.floor(hrs / 24)
  return { online: false, text: `${t('dashboard', 'active_prefix')} ${t('common', 'days_ago', { n: n(Math.min(days, 365)) })}` }
}
