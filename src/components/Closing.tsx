import { ArrowUpRight, Copy, Navigation, Phone } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { brand } from '../data/brand'
import { hoursRows, waLink } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { gsap, MOTION_OK } from '../lib/scroll'
import { Button, Head, Lines, Magnetic, RouteLink } from './ui'

export function Location() {
  const { copy, hours } = useBooking()
  return (
    <section id="konum" tabIndex={-1} className="section border-t border-line">
      <div className="wrap">
        <Head n="08" title="Konum & İletişim" />
        <div className="panel grid lg:h-[min(58svh,480px)] lg:grid-cols-[5fr_7fr]">
          <div className="flex flex-col justify-between gap-8 p-5 lg:p-8">
            <div>
              <address className="font-display text-[clamp(1.35rem,2.2vw,1.9rem)] leading-snug not-italic">
                <RouteLink pin={false} className="items-start!">{brand.address.lines.map((l) => <span key={l} className="block">{l}</span>)}</RouteLink>
              </address>
              <dl className="mt-6 max-w-sm border-t border-line text-[15px]">
                {hoursRows(hours).map((h) => (
                  <div key={h.days} className="flex justify-between border-b border-line py-2.5"><dt className="text-mute">{h.days}</dt><dd className="font-mono text-sm">{h.time}</dd></div>
                ))}
              </dl>
            </div>
            <div className="flex flex-wrap gap-2 max-sm:*:w-full">
              <Button href={brand.mapsDirectionsUrl}><Navigation size={16} strokeWidth={1.75} /> Yol tarifi al</Button>
              <Button kind="line" onClick={() => void copy(brand.address.full, 'Adres kopyalandı')}><Copy size={16} strokeWidth={1.75} /> Adresi kopyala</Button>
              <Button kind="line" href={`tel:${brand.phone.replace(/\s/g, '')}`}><Phone size={15} strokeWidth={1.75} /> {brand.phone}</Button>
            </div>
          </div>
          <div className="relative min-h-[300px] overflow-hidden border-line max-lg:border-t lg:border-l">
            <iframe
              title={`Harita: ${brand.address.full}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(brand.address.full)}&z=16&hl=tr&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="map-dark absolute inset-0 size-full"
            />
            <div className="pointer-events-none absolute inset-0 bg-gold/10 mix-blend-multiply" />
            <div className="absolute bottom-6 left-3 border border-line bg-ink/90 px-3 py-2.5 text-sm"><RouteLink>{brand.address.lines[0]}</RouteLink></div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Closing() {
  const { openDrawer } = useBooking()
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(root)
    mm.add(MOTION_OK, () => {
      // Makas çizgi boyunca ilerlerken ağzını açıp kapatır, arkasında kesik bırakır
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'bottom bottom', scrub: true } })
      tl.fromTo('[data-cut]', { x: 0 }, { x: () => root.current!.clientWidth - 90, duration: 1 }, 0)
        .fromTo('[data-cutline]', { scaleX: 1 }, { scaleX: 0, duration: 1 }, 0)
        .fromTo('[data-type]', { yPercent: 16 }, { yPercent: 0, duration: 1 }, 0)
      for (const s of [1, -1])
        tl.fromTo(`[data-blade="${s}"]`, { rotation: 4 * s }, { rotation: 24 * s, duration: 0.125, repeat: 7, yoyo: true, svgOrigin: '50 30' }, 0)
      return () => tl.kill()
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={root} className="relative overflow-clip border-t border-line bg-coal py-12 lg:py-14">
      <div className="relative mb-8 h-12 lg:mb-10" aria-hidden>
        <span data-cutline className="absolute inset-x-0 top-1/2 h-px origin-right bg-gold/50" />
        <svg data-cut viewBox="0 0 90 60" className="absolute top-0 left-0 h-full" fill="none" stroke="#c9a96e" strokeWidth="1.8">
          {[1, -1].map((s) => (
            <g key={s} data-blade={s}>
              <path d={s > 0 ? 'M50 30L86 27L50 33.5L30 33' : 'M50 30L86 33L50 26.5L30 27'} fill="#c9a96e" />
              <ellipse cx="18" cy={s > 0 ? 35 : 25} rx="12" ry="6.5" />
            </g>
          ))}
        </svg>
      </div>
      <div data-type className="wrap flex flex-wrap items-end justify-between gap-8">
        <h2 className="font-brand text-[clamp(2.6rem,8.4vw,7.25rem)] leading-[.95]">
          <Lines lines={[<>Koltuk <span className="text-gold">hazır</span></>]} />
        </h2>
        <div className="flex flex-wrap gap-2.5 lg:pb-3">
          <Magnetic><Button onClick={openDrawer}>Randevu al</Button></Magnetic>
          <Magnetic><Button kind="line" href={waLink(`Merhaba ${brand.name}, bir sorum var.`)}>WhatsApp’tan yaz <ArrowUpRight size={18} strokeWidth={1.75} /></Button></Magnetic>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  const { services } = useBooking()
  return (
    <footer className="border-t border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5 text-sm text-mute">
        <p><span className="font-brand text-base text-bone">{brand.name}</span><span className="ml-3">{brand.descriptor}</span></p>
        <RouteLink className="py-2" />
        <ul className="flex gap-5">
          {brand.social.map((s) => (
            <li key={s.label}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-block py-3 transition-colors hover:text-gold">{s.label}</a></li>
          ))}
        </ul>
      </div>
      <div className="border-t border-line">
        {/* Seçim bandı açıkken bağlantılar altında kalmasın */}
        <div className={`wrap flex flex-wrap items-center justify-between gap-x-8 pt-2 text-[13px] text-mute ${services.length ? 'pb-20' : 'pb-2'}`}>
          <p>© {new Date().getFullYear()} {brand.name}. Tüm hakları saklıdır.</p>
          <div className="flex gap-5">
            <a href="#top" className="py-3 transition-colors hover:text-gold">Başa dön</a>
            <a href="#yonetim" className="py-3 transition-colors hover:text-gold">İşletme Girişi</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
