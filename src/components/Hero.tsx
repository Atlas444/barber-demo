import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { brand } from '../data/brand'
import { useBooking } from '../lib/BookingContext'
import { ANY_MASTER, candidatesOf, hoursOn, hoursRows, initialsOf, slotsFor } from '../lib/booking'
import { gsap, matches, MOTION_OK } from '../lib/scroll'
import { Ambient } from './Ambient'
import { Button, expo, Lines, Magnetic, RouteLink } from './ui'

const cta = 'group/cta min-h-13.5! w-full px-4! text-base! md:px-7!'
const tones: Record<string, string> = { open: 'bg-[#8fbf8a]', break: 'bg-gold', closed: 'bg-[#c9705f]' }

function Dot({ tone }: { tone: string }) {
  return (
    <span className={`relative size-2 shrink-0 rounded-full ${tones[tone]}`}>
      {tone === 'open' && <span className={`absolute inset-0 animate-ping rounded-full ${tones.open}`} />}
    </span>
  )
}

function MasterBadges({ className }: { className: string }) {
  const { masters, offReason, status } = useBooking()
  const open = status.tone === 'open'
  return (
    <ul className="flex flex-wrap justify-end gap-1.5">
      {masters.map((m) => {
        const off = offReason(m.id) !== undefined
        return (
          <li key={m.id} title={`${m.name}: ${!open ? status.label.toLocaleLowerCase('tr') : off ? 'şu an müsait değil' : 'müsait'}`} className={`grid place-items-center border font-display ${className} ${off || !open ? 'border-line text-mute/60' : 'border-gold/50 text-gold'}`}>
            {initialsOf(m)}
          </li>
        )
      })}
    </ul>
  )
}

/** Dükkân kapalı veya moladayken "müsait" sayısı yanıltır, yerine kısa not yazar. */
function MasterCount() {
  const { masters, freeMasters, status } = useBooking()
  if (status.tone !== 'open') return <span className="text-mute">Ustalar dinleniyor</span>
  return <><span className="font-mono text-gold">{freeMasters.length}/{masters.length}</span> usta müsait</>
}

/** Yönetim panelindeki değişiklikler bu karta anında yansır. */
function LiveCard() {
  const { now, hours, mode, status, days, availability, bookings, freeMasters } = useBooking()
  const today = mode === 'closed' ? null : hoursOn(hours, now.dateKey)
  const next = days
    .map((d) => ({ d, slot: slotsFor(d, 30, now, hours, availability.interval, availability.closedSlots[d.key], bookings, candidatesOf(availability, ANY_MASTER)).find((s) => s.free) }))
    .find((x) => x.slot)
  const rows = [
    ['Bugün', today ? `${today.open}–${today.close}` : 'Kapalı'],
    ['En erken randevu', next && freeMasters.length ? `${next.d.name} ${next.slot!.time}` : 'Şu an yok'],
  ]
  return (
    <aside aria-label="Canlı stüdyo durumu" className="panel p-6">
      <p className="label text-gold">Canlı stüdyo</p>
      <p role="status" className="mt-3 flex items-center gap-3 font-display text-2xl"><Dot tone={status.tone} />{status.label}</p>
      <p className="mt-1 text-sm text-mute">{status.detail}</p>
      <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
        <p className="shrink-0 font-medium"><MasterCount /></p>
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
  const { hours, status } = useBooking()
  const root = useRef<HTMLElement>(null)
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
            <motion.p className="flex items-center gap-3 text-[11px] font-medium tracking-[.2em] text-gold uppercase md:text-xs" {...appear(0.4)}>
              <span aria-hidden className="h-px w-8 shrink-0 bg-gradient-to-r from-transparent to-gold md:w-12" />{brand.descriptor}
            </motion.p>
            {/* Geniş ekranda durum sağdaki kartta, mobilde alttaki kartta yazar */}
            <motion.p role="status" className="label mt-5 hidden flex-wrap md:inline-flex lg:hidden items-center gap-x-2.5 gap-y-1 border border-line bg-ink/60 px-3 py-2" {...appear(0.4)}>
              <Dot tone={status.tone} />
              <span>{status.label}</span>
              <span className="text-mute">{status.detail}</span>
            </motion.p>
          </div>

          <h1 className="mt-4 font-brand text-[clamp(2.75rem,13vw,5.5rem)] leading-none md:mt-6 md:leading-[.95] lg:text-[clamp(4rem,min(6.6vw,13svh),6.25rem)]">
            {brand.heroLines.map((line, i) => (
              <span key={line} data-line={i} className="block">
                <Lines show={ready} delay={0.05 + i * 0.1} lines={[i ? <span className="bg-gradient-to-br from-[#f3dfb4] via-gold to-[#9a7a42] bg-clip-text pr-[.08em] font-semibold text-transparent italic">{line}</span> : line]} />
              </span>
            ))}
          </h1>

          <div data-fade>
            <motion.div {...appear(0.5)}>
              <p className="mt-4 max-w-[30ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-relaxed text-balance text-bone/80 md:mt-6">{brand.intro}</p>
              <div className="mt-6 flex flex-wrap gap-2.5 max-md:*:flex-1 max-md:[&_a]:w-full md:mt-7">
                <Magnetic>
                  <Button href="#randevu" className={`${cta} bg-linear-to-b from-[#ecd5a3] via-gold to-[#ac8a4e] font-semibold! shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_14px_34px_-14px_rgba(201,169,110,.75)] hover:brightness-110`}>
                    Randevu al <ArrowRight size={18} strokeWidth={2} className="transition-transform duration-300 group-hover/cta:translate-x-1" />
                  </Button>
                </Magnetic>
                <Magnetic><Button kind="line" href="#stil-bulucu" className={`${cta} border-gold/45! bg-ink/40! text-[#ecd5a3]! backdrop-blur-sm hover:border-gold! hover:bg-gold/10!`}>Stilini bul</Button></Magnetic>
              </div>
              <div role="status" className="mt-3 flex items-center justify-between gap-4 border border-gold/35 bg-raised/50 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.07)] backdrop-blur-md md:hidden">
                <div className="min-w-0">
                  <p className="flex items-center gap-2.5 text-[15px] font-medium"><Dot tone={status.tone} />{status.label}</p>
                  <p className="mt-1.5 text-[13px] leading-tight text-mute">{status.detail}</p>
                </div>
                <div className="flex max-w-[60%] shrink-0 flex-col items-end gap-1.5">
                  <MasterBadges className="h-6 w-8 text-[10px]" />
                  <p className="text-[13px] leading-tight"><MasterCount /></p>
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
