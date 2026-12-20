import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { ChevronDown, ChevronUp, Star } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { brand } from '../data/brand'
import { matches, MOTION_OK } from '../lib/scroll'
import { Count, expo, Head } from './ui'

const half = Math.ceil(brand.reviews.length / 2)
const rows = [brand.reviews.slice(0, half), brand.reviews.slice(half)]

function Review({ v }: { v: (typeof brand.reviews)[number] }) {
  return (
    <>
      <blockquote className="text-[17px] leading-snug">{v.text}</blockquote>
      <p className="mt-5 flex items-center justify-between gap-4 text-sm">
        <span><span className="font-medium">{v.name}</span> <span className="text-mute">· {v.service}</span></span>
        <span className="flex text-gold" role="img" aria-label="5 yıldız">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill="currentColor" strokeWidth={0} />)}</span>
      </p>
    </>
  )
}

const total = brand.reviews.length
const mod = (n: number, m: number) => ((n % m) + m) % m

/** `pos`: dolabın o anki (küsuratlı) konumu. Duruşta yalnızca bir kart görünür. */
function WheelCard({ i, pos, children }: { i: number; pos: MotionValue<number>; children: ReactNode }) {
  const gap = useTransform(pos, (p) => mod(i - p + total / 2, total) - total / 2)
  const y = useTransform(gap, (d) => `${d * 70}%`)
  const rotateX = useTransform(gap, (d) => Math.max(-90, Math.min(90, d * -60)))
  const opacity = useTransform(gap, (d) => Math.max(0, 1 - Math.abs(d)))
  const visibility = useTransform(opacity, (o) => (o ? 'visible' : 'hidden'))
  return <motion.li style={{ y, rotateX, opacity, visibility, transformPerspective: 900 }} className="panel col-start-1 row-start-1 flex flex-col justify-between p-5">{children}</motion.li>
}

/** Mobil: kart yukarı/aşağı sürüklenince dönen dikey dolap. */
function Wheel() {
  const pos = useMotionValue(0)
  const goal = useRef(0)
  const from = useRef(0)
  const list = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const go = (step: number) => {
    goal.current += step
    setIndex(mod(goal.current, total))
    if (matches(MOTION_OK)) animate(pos, goal.current, { duration: 0.6, ease: expo })
    else pos.set(goal.current)
  }
  const arrow = 'grid size-11 place-items-center border border-line text-gold transition-colors active:border-gold'
  return (
    <div role="group" aria-roledescription="dönen liste" aria-label="Müşteri yorumları" className="wrap mt-6 md:hidden">
      {/* touch-action parmak değmeden önce geçerli olmalı: kartta dikey jest dolabı, dışında sayfayı kaydırır */}
      <motion.ul
        ref={list}
        className="grid cursor-grab touch-pan-x touch-pinch-zoom overflow-clip select-none active:cursor-grabbing"
        onPanStart={() => { pos.stop(); from.current = pos.get() }}
        onPan={(_, { offset }) => pos.set(from.current - Math.max(-1, Math.min(1, offset.y / list.current!.offsetHeight)))}
        onPanEnd={(_, { offset, velocity }) => {
          const far = Math.abs(offset.y) > list.current!.offsetHeight * 0.2
          const flick = Math.abs(velocity.y) > 350 && offset.y * velocity.y > 0
          go(far || flick ? -Math.sign(offset.y) : 0)
        }}
      >
        {brand.reviews.map((v, i) => <WheelCard key={v.name} i={i} pos={pos}><Review v={v} /></WheelCard>)}
      </motion.ul>
      <div className="mt-3 flex items-center justify-between">
        <p aria-live="polite" className="font-mono text-sm text-mute"><span className="text-gold">{index + 1}</span> / {total}</p>
        <div className="flex gap-2">
          <button type="button" aria-label="Önceki yorum" onClick={() => go(-1)} className={arrow}><ChevronUp size={18} strokeWidth={1.75} /></button>
          <button type="button" aria-label="Sonraki yorum" onClick={() => go(1)} className={arrow}><ChevronDown size={18} strokeWidth={1.75} /></button>
        </div>
      </div>
    </div>
  )
}

export function Reviews() {
  return (
    <section id="yorumlar" tabIndex={-1} className="section overflow-clip border-t border-line bg-coal">
      <div className="wrap">
        <Head n="07" title="Müşteri Yorumları" className="mb-0">
        <dl className="grid grid-cols-3 gap-5 sm:gap-10">
          {brand.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1.5 text-[13px] text-mute">{s.label}</dt>
              <dd className="font-mono text-[clamp(1.3rem,2.2vw,1.9rem)] leading-none whitespace-nowrap text-gold">
                <Count from={0} value={s.value} format={(n) => n.toLocaleString('tr-TR', { minimumFractionDigits: s.decimals, maximumFractionDigits: s.decimals }) + s.suffix} />
              </dd>
            </div>
          ))}
        </dl>
        </Head>
      </div>
      <Wheel />
      <div className="mt-8 grid gap-3 max-md:hidden lg:mt-10">
        {rows.map((row, r) => (
          <div key={r} className={`marquee pausable motion-reduce:overflow-x-auto ${r ? 'reverse' : ''}`} style={{ '--speed': `${62 + r * 10}s` } as CSSProperties}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1}>
                {row.map((v) => (
                  <li key={v.name} className="mr-3 flex panel w-[min(80vw,380px)] shrink-0 grow flex-col justify-between p-5 transition-colors duration-500 hover:border-gold/60">
                    <Review v={v} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
