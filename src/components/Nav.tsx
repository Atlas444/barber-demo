import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { brand } from '../data/brand'
import { useBooking } from '../lib/BookingContext'
import { useModal } from '../lib/scroll'
import { Button, expo, Magnetic } from './ui'

const links = [
  ['#hizmetler', 'Hizmetler'],
  ['#ustalar', 'Ustalar'],
  ['#randevu', 'Randevu'],
  ['#mekan', 'Mekân'],
  ['#stiller', 'Stiller'],
  ['#konum', 'Konum'],
]

export function Nav() {
  const { openDrawer } = useBooking()
  const { scrollY, scrollYProgress } = useScroll()
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(false)
  const ref = useModal(open, () => setOpen(false))

  useEffect(() => scrollY.on('change', (y) => setCompact(y > 80)), [scrollY])
  // Menü açıkken masaüstü genişliğine geçilirse sayfa kilitli kalmasın
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const close = () => setOpen(false)
    mq.addEventListener('change', close)
    return () => mq.removeEventListener('change', close)
  }, [])

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div className={`absolute inset-0 border-b border-line bg-gradient-to-b from-raised/80 to-ink/70 shadow-[inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl transition-opacity duration-500 ${compact ? 'opacity-100' : 'opacity-0'}`} />
        <motion.div className="absolute inset-x-0 bottom-0 h-px origin-left bg-gold" style={{ scaleX: scrollYProgress }} />
        <div className={`wrap relative flex items-center justify-between transition-[height] duration-500 ease-out-expo ${compact ? 'h-14' : 'h-16'}`}>
          <a href="#top" className="py-2 font-brand text-[19px] whitespace-nowrap">{brand.name}</a>
          <nav aria-label="Ana menü" className="hidden gap-7 lg:flex">
            {links.map(([href, text]) => (
              <a key={href} href={href} className="group relative py-2 text-sm text-bone/75 transition-colors hover:text-bone">
                {text}
                <span className="absolute inset-x-0 bottom-1 h-px origin-right scale-x-0 bg-gold transition-transform duration-500 ease-out-expo group-hover:origin-left group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Magnetic className="max-sm:hidden">
              <Button onClick={openDrawer} className="min-h-10! px-4! text-sm!">Randevu al</Button>
            </Magnetic>
            <button type="button" aria-label="Menüyü aç" aria-expanded={open} onClick={() => setOpen(true)} className="-mr-2 grid size-11 place-items-center lg:hidden">
              <Menu strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={ref}
              role="dialog"
              aria-modal
              aria-label="Menü"
              tabIndex={-1}
              data-lenis-prevent
              className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-coal"
              initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
              animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
              exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
              transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            >
              <div className="wrap flex h-16 shrink-0 items-center justify-between">
                <span className="font-brand text-[19px]">{brand.name}</span>
                <button type="button" aria-label="Menüyü kapat" onClick={() => setOpen(false)} className="-mr-2 grid size-11 place-items-center">
                  <X strokeWidth={1.5} />
                </button>
              </div>
              <motion.nav aria-label="Mobil menü" className="wrap my-auto py-6" initial="out" animate="in" variants={{ in: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}>
                {links.map(([href, text]) => (
                  <motion.a
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className="block border-b border-line py-3.5 font-display text-[clamp(1.6rem,7.5vw,2.5rem)] leading-tight"
                    variants={{ out: { opacity: 0, y: 40 }, in: { opacity: 1, y: 0, transition: { duration: 0.7, ease: expo } } }}
                  >
                    {text}
                  </motion.a>
                ))}
              </motion.nav>
              <div className="wrap grid gap-4 pb-8">
                <Button className="w-full" onClick={() => { setOpen(false); openDrawer() }}>Randevu al</Button>
                <a href={`tel:${brand.phone.replace(/\s/g, '')}`} className="py-2 text-center text-mute">{brand.phone}</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
