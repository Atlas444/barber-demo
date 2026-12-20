import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }

export const MOTION_OK = '(prefers-reduced-motion: no-preference)'
export const FINE_POINTER = '(hover: hover) and (pointer: fine)'
export const matches = (q: string) => window.matchMedia(q).matches

let lenis: Lenis | null = null
let openModals = 0 // biri kapanırken diğeri açılabilir (lightbox → randevu)

export function scrollToY(target: number | HTMLElement) {
  if (lenis) lenis.scrollTo(target, { force: true, duration: 1.2 })
  else if (typeof target === 'number') window.scrollTo(0, target)
  else target.scrollIntoView()
}

/** Lenis'i GSAP ticker'ından sürer; böylece ScrollTrigger aynı karede güncellenir. */
export function useSmoothScroll() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      const el = link && document.getElementById(link.hash.slice(1))
      if (!el) return
      e.preventDefault()
      // Bir kare bekle: link açık menüyü kapatıyorsa scroll kilidi önce kalksın.
      requestAnimationFrame(() => {
        scrollToY(el)
        el.focus({ preventScroll: true })
      })
    }
    document.addEventListener('click', onClick)
    // Font, görsel, filtre ve açılan detaylar sayfa boyunu değiştirince ölçüler yenilensin
    const resized = new ResizeObserver(() => ScrollTrigger.refresh(true))
    resized.observe(document.getElementById('page')!)

    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      const l = new Lenis({ lerp: 0.1 })
      lenis = l
      const raf = (t: number) => l.raf(t * 1000)
      l.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(raf)
      gsap.ticker.lagSmoothing(0)
      return () => {
        gsap.ticker.remove(raf)
        l.destroy()
        lenis = null
      }
    })
    return () => {
      document.removeEventListener('click', onClick)
      resized.disconnect()
      mm.revert()
    }
  }, [])
}

/** Açık katman: scroll'u kilitler, sayfayı inert yapar, Esc ile kapanır, odağı geri verir. */
export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const page = document.getElementById('page')!
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    openModals++
    page.inert = true
    document.documentElement.style.overflow = 'hidden'
    lenis?.stop()
    window.addEventListener('keydown', onKey)
    ;(ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current)?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      if (--openModals) return
      page.inert = false
      document.documentElement.style.overflow = ''
      lenis?.start()
      previous?.focus({ preventScroll: true })
    }
  }, [open])
  return ref
}
