import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useTranslation } from '@/lib/i18n'

/**
 * Shared reminder state for a sent interest. The same button that says
 * "Send interest" becomes "Remind (1st time)…(5th time)" once sent.
 */
export function useInterestReminder(receiverId: string, initialCount = 0, initialCooldown: string | null = null) {
  const { t } = useTranslation()
  const toast = useToast()
  const [reminders, setReminders] = useState(initialCount)
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(initialCooldown)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const say = (m: string) => { setNotice(m); window.setTimeout(() => setNotice(null), 6000) }

  /** "Remind (1st time)" — the ordinal of the NEXT reminder, capped at the 5th. */
  const label = `${t('dashboard', 'interest_remind_btn')} (${t('dashboard', `interest_ord_${Math.min(reminders + 1, 5)}`)})`
  const limitReached = reminders >= 5

  const remind = async () => {
    if (busy) return
    if (limitReached) { say(t('dashboard', 'interest_remind_feedback')); return }
    if (cooldownUntil && new Date(cooldownUntil).getTime() > Date.now()) { say(t('dashboard', 'interest_remind_wait')); return }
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
        say(d.message ?? t('common', 'error'))
      }
    } finally {
      setBusy(false)
    }
  }

  return { reminders, label, limitReached, busy, remind, notice }
}
