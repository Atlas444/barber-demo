import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useModal } from '../lib/scroll'
import { expo } from './ui'

const curtain = { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const }
export interface LightboxStart { index: number; from: string }

/** Tıklanan kartın sınırlarından tam ekrana açılmak için başlangıç kırpması. */
export function startFrom(card: HTMLElement, index: number): LightboxStart {
  const r = card.getBoundingClientRect()
  const px = (n: number) => `${Math.max(0, n)}px`
  return { index, from: `inset(${px(r.top)} ${px(window.innerWidth - r.right)} ${px(window.innerHeight - r.bottom)} ${px(r.left)})` }
}

interface Props {
  start: LightboxStart | null
  titles: string[]
  art: (i: number) => ReactNode
  body: (i: number, close: () => void) => ReactNode
  onClose: () => void
  /** Görselin kapladığı sütun */
  columns?: string
}

export function Lightbox(props: Props) {
  return createPortal(<AnimatePresence>{props.start && <Panel key="lightbox" {...props} start={props.start} />}</AnimatePresence>, document.body)
}

function Panel({ start, titles, art, body, onClose, columns = 'lg:grid-cols-2' }: Props & { start: LightboxStart }) {
  const [[i, dir], set] = useState([start.index, 1])
  const ref = useModal(true, onClose)
  const go = (d: number) => set(([n]) => [(n + d + titles.length) % titles.length, d])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const icon = 'grid size-11 place-items-center border border-line bg-ink/80 transition-colors hover:border-gold hover:text-gold'

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal
      aria-label={titles[i]}
      tabIndex={-1}
      data-lenis-prevent
      className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-ink"
      initial={{ clipPath: start.from }}
      animate={{ clipPath: 'inset(0px 0px 0px 0px)' }}
      exit={{ clipPath: `inset(0px 0px ${window.innerHeight}px 0px)` }}
      transition={curtain}
    >
      <div className={`grid min-h-full ${columns}`}>
        <div className="relative h-[38svh] overflow-hidden bg-coal lg:h-auto">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={i}
              custom={dir}
              className="absolute inset-0 bg-coal"
              variants={{
                in: (d: number) => ({ clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }),
                on: { clipPath: 'inset(0% 0% 0% 0%)' },
                out: { opacity: 0.99 },
              }}
              initial="in"
              animate="on"
              exit="out"
              transition={curtain}
            >
              {art(i)}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex flex-col justify-between gap-8 border-line bg-gradient-to-b from-raised to-ink p-5 max-lg:border-t lg:justify-end lg:border-l lg:p-12">
          <motion.div key={i} aria-live="polite" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: expo, delay: 0.2 }}>
            {body(i, onClose)}
          </motion.div>
          <div className="flex items-center justify-between">
            <span className="label text-mute">{String(i + 1).padStart(2, '0')} / {String(titles.length).padStart(2, '0')}</span>
            <div className="flex gap-2">
              <button type="button" className={icon} aria-label="Önceki" onClick={() => go(-1)}><ArrowLeft size={18} strokeWidth={1.5} /></button>
              <button type="button" className={icon} aria-label="Sonraki" onClick={() => go(1)}><ArrowRight size={18} strokeWidth={1.5} /></button>
            </div>
          </div>
        </div>
      </div>
      <button type="button" className={`${icon} fixed! top-4 right-4`} aria-label="Kapat" onClick={onClose}><X size={18} strokeWidth={1.5} /></button>
    </motion.div>
  )
}
