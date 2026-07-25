import { useEffect } from 'react'
import { Share, X } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

/**
 * iOS Safari "Add to Home Screen" instructions — a slide-up bottom sheet shown
 * when an iOS user taps "Get App" (Safari has no `beforeinstallprompt`). Mirrors
 * the app's existing bottom-sheet pattern (dim backdrop, rounded-t-3xl panel).
 */
export default function IosInstallSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-xl animate-sheet-up sm:rounded-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900">{t('marketing', 'ios_install_title')}</h3>
          <button onClick={onClose} aria-label={t('common', 'close') || 'Close'} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <ol className="space-y-3 mb-6">
          <li className="flex items-center gap-3 text-sm text-slate-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">1</span>
            <span className="flex items-center gap-1.5">
              {t('marketing', 'ios_install_step_share')}
              <Share size={16} className="text-primary-600" />
            </span>
          </li>
          <li className="flex items-center gap-3 text-sm text-slate-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">2</span>
            <span>{t('marketing', 'ios_install_step_add')}</span>
          </li>
        </ol>

        <button
          onClick={onClose}
          className="w-full rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 active:scale-[0.98] transition-all"
        >
          {t('marketing', 'ios_install_got_it')}
        </button>
      </div>
    </div>
  )
}
