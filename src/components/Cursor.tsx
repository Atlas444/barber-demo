import { useEffect, useRef, useState } from 'react'
import { FINE_POINTER, gsap, matches } from '../lib/scroll'

/** Sistem imleci kalır; halka ona eşlik eder, `data-cursor` etiketini içeriği örtmeden yanda gösterir. */
export function Cursor() {
  const [enabled] = useState(() => matches(FINE_POINTER))
  const root = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!enabled) return
    const ctx = gsap.context(() => {
      const el = root.current!
      gsap.set(el, { xPercent: -50, yPercent: -50 })
      const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' })
      const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' })
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        x(e.clientX)
        y(e.clientY)
        const target = e.target instanceof Element ? e.target : null
        const text = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor
        if (text) label.current!.textContent = text
        el.dataset.state = text ? 'label' : target?.closest('a,button,input') ? 'hover' : 'idle'
      }
      const hide = () => { el.dataset.state = 'off' }
      window.addEventListener('pointermove', move, { passive: true })
      document.documentElement.addEventListener('pointerleave', hide)
      return () => {
        window.removeEventListener('pointermove', move)
        document.documentElement.removeEventListener('pointerleave', hide)
      }
    })
    return () => ctx.revert()
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={root} data-state="off" aria-hidden className="group pointer-events-none fixed left-0 top-0 z-[95] grid size-24 place-items-center transition-opacity duration-300 data-[state=off]:opacity-0">
      <span className="col-start-1 row-start-1 size-24 scale-[.32] rounded-full border-[3px] border-gold/70 transition-all duration-500 ease-out-expo group-data-[state=hover]:scale-50 group-data-[state=label]:scale-[.8] group-data-[state=label]:border group-data-[state=label]:translate-x-11 group-data-[state=label]:translate-y-11 group-data-[state=label]:bg-ink/85" />
      <span ref={label} className="relative col-start-1 row-start-1 font-mono text-[11px] text-gold opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-data-[state=label]:translate-x-11 group-data-[state=label]:translate-y-11 group-data-[state=label]:opacity-100" />
    </div>
  )
}
