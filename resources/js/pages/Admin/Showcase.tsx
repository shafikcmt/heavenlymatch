/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import { useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Images, Trash2 } from 'lucide-react'
import AdminLayout from '@/layouts/AdminLayout'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface Item { id: string; url: string; title_bn: string; title_en: string; active: boolean }

/** Phone photos are several MB: send a 1200px JPEG, so the app loads fast on mobile data. */
async function shrink(file: File): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    const g = c.getContext('2d')!
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85))
    if (!blob) throw new Error('empty')
    return new File([blob], 'picture.jpg', { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(url)
  }
}

const inp = 'h-10 w-full rounded-lg border border-slate-300 px-3 text-sm'
const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35'

/** One picture; without an item it is the "add" form. */
function Editor({ item, first, last }: { item?: Item; first?: boolean; last?: boolean }) {
  const { t } = useTranslation()
  const [bn, setBn] = useState(item?.title_bn ?? '')
  const [en, setEn] = useState(item?.title_en ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dirty = !item || !!file || bn !== item.title_bn || en !== item.title_en

  const pick = async (f?: File) => {
    if (!f) return
    setError(null)
    try {
      const small = await shrink(f)
      setFile(small)
      setPreview(p => { if (p) URL.revokeObjectURL(p); return URL.createObjectURL(small) })
    } catch {
      setError(t('admin', 'showcase_bad_file'))
    }
  }
  const opts = {
    preserveScroll: true,
    onStart: () => setBusy(true),
    onFinish: () => setBusy(false),
    onError: (e: Record<string, string>) => setError(Object.values(e)[0] ?? null),
  }
  const send = (active: boolean) => router.post(
    item ? route('admin.showcase.update', { id: item.id }) : route('admin.showcase.store'),
    { title_bn: bn, title_en: en, active: active ? '1' : '0', ...(file ? { image: file } : {}) },
    { ...opts, forceFormData: true, onSuccess: () => { setError(null); setFile(null); setPreview(null); if (!item) { setBn(''); setEn('') } } },
  )
  const move = (direction: 'up' | 'down') => router.post(route('admin.showcase.move', { id: item!.id }), { direction }, opts)
  const picture = preview ?? item?.url

  return (
    <li className={cn('overflow-hidden rounded-2xl border bg-white', item ? 'border-slate-200' : 'border-dashed border-primary-400')}>
      <label className="relative block aspect-[23/15] cursor-pointer bg-slate-100">
        {picture
          ? <img src={picture} alt={bn} className={cn('h-full w-full object-cover', item && !item.active && 'opacity-40 grayscale')} />
          : <span className="flex h-full flex-col items-center justify-center gap-2 text-sm font-semibold text-primary-700"><ImagePlus size={30} />{t('admin', 'showcase_pick')}</span>}
        {picture && <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow"><ImagePlus size={14} />{t('admin', 'showcase_change')}</span>}
        <input type="file" accept="image/*" className="sr-only" onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <div className="space-y-2.5 p-4">
        <label className="block text-xs font-medium text-slate-600">{t('admin', 'showcase_title_bn')}<input className={cn(inp, 'mt-1')} value={bn} maxLength={60} onChange={e => setBn(e.target.value)} /></label>
        <label className="block text-xs font-medium text-slate-600">{t('admin', 'showcase_title_en')}<input className={cn(inp, 'mt-1')} value={en} maxLength={60} onChange={e => setEn(e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="button" disabled={busy || !dirty || !bn.trim() || !en.trim() || (!item && !file)} onClick={() => send(item?.active ?? true)}
          className="h-10 w-full rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-500">
          {item ? t('common', 'save') : t('admin', 'showcase_add')}
        </button>
        {item && (
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="rounded border-slate-300 text-primary-600" checked={item.active} disabled={busy} onChange={e => send(e.target.checked)} />{t('admin', 'showcase_show')}</label>
            <div className="flex gap-1.5">
              <button type="button" className={iconBtn} disabled={busy || first} onClick={() => move('up')} aria-label={t('admin', 'showcase_up')} title={t('admin', 'showcase_up')}><ArrowUp size={16} /></button>
              <button type="button" className={iconBtn} disabled={busy || last} onClick={() => move('down')} aria-label={t('admin', 'showcase_down')} title={t('admin', 'showcase_down')}><ArrowDown size={16} /></button>
              <button type="button" className={cn(iconBtn, 'text-red-600')} disabled={busy} aria-label={t('common', 'delete')} title={t('common', 'delete')}
                onClick={() => confirm(t('admin', 'showcase_delete_confirm')) && router.delete(route('admin.showcase.destroy', { id: item.id }), opts)}><Trash2 size={16} /></button>
            </div>
          </div>
        )}
      </div>
    </li>
  )
}

export default function Showcase({ items, max }: { items: Item[]; max: number }) {
  const { t } = useTranslation()
  return (
    <AdminLayout>
      <Head title={t('admin', 'showcase_title')} />
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Images size={20} />{t('admin', 'showcase_title')}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">{t('admin', 'showcase_hint')}</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i, k) => <Editor key={`${i.id}-${i.url}`} item={i} first={k === 0} last={k === items.length - 1} />)}
          {items.length < max && <Editor key={`new-${items.length}`} />}
        </ul>
      </div>
    </AdminLayout>
  )
}
