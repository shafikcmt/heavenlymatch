import { Head, Link } from '@inertiajs/react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { NotFoundArt, ServerErrorArt } from '@/components/ui/illustrations'
import { RotateCcw } from 'lucide-react'

interface Props { status: number }

const FALLBACK: Record<number, { title: string; desc: string }> = {
  403: { title: 'Access Denied', desc: "You don't have permission to view this page." },
  419: { title: 'Session Expired', desc: 'Your session has expired. Please refresh and try again.' },
}

export default function HttpError({ status }: Props) {
  const { t } = useTranslation()

  const copy =
    status === 404 ? { title: t('common', 'error_404_title'), desc: t('common', 'error_404_desc') }
    : status === 500 ? { title: t('common', 'error_500_title'), desc: t('common', 'error_500_desc') }
    : FALLBACK[status] ?? { title: 'Error', desc: 'An unexpected error occurred.' }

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
            {status >= 500 && (
              <Button variant="secondary" onClick={() => window.location.reload()} leftIcon={<RotateCcw size={16} />}>
                {t('common', 'refresh')}
              </Button>
            )}
            <Link href="/"><Button>{t('common', 'go_home')}</Button></Link>
          </div>
        </div>
      </div>
    </>
  )
}
