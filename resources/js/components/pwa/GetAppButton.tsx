import { useState } from 'react'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { usePwaInstallState } from '@/hooks/usePwaInstallState'
import IosInstallSheet from '@/components/pwa/IosInstallSheet'

/**
 * "Get App" button. On Chromium it triggers the captured native install prompt;
 * on iOS Safari (no `beforeinstallprompt`) it opens a manual "Add to Home
 * Screen" sheet. Renders nothing when the app is already installed or can't be
 * installed at all, so it's never shown non-functional. Shared by the marketing
 * header (and footer, if added) via the same install-state hook.
 *
 * Text label is hidden below 400px (icon-only) to save room in the crowded
 * guest nav. Pass `className` to tweak styling per placement.
 */
export default function GetAppButton({ className }: { className?: string }) {
  const { canInstall, promptInstall, showIosHint } = usePwaInstallState()
  const { t } = useTranslation()
  const [iosSheetOpen, setIosSheetOpen] = useState(false)

  // Nothing to offer: not installable natively and not iOS Safari.
  if (!canInstall && !showIosHint) return null

  const label = t('marketing', 'nav_get_app')

  const handleClick = () => {
    if (canInstall) {
      void promptInstall()
    } else {
      // iOS Safari — show the manual instructions instead of a native prompt.
      setIosSheetOpen(true)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={cn(
          // Same secondary/outline weight as the "Login" link — not competing
          // with the "Join Free" primary CTA.
          'inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-primary-700 px-2.5 sm:px-3.5 py-2 rounded-lg hover:bg-slate-100 transition-colors',
          className,
        )}
      >
        <Download size={16} className="shrink-0" />
        <span className="hidden min-[400px]:inline whitespace-nowrap">{label}</span>
      </button>

      {iosSheetOpen && <IosInstallSheet onClose={() => setIosSheetOpen(false)} />}
    </>
  )
}
