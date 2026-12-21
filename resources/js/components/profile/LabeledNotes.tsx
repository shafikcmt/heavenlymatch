/**
 * Renders free text written as "শখ: ...", "পছন্দ: ..." lines as separate
 * labelled paragraphs. Lines without a "key:" continue the previous entry;
 * text with no keys at all falls back to plain pre-wrapped prose.
 */
export function parseLabeledNotes(text: string): Array<{ key: string; body: string }> | null {
  const entries: Array<{ key: string; body: string }> = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(/^[~\-•*\s]*([^:：\n]{1,24}?)\s*[:：]\s*(.*)$/)
    if (m && m[1]) entries.push({ key: m[1].trim(), body: (m[2] ?? '').trim() })
    else if (entries.length) { const last = entries[entries.length - 1]!; last.body = `${last.body}\n${line}`.trim() }
    else return null
  }
  if (!entries.length) return null
  // Older answers stored "পছন্দ:" and "অপছন্দ:" separately — show them together.
  const isLike = (k: string) => /^(পছন্দ|likes?)$/i.test(k)
  const isDislike = (k: string) => /^(অপছন্দ|dislikes?)$/i.test(k)
  const likes = entries.filter(e => isLike(e.key) || isDislike(e.key))
  if (likes.length < 2 || !likes.some(e => isLike(e.key)) || !likes.some(e => isDislike(e.key))) return entries
  const bn = likes.some(e => /[\u0980-\u09FF]/.test(e.key))
  const merged = { key: bn ? 'পছন্দ-অপছন্দ' : 'Likes-Dislikes', body: likes.map(e => e.body).filter(Boolean).join(', ') }
  return entries.flatMap(e => (e === likes[0] ? [merged] : likes.includes(e) ? [] : [e]))
}

export default function LabeledNotes({ value, tone = 'purple' }: { value?: string | null; tone?: 'purple' | 'slate' }) {
  const text = (value ?? '').trim()
  if (!text) return null
  const entries = parseLabeledNotes(text)
  if (!entries) return <p className="whitespace-pre-line text-[14.5px] leading-relaxed text-slate-800">{text}</p>
  return (
    <div className="space-y-2.5">
      {entries.map((e, i) => (
        <p key={`${e.key}-${i}`} className="whitespace-pre-line text-[14.5px] leading-relaxed text-slate-800">
          <span className={`font-bold ${tone === 'purple' ? 'text-[#02359e]' : 'text-slate-600'}`}>{e.key}:</span>{' '}
          {e.body}
        </p>
      ))}
    </div>
  )
}
