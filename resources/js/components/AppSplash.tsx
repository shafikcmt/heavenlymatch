import { useEffect, useState } from 'react'

/** Branded launch splash — shown once per session, only when running as an installed app. */
export default function AppSplash() {
  const standalone = typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true ||
     document.referrer.startsWith('android-app://'))
  const [show, setShow] = useState(() => standalone && !sessionStorage.getItem('hm-splash'))
  const [hide, setHide] = useState(false)

  useEffect(() => {
    if (!show) return
    sessionStorage.setItem('hm-splash', '1')
    const a = setTimeout(() => setHide(true), 1100)
    const b = setTimeout(() => setShow(false), 1600)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [show])

  if (!show) return null
  return (
    <div className={`app-splash ${hide ? 'hide' : ''}`} aria-hidden>
      <img className="logo" src="/icons/icon-192.png" alt="" />
      <div className="name">HeavenlyMatch</div>
      <div className="tag">Find your perfect match</div>
    </div>
  )
}
