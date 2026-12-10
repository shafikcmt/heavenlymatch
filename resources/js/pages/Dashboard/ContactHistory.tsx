/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { EmptyState } from '@/components/mobile/EmptyState'
import { CountUp } from '@/components/ui/CountUp'
import { calcAge, cmToFeetInches, cn } from '@/lib/utils'
import { type PaginatedResponse } from '@/types'
import { Phone, EyeOff } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

interface Row {
  registration_id: string; name: string; gender: string; photo_visibility?: string
  district?: string; occupation?: string; height_cm?: number; birth_date?: string
  photo_url?: string | null; has_photo?: boolean; viewed_at: string
}
interface Props { mode: 'mine' | 'viewers'; items: PaginatedResponse<Row> }

export default function ContactHistory({ mode, items }: Props) {
  const { t, locale } = useTranslation()
  const title = t('dashboard', mode === 'mine' ? 'contact_hist_mine' : 'contact_hist_viewers')
  const fmt = (d: string) => new Date(d).toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <AppLayout>
      <Head title={title} />
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-1 text-lg font-bold text-slate-900 lg:text-2xl">{title}</h1>
        <p className="mb-4 text-[13px] text-slate-500"><CountUp value={items.total} /> · {t('dashboard', mode === 'mine' ? 'contact_hist_mine_sub' : 'contact_hist_viewers_sub')}</p>

        {items.data.length === 0 ? (
          <EmptyState
            icon={Phone}
            title={t('dashboard', 'contact_hist_empty')}
            description={t('dashboard', mode === 'mine' ? 'contact_hist_mine_empty_desc' : 'contact_hist_viewers_empty_desc')}
            ctaLabel={t('dashboard', 'browse_profiles')}
            ctaHref={route('search.index')}
          />
        ) : (
          <div className="space-y-3">
            {items.data.map(p => {
              const age = p.birth_date ? calcAge(p.birth_date) : null
              const blurred = p.photo_visibility === 'blurred'
              return (
                <Link key={p.registration_id} href={route('profile.show', { registrationId: p.registration_id })}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                  <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-100">
                    {p.has_photo && p.photo_url && !blurred ? (
                      <img src={p.photo_url} alt={p.name} className="h-full w-full object-cover"
                        onError={e => { (e.target as HTMLImageElement).src = `/images/avatar-${p.gender}.svg` }} />
                    ) : blurred ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-200"><EyeOff size={20} className="text-slate-400" /></div>
                    ) : (
                      <div className={cn('flex h-full w-full items-center justify-center', p.gender === 'female' ? 'bg-pink-50' : 'bg-sky-50')}>
                        <img src={`/images/avatar-${p.gender}.svg`} alt="" className="h-9 w-9 opacity-40" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold leading-tight text-slate-900">{p.name}</p>
                    <p className="mt-1 font-mono text-xs font-bold tracking-wide text-slate-900">{p.registration_id}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[age ? `${age} ${t('common', 'yrs')}` : null, p.height_cm ? cmToFeetInches(p.height_cm) : null, p.district, p.occupation].filter(Boolean).join(' · ')}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#02359e]"><Phone size={11} />{fmt(p.viewed_at)}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
