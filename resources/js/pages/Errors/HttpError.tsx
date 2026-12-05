import { Head, Link, usePage } from '@inertiajs/react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { NotFoundArt, ServerErrorArt } from '@/components/ui/illustrations'
import { RotateCcw } from 'lucide-react'

interface Props { status: number; title?: string; desc?: string }

export default function HttpError({ status, title, desc }: Props) {
  const { t } = useTranslation()
  const { auth } = usePage<{ auth?: { user?: unknown } }>().props
  const known = [401, 403, 404, 419, 429, 500, 503]
  const key = known.includes(status) ? status : status >= 500 ? 500 : 404
  const tr = (k: string) => { const v = t('common', k); return v.startsWith('common.') ? undefined : v }
  const copy = { title: title ?? tr(`error_${key}_title`) ?? 'Error', desc: desc ?? tr(`error_${key}_desc`) ?? '' }

  const Art = status === 404 ? NotFoundArt : status >= 500 ? ServerErrorArt : null

  return (
    <>
      <Head title={`${status} — ${copy.title}`} />
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center text-center">
          {Art ? <Art className="mb-4 h-32 w-32 text-slate-300" /> : (
            <p className="mb-4 text-7xl font-extrabold text-primary-600">{status}</p>
          )}
          {Art && <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-slate-400">{status}</p>}
          <h1 className="mb-2 text-2xl font-bold text-slate-900">{copy.title}</h1>
          <p className="mb-8 max-w-sm text-slate-500">{copy.desc}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {(status >= 500 || status === 419) && (
              <Button variant="secondary" onClick={() => window.location.reload()} leftIcon={<RotateCcw size={16} />}>
                {tr('refresh') ?? 'Refresh'}
              </Button>
            )}
            {(status === 401 || status === 403) && !auth?.user && (
              <Link href="/login"><Button variant="secondary">{tr('sign_in') ?? 'Sign in'}</Button></Link>
            )}
            <Link href={auth?.user ? '/dashboard' : '/'}><Button>{tr('go_home') ?? 'Home'}</Button></Link>
          </div>
        </div>
      </div>
    </>
  )
}
