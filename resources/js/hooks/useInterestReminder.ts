import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useTranslation } from '@/lib/i18n'
import { toBnDigits } from '@/lib/eduOptions'

/**
 * Shared reminder state for a sent interest. The same button that says
 * "Send interest" becomes "Remind" once sent. The note appears after a click and is
 * dismissed when the card leaves the screen.
 */
export function useInterestReminder(receiverId: string, initialCount = 0, initialCooldown: string | null = null) {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const [reminders, setReminders] = useState(initialCount)
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(initialCooldown)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [noteOn, setNoteOn] = useState(false)
  /** Shown under the button: how many reminders were sent and how long to wait, or what to do after the last one. */
  const waitMs = cooldownUntil ? new Date(cooldownUntil).getTime() - Date.now() : 0
  const hours = String(Math.max(1, Math.ceil(waitMs / 3_600_000)))
  const standing = reminders >= 5
    ? t('dashboard', 'interest_remind_limit')
    : reminders > 0 && waitMs > 0
      ? t('dashboard', 'interest_remind_wait', { nth: t('dashboard', `interest_nth_${reminders}`), h: locale === 'bn' ? toBnDigits(hours) : hours })
      : null
  const say = (m: string) => { setNotice(m); window.setTimeout(() => setNotice(null), 6000) }

  const label = t('dashboard', 'interest_remind_btn')
  const limitReached = reminders >= 5

  const remind = async () => {
    if (busy) return
    setNoteOn(true)
    if (limitReached) return // the standing note below the button says what to do
    if (cooldownUntil && new Date(cooldownUntil).getTime() > Date.now()) return
    setBusy(true)
    try {
      const xsrf = decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]+)/) ?? [])[1] ?? '')
      const res = await fetch(route('interests.remind'), {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': xsrf, 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ receiver_id: receiverId }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        setReminders(d.count ?? reminders + 1)
        setCooldownUntil(d.cooldown_until ?? null)
        toast.success(t('dashboard', `interest_remind_s${Math.min(d.count ?? reminders + 1, 5)}`))
      } else {
        if (typeof d.count === 'number') setReminders(d.count)
        if (d.cooldown_until) setCooldownUntil(d.cooldown_until)
        if (!d.cooldown_until && !d.max) say(d.message ?? t('common', 'error'))
      }
    } finally {
      setBusy(false)
    }
  }

  return { reminders, label, limitReached, busy, remind, notice: notice ?? (noteOn ? standing : null), dismiss: () => setNoteOn(false) }
}
