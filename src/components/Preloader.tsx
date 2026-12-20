import { animate, AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { brand } from '../data/brand'
import { matches, MOTION_OK } from '../lib/scroll'

export function Preloader({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(() => matches(MOTION_OK))
  const num = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!show) return onDone()
    const c = animate(0, 100, {
      duration: 0.65,
      ease: [0.5, 0, 0.2, 1],
      onUpdate: (v) => {
        if (num.current) num.current.textContent = String(Math.round(v)).padStart(2, '0')
        if (bar.current) bar.current.style.transform = `scaleX(${v / 100})`
      },
      onComplete: () => setShow(false),
    })
    return () => c.stop()
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="fixed inset-0 z-[100] flex items-end justify-between bg-coal p-[clamp(1.25rem,4vw,4rem)]"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
        >
          <span className="font-brand text-lg">{brand.name}</span>
          <span ref={num} className="font-display text-[clamp(5rem,16vw,13rem)] leading-[.75] tabular-nums text-gold">00</span>
          <span ref={bar} className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gold" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
