import { motion } from 'framer-motion'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { brand } from '../data/brand'
import { useBooking } from '../lib/BookingContext'
import { hoursOn, hoursRows, openStatus, slotsFor } from '../lib/booking'
import { gsap, matches, MOTION_OK } from '../lib/scroll'
import { Ambient } from './Ambient'
import { Button, expo, Lines, Magnetic, RouteLink } from './ui'

const tones: Record<string, string> = { open: 'bg-[#8fbf8a]', break: 'bg-gold', closed: 'bg-[#c9705f]' }

function Dot({ tone }: { tone: string }) {
  return (
    <span className={`relative size-2 shrink-0 rounded-full ${tones[tone]}`}>
      {tone === 'open' && <span className={`absolute inset-0 animate-ping rounded-full ${tones.open}`} />}
    </span>
  )
}

function MasterBadges({ className }: { className: string }) {
  const { offReason } = useBooking()
  return (
    <ul className="flex gap-1.5">
      {brand.masters.map((m) => {
        const off = offReason(m.id) !== undefined
        return (
          <li key={m.id} title={`${m.name}: ${off ? 'şu an müsait değil' : 'müsait'}`} className={`grid place-items-center border font-display ${className} ${off ? 'border-line text-mute/60' : 'border-gold/50 text-gold'}`}>
            {m.name.split(' ').map((w) => w[0]).join('')}
          </li>
        )
      })}
    </ul>
  )
}

/** Yönetim panelindeki değişiklikler bu karta anında yansır. */
function LiveCard() {
  const { now, hours, mode, days, availability, freeMasters } = useBooking()
  const status = openStatus(now, hours, mode)
  const today = mode === 'closed' ? null : hoursOn(hours, now.dateKey)
  const next = days
    .map((d) => ({ d, slot: slotsFor(d, 30, now, hours, availability.interval, availability.closedSlots[d.key]).find((s) => s.free) }))
    .find((x) => x.slot)
  const rows = [
    ['Bugün', today ? `${today.open}–${today.close}` : 'Kapalı'],
    ['En erken randevu', next && freeMasters.length ? `${next.d.name} ${next.slot!.time}` : 'Şu an yok'],
  ]
  return (
    <aside aria-label="Canlı stüdyo durumu" className="panel p-6">
      <p className="label text-gold">Canlı stüdyo</p>
      <p className="mt-3 flex items-center gap-3 font-display text-2xl"><Dot tone={status.tone} />{status.label}</p>
      <p className="mt-1 text-sm text-mute">{status.detail}</p>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <p className="font-medium"><span className="font-mono text-gold">{freeMasters.length}/{brand.masters.length}</span> usta müsait</p>
        <MasterBadges className="size-9 text-xs" />
      </div>
      <dl className="mt-4 border-t border-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-line py-2.5"><dt className="text-mute">{k}</dt><dd className="font-mono">{v}</dd></div>
        ))}
      </dl>
      <a href="#hizmetler" className="group/link mt-4 inline-flex items-center gap-2 py-1 text-[15px] font-medium text-gold">
        Hizmetleri Gör <ArrowRight size={16} strokeWidth={1.75} className="transition-transform duration-300 group-hover/link:translate-x-1" />
      </a>
    </aside>
  )
}

export function Hero({ ready }: { ready: boolean }) {
  const { now, hours, mode, freeMasters } = useBooking()
  const root = useRef<HTMLElement>(null)
  const status = openStatus(now, hours, mode)
  const rows = hoursRows(hours)
  const openHours = rows.find((r) => r.time !== 'Kapalı') ?? rows[0]

  useLayoutEffect(() => {
    if (!matches(MOTION_OK)) return
    const el = root.current!
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
        .to('[data-line="0"]', { xPercent: -5 }, 0)
        .to('[data-line="1"]', { xPercent: 5 }, 0)
        .to('[data-fade]', { opacity: 0, y: -30 }, 0)
    }, el)
    return () => ctx.revert()
  }, [])

  const appear = (delay: number) => ({ initial: { opacity: 0 }, animate: { opacity: ready ? 1 : 0 }, transition: { duration: 0.8, delay } })

  return (
    <section ref={root} id="top" tabIndex={-1} className="relative flex min-h-svh flex-col overflow-clip pt-16">
      <Ambient />
      <div className="wrap relative grid flex-1 content-center items-center gap-12 py-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div data-fade>
            <motion.p role="status" className="label inline-flex max-md:hidden flex-wrap items-center gap-x-2.5 gap-y-1 border border-line bg-ink/60 px-3 py-2" {...appear(0.4)}>
              <Dot tone={status.tone} />
              <span>{status.label}</span>
              <span className="text-mute">{status.detail}</span>
            </motion.p>
          </div>

          <h1 className="font-brand text-[clamp(2.75rem,13vw,5.5rem)] leading-none md:mt-6 md:leading-[.95] lg:text-[clamp(4rem,min(6.6vw,13svh),6.25rem)]">
            {brand.heroLines.map((line, i) => (
              <span key={line} data-line={i} className="block">
                <Lines show={ready} delay={0.05 + i * 0.1} lines={[line]} />
              </span>
            ))}
          </h1>

          <div data-fade>
            <motion.div {...appear(0.5)}>
              <p className="mt-4 max-w-[36ch] md:mt-6 text-[clamp(1.0625rem,1.5vw,1.25rem)] leading-relaxed text-bone/85">{brand.intro}</p>
              <div className="mt-6 flex flex-wrap gap-2.5 max-md:*:flex-1 max-md:[&_a]:w-full md:mt-7">
                <Magnetic><Button href="#randevu">Randevu al</Button></Magnetic>
                <Magnetic><Button kind="line" href="#stil-bulucu">Stilini bul <ArrowDown size={16} strokeWidth={1.75} /></Button></Magnetic>
              </div>
              <div role="status" className="mt-3 flex items-center justify-between gap-4 border border-gold/35 bg-raised/50 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.07)] backdrop-blur-md md:hidden">
                <div className="min-w-0">
                  <p className="flex items-center gap-2.5 text-[15px] font-medium"><Dot tone={status.tone} />{status.label}</p>
                  <p className="mt-1.5 text-[13px] leading-tight text-mute">{status.detail}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <MasterBadges className="h-6 w-8 text-[10px]" />
                  <p className="text-[13px] leading-tight"><span className="font-mono text-gold">{freeMasters.length}/{brand.masters.length}</span> usta müsait</p>
                </div>
              </div>
              <RouteLink className="mt-2 min-h-11 text-[15px] max-sm:text-sm md:mt-6">
                {brand.address.short} · <span className="font-medium text-gold">Yol Tarifi Al</span>
              </RouteLink>
            </motion.div>
          </div>
        </div>

        <motion.div
          className="max-lg:hidden"
          initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          animate={ready ? { clipPath: 'inset(0% 0% 0% 0%)' } : {}}
          transition={{ duration: 1.1, ease: expo, delay: 0.2 }}
        >
          <LiveCard />
        </motion.div>
      </div>

      <div className="marquee pausable relative border-y border-line bg-gradient-to-b from-raised/60 to-ink/60 py-3 text-sm text-bone/80" style={{ '--speed': '45s' } as CSSProperties}>
        {[0, 1].map((half) => (
          <div key={half} aria-hidden={half === 1}>
            {[0, 1].map((copy) =>
              [`${openHours.days} ${openHours.time}`, null, ...brand.marquee].map((item, i) => (
                <span key={`${copy}${i}`} aria-hidden={copy === 1} className={`flex items-center whitespace-nowrap ${item ? '' : 'max-md:hidden'}`}>
                  <span className="px-6">{item ?? <RouteLink tabIndex={half + copy ? -1 : undefined}>{brand.address.lines[0]}</RouteLink>}</span>
                  <span className="h-px w-6 bg-gold/60" />
                </span>
              )),
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
