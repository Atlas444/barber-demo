import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Crown, Droplets, Gem, Plus, Scissors, Sparkles, Slice } from 'lucide-react'
import { useState } from 'react'
import type { Category, Service } from '../data/brand'
import { badgeText, formatTL } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { expo, followLight, Head } from './ui'

const icons = { scissors: Scissors, beard: Slice, crown: Crown, droplets: Droplets, mask: Sparkles, gem: Gem }
export const tabs: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'sac', label: 'Saç' },
  { id: 'sakal', label: 'Sakal' },
  { id: 'bakim', label: 'Bakım' },
  { id: 'vip', label: 'VIP' },
]

function Card({ service: s }: { service: Service }) {
  const { ids, catalog, toggle } = useBooking()
  const badge = badgeText(s, catalog)
  const on = ids.includes(s.id)
  const Icon = icons[s.icon] ?? Scissors
  return (
    <article className={`panel spotlight hidden h-full flex-col p-4 md:flex transition-[border-color,translate] duration-500 ease-out-expo hover:-translate-y-0.5 ${s.featured ? 'border-gold/60! bg-[linear-gradient(180deg,#2a2317,#14120f_75%)]!' : on ? 'border-gold/50!' : ''}`}>
      {badge && (
        <p className={`absolute -top-2.5 left-4 z-10 px-2 py-0.5 font-mono text-[11px] font-medium ${s.featured ? 'bg-gold text-ink' : 'border border-gold/50 bg-coal text-gold'}`}>{badge}</p>
      )}
      <div className="flex items-start gap-3">
        <Icon size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-gold" aria-hidden />
        <h3 className="min-w-0 flex-1 text-[17px] leading-snug">{s.name}</h3>
        <span className="shrink-0 border border-line bg-bone/[.04] px-2 py-0.5 font-mono text-xs">{s.minutes} dk</span>
      </div>
      <p className="mt-2 text-sm leading-normal text-[#bdb5a6]">{s.description}</p>
      {s.features.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="İçerik">
        {s.features.map((f) => <li key={f} className="rounded-full border border-line bg-bone/[.03] px-2.5 py-0.5 text-[13px] text-bone/85">{f}</li>)}
      </ul>}
      {s.details && <details className="group/more relative z-10 mt-2">
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[13px] text-mute transition-colors hover:text-gold [&::-webkit-details-marker]:hidden">
          Neler dahil? <ChevronDown size={14} strokeWidth={1.75} className="transition-transform duration-300 group-open/more:rotate-180" />
        </summary>
        <p className="pb-2 text-[13px] leading-relaxed text-bone/80">{s.details}</p>
      </details>}
      <div className="relative z-10 mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="font-display text-xl tabular-nums">{formatTL(s.price)}</span>
        <button
          type="button"
          aria-pressed={on}
          aria-label={`${s.name}: ${on ? 'seçildi, çıkar' : 'ekle'}`}
          onClick={() => toggle(s.id)}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-300 ${on ? 'border-gold bg-gold text-ink' : 'border-bone/25 hover:border-gold hover:text-gold'}`}
        >
          {on ? <><Check size={15} strokeWidth={2.25} /> Seçildi</> : <><Plus size={15} strokeWidth={2} /> Ekle</>}
        </button>
      </div>
    </article>
  )
}

/** Mobil: ince satır; dokununca açıklama ve içerik açılır. */
function Row({ service: s }: { service: Service }) {
  const { ids, catalog, toggle } = useBooking()
  const badge = badgeText(s, catalog)
  const on = ids.includes(s.id)
  return (
    <article className={`panel relative md:hidden ${s.featured ? 'border-gold/60! bg-[linear-gradient(180deg,#2a2317,#14120f_75%)]!' : on ? 'border-gold/50!' : ''}`}>
      <details className="group/more">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 py-2 pr-14 pl-3 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm leading-tight tracking-tight">{s.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-mute">
              {s.minutes} dk
              {badge && <span className="text-gold">· {badge.split(' · ').at(-1)}</span>}
              <ChevronDown size={13} strokeWidth={1.75} className="transition-transform duration-300 group-open/more:rotate-180" aria-hidden />
            </p>
          </div>
          <span className="shrink-0 font-display text-[15px] tabular-nums">{formatTL(s.price)}</span>
        </summary>
        <div className="border-t border-line px-3 py-2.5 text-[13px] leading-normal">
          <p className="text-[#bdb5a6]">{s.description} {s.details}</p>
          <p className="mt-1.5 text-bone/85">{s.features.join(' · ')}</p>
        </div>
      </details>
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${s.name}: ${on ? 'seçildi, çıkar' : 'ekle'}`}
        onClick={() => toggle(s.id)}
        className="absolute top-1.5 right-1.5 grid size-11 place-items-center"
      >
        <span className={`grid size-8 place-items-center rounded-full border transition-colors duration-300 ${on ? 'border-gold bg-gold text-ink' : 'border-bone/25'}`}>
          {on ? <Check size={15} strokeWidth={2.25} /> : <Plus size={15} strokeWidth={2} />}
        </span>
      </button>
    </article>
  )
}

export function Services() {
  const { catalog } = useBooking()
  const [pick, setTab] = useState<Category | 'all'>('all')
  // Panelden boşaltılan kategorinin sekmesi görünmez
  const shown = tabs.filter((t) => t.id === 'all' || catalog.some((s) => s.categories.includes(t.id as Category)))
  const tab = shown.some((t) => t.id === pick) ? pick : 'all'
  const list = catalog.filter((s) => tab === 'all' || s.categories.includes(tab))

  return (
    <section id="hizmetler" tabIndex={-1} className="section border-t border-line bg-coal max-md:scroll-mt-8 max-md:py-9">
      <div className="wrap">
        <Head n="01" title="Hizmetler ve Fiyatlar" className="mb-4 md:mb-7">
          <div role="group" aria-label="Hizmet filtresi" className="flex rounded-full border border-line bg-ink/60 p-1 max-sm:w-full">
            {shown.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`relative min-h-10 flex-auto rounded-full px-2 text-sm font-medium whitespace-nowrap transition-colors duration-300 sm:px-5 ${tab === t.id ? 'text-ink' : 'text-bone/75 hover:text-bone'}`}
              >
                {tab === t.id && <motion.span layoutId="service-tab" className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </Head>
        <ul className="spotlight-group relative grid grid-cols-1 gap-x-4 gap-y-1.5 md:grid-cols-2 md:gap-y-5 lg:grid-cols-3" onPointerMove={followLight}>
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((s) => (
              <motion.li key={s.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: expo }}>
                <Row service={s} />
                <Card service={s} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </section>
  )
}
