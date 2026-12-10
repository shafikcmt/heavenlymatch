const COLORS = ['#e11d48', '#0a47b8', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6']

/** Lightweight confetti burst from an element (or the lower middle of the screen). */
export function burst(from?: Element | null, count = 26) {
  if (typeof document === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = from?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth / 2
  const y = r ? r.top + r.height / 2 : window.innerHeight * 0.65
  for (let i = 0; i < count; i++) {
    const el = document.createElement('i')
    const size = 6 + Math.random() * 6
    Object.assign(el.style, {
      position: 'fixed', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size * (Math.random() > 0.5 ? 1 : 0.5)}px`,
      background: COLORS[i % COLORS.length], borderRadius: Math.random() > 0.5 ? '50%' : '2px', zIndex: '10000', pointerEvents: 'none',
    })
    document.body.appendChild(el)
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110
    el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 40}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${Math.cos(a) * d * 1.2}px, ${Math.sin(a) * d + 90}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove()
  }
}
