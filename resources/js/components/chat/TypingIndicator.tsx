/** Three bouncing dots — shown while the other participant is typing (WS-ready). */
export function TypingIndicator() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-3">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="hm-typing-dot h-1.5 w-1.5 rounded-full bg-slate-400"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  )
}
