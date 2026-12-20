import { motion } from 'framer-motion'
import { Accessibility, Armchair, Coffee, Expand, SquareParking, Wifi } from 'lucide-react'
import { useState } from 'react'
import { brand, type VenueItem } from '../data/brand'
import { Lightbox, startFrom, type LightboxStart } from './Lightbox'
import { Head, RouteLink } from './ui'
import { VenueDrawing } from './VenueDrawing'

const icons = { door: Accessibility, chair: Armchair, coffee: Coffee, wifi: Wifi, parking: SquareParking }
const filters = [['all', 'Tümü'], ['dis', 'Dış Cephe'], ['ic', 'İç Mekân']] as const

/** Fotoğraf yüklenirse onu, yoksa çizimi gösterir. */
function VenueImage({ item, className = '' }: { item: VenueItem; className?: string }) {
  const [photo, setPhoto] = useState<'loading' | 'ok' | 'missing'>('loading')
  return (
    <div className={`absolute inset-0 ${className}`}>
      {photo !== 'ok' && <VenueDrawing name={item.art} className="absolute inset-0 size-full" />}
      {photo !== 'missing' && (
        <img src={item.image} alt="" loading="lazy" decoding="async" onLoad={() => setPhoto('ok')} onError={() => setPhoto('missing')} className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${photo === 'ok' ? '' : 'opacity-0'}`} />
      )}
    </div>
  )
}

const span = (filter: string, i: number) => {
  if (filter === 'dis' || i === 0) return filter === 'dis' ? 'lg:col-span-4 lg:row-span-2' : 'lg:col-span-2 lg:row-span-2'
  return filter === 'ic' || i === 1 ? 'lg:col-span-2' : 'lg:col-span-1'
}

export function Venue() {
  const [filter, setFilter] = useState<(typeof filters)[number][0]>('all')
  const [active, setActive] = useState<LightboxStart | null>(null)
  const list = brand.venue.filter((v) => filter === 'all' || v.area === filter)

  return (
    <section id="mekan" tabIndex={-1} className="section border-t border-line">
      <div className="wrap">
        <Head n="04" title="Mekân & Stüdyo" className="mb-5 lg:mb-6">
          <div role="group" aria-label="Mekân filtresi" className="flex border border-line bg-ink/50">
            {filters.map(([id, text]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`relative min-h-11 px-4 text-sm font-medium whitespace-nowrap transition-colors duration-300 ${filter === id ? 'text-ink' : 'text-bone/75 hover:text-bone'}`}>
                {filter === id && <motion.span layoutId="venue-tab" className="absolute inset-0 bg-gold" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <span className="relative">{text}</span>
              </button>
            ))}
          </div>
        </Head>

        <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 lg:mx-0 lg:grid lg:h-[min(54svh,460px)] lg:grid-cols-4 lg:grid-rows-2 lg:overflow-visible lg:px-0">
          {list.map((v, i) => (
            <motion.li key={v.title + filter} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: i * 0.05 }} className={`h-60 w-[82vw] max-w-[420px] shrink-0 snap-start lg:h-auto lg:w-auto lg:max-w-none ${span(filter, i)}`}>
              <button type="button" data-cursor="İNCELE" onClick={(e) => setActive(startFrom(e.currentTarget, brand.venue.indexOf(v)))} className="group relative block size-full overflow-hidden border border-line bg-ink text-left transition-colors duration-500 hover:border-gold/60">
                <VenueImage item={v} className="transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink via-ink/85 to-transparent p-4 pt-12">
                  <span className="font-display text-[17px] leading-tight">{v.title}</span>
                  <Expand size={16} strokeWidth={1.75} className="shrink-0 text-gold" />
                </span>
              </button>
            </motion.li>
          ))}
        </ul>

        <div className="panel mt-3 flex flex-wrap items-center gap-x-7 gap-y-2.5 px-4 py-3.5 text-sm max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-3 max-sm:gap-y-4 max-sm:py-5 max-sm:text-[13px] text-bone/85">
          {brand.venueFeatures.map(({ icon, text }) => {
            const Icon = icons[icon]
            return <span key={text} className="inline-flex items-center gap-2"><Icon size={16} strokeWidth={1.5} className="text-gold" aria-hidden />{text}</span>
          })}
          <RouteLink className="py-2 lg:ml-auto">Yol Tarifi Al</RouteLink>
        </div>
      </div>

      <Lightbox
        start={active}
        titles={brand.venue.map((v) => v.title)}
        onClose={() => setActive(null)}
        columns="lg:grid-cols-[2.2fr_1fr]"
        art={(i) => <VenueImage key={i} item={brand.venue[i]} />}
        body={(i) => (
          <>
            <h2 className="text-[clamp(1.6rem,2.6vw,2.4rem)] leading-tight">{brand.venue[i].title}</h2>
            <p className="mt-4 leading-relaxed text-bone/80">{brand.venue[i].note}</p>
            <RouteLink className="mt-5 py-2 text-sm">{brand.address.full}</RouteLink>
          </>
        )}
      />
    </section>
  )
}
