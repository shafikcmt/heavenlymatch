import { Share2 } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useToast } from '@/components/ui/Toast'

/** Share a profile link: native share sheet on phones, clipboard copy elsewhere. */
export function useShare() {
  const { t } = useTranslation()
  const toast = useToast()
  return async (url: string, title: string) => {
    try {
      if (navigator.share) await navigator.share({ title, url })
      else { await navigator.clipboard.writeText(url); toast.success(t('dashboard', 'share_copied')) }
    } catch { /* user cancelled */ }
  }
}

export default function ShareButton({ url, title, className, size = 16, label }: { url: string; title: string; className?: string; size?: number; label?: string }) {
  const { t } = useTranslation()
  const share = useShare()
  return (
    <button
      type="button"
      onClick={e => { e.preventDefault(); e.stopPropagation(); share(url, title) }}
      aria-label={t('dashboard', 'share_profile')}
      title={t('dashboard', 'share_profile')}
      className={className ?? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#02359e] transition hover:bg-[#e4edfd] active:scale-95'}
    >
      <Share2 size={size} />{label && <span className="text-xs font-semibold">{label}</span>}
    </button>
  )
}
