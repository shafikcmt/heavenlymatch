/** Copy / share helpers for the referral link. */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

export async function shareLink(url: string, text: string): Promise<boolean> {
  if (navigator.share) {
    try { await navigator.share({ title: 'HeavenlyMatch', text, url }); return true } catch { return false }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener')
  return true
}
