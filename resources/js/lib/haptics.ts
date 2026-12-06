/** Light vibration on taps (Android / installed app). No-op where unsupported. */
export function initHaptics() {
  if (typeof window === 'undefined' || !('vibrate' in navigator)) return
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return
    const el = (e.target as HTMLElement).closest('button, a[href], [role="button"]')
    if (el && !(el as HTMLButtonElement).disabled) navigator.vibrate(8)
  }, { passive: true })
}
