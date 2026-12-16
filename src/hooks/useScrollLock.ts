import { useEffect } from 'react'

let locks = 0
let saved: { html: string; body: string } | null = null

/**
 * Stop the page behind a full-screen overlay from scrolling while it's open,
 * so the overlay's own scroll is the only one (iOS otherwise hands touches
 * that hit the overlay's edge to the page underneath). Nest-safe.
 */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return
    const html = document.documentElement
    const body = document.body
    if (locks++ === 0) {
      saved = { html: html.style.overflow, body: body.style.overflow }
      html.style.overflow = 'hidden'
      body.style.overflow = 'hidden'
    }
    return () => {
      if (--locks === 0 && saved) {
        html.style.overflow = saved.html
        body.style.overflow = saved.body
        saved = null
      }
    }
  }, [active])
}
