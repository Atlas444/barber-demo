import { animate, motion, useInView } from 'framer-motion'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { useEffect, useRef, type ComponentProps, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { brand } from '../data/brand'
import { FINE_POINTER, gsap, matches, MOTION_OK } from '../lib/scroll'

export const expo = [0.16, 1, 0.3, 1] as const

/** Maskeli satır satır başlık. Dolgu, Ğ/İ işaretleri ve alt uzantılar kırpılmasın diye. */
export function Lines({ lines, show, delay = 0 }: { lines: ReactNode[]; show?: boolean; delay?: number }) {
  const when = show === undefined ? { whileInView: 'in', viewport: { once: true, amount: 0.4 } } : { animate: show ? 'in' : 'out' }
  return (
    <motion.span className="block" initial="out" {...when}>
      {lines.map((line, i) => (
        <span key={i} className="-my-[.16em] block overflow-hidden py-[.16em] pr-[.06em]">
          <motion.span
            className="block"
            variants={{ out: { y: '125%' }, in: { y: '0%', transition: { duration: 1.1, ease: expo, delay: delay + i * 0.09 } } }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}

/** `.spotlight-group` içindeki kartlara imlecin yerini verir. */
export function followLight(e: ReactPointerEvent<HTMLElement>) {
  for (const card of e.currentTarget.querySelectorAll<HTMLElement>('.spotlight')) {
    const r = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${e.clientX - r.left}px`)
    card.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
}

/** İmleç yaklaşınca hafifçe çekilen sarmalayıcı; dokunmatikte etkisiz. */
export function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!matches(FINE_POINTER) || !matches(MOTION_OK)) return
    const ctx = gsap.context(() => {
      const el = ref.current!
      const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' })
      const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' })
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        x((e.clientX - r.left - r.width / 2) * 0.25)
        y((e.clientY - r.top - r.height / 2) * 0.35)
      }
      const leave = () => { x(0); y(0) }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      return () => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
      }
    })
    return () => ctx.revert()
  }, [])
  return <div ref={ref} className={`inline-block ${className}`}>{children}</div>
}

const base =
  'group/btn relative inline-flex min-h-11 items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap px-5 text-[15px] font-medium transition-[color,border-color,background-color,opacity,scale] duration-300 active:scale-[.98] disabled:opacity-40'
const kinds = {
  gold: 'bg-gold text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.35)] hover:bg-[#d8bb84]',
  line: 'border border-bone/20 bg-bone/[.03] text-bone hover:border-gold hover:text-gold',
}

export function Button({ kind = 'gold', className = '', children, href, ...rest }: ComponentProps<'button'> & { kind?: keyof typeof kinds; href?: string }) {
  const cls = `${base} ${kinds[kind]} ${className}`
  const inner = (
    <>
      {kind === 'gold' && !rest.disabled && <span aria-hidden className="sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />}
      <span className="relative inline-flex items-center gap-2.5">{children}</span>
    </>
  )
  if (!href) return <button type="button" className={cls} {...rest}>{inner}</button>
  return <a href={href} className={cls} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>{inner}</a>
}

/** Adresin geçtiği her yer: Google Haritalar yol tarifini açar. */
export function RouteLink({ children = brand.address.full, className = '', pin = true, tabIndex }: { children?: ReactNode; className?: string; pin?: boolean; tabIndex?: number }) {
  return (
    <a href={brand.mapsDirectionsUrl} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex} title="Google Haritalar’da yol tarifi aç" className={`group/route inline-flex items-center gap-2 transition-colors hover:text-gold ${className}`}>
      {pin && <MapPin size={15} strokeWidth={1.75} className="shrink-0 text-gold" />}
      <span className="underline decoration-gold/50 decoration-1 underline-offset-4 transition-colors group-hover/route:decoration-gold">{children}</span>
      <ArrowUpRight size={15} strokeWidth={1.75} className="shrink-0 transition-transform duration-300 group-hover/route:translate-x-0.5 group-hover/route:-translate-y-0.5" />
    </a>
  )
}

/** Bölüm başlığı: numara + maskeli başlık + sağda isteğe bağlı açıklama/araç */
export function Head({ n, title, children, className = 'mb-8' }: { n: string; title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-10 gap-y-4 ${className}`}>
      <div className="flex items-baseline gap-4">
        <span className="label text-gold" aria-hidden>{n}</span>
        <h2 className="h-section font-brand"><Lines lines={[title]} /></h2>
      </div>
      {children}
    </div>
  )
}

/** Değer değişince eskiden yeniye sayar. */
export function Count({ value, format, from }: { value: number; format: (n: number) => string; from?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.6 })
  const shown = useRef(from ?? value)
  useEffect(() => {
    if (!seen) return
    const write = (n: number) => {
      shown.current = n
      if (ref.current) ref.current.textContent = format(n)
    }
    if (!matches(MOTION_OK)) return write(value)
    const c = animate(shown.current, value, { duration: from === undefined ? 0.6 : 1.8, ease: expo, onUpdate: write })
    return () => c.stop()
  }, [value, seen])
  return <span ref={ref} className="tabular-nums">{format(shown.current)}</span>
}
