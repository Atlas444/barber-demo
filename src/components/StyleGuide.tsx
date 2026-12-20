import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { brand, type Style } from '../data/brand'
import { serviceOf } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { Lightbox, startFrom, type LightboxStart } from './Lightbox'
import { Head } from './ui'

const { styles, instagramNote } = brand

export function StyleImage({ style, className = '' }: { style: Style; className?: string }) {
  return <img src={`/images/stiller/${style.id}.webp`} alt={`${style.title}, yandan görünüm`} width={800} height={1200} loading="lazy" decoding="async" className={`size-full object-cover object-[60%_22%] ${className}`} />
}

function Specs({ style, className = '' }: { style: Style; className?: string }) {
  const service = serviceOf(style, useBooking().catalog)
  const rows = [
    ['Yüz şekli', style.face],
    [style.id === 'sakal' ? 'Sakal yapısı' : 'Saç yapısı', style.hair],
    ['Bakım', style.renew],
    ...(service ? [['Süre', `Yaklaşık ${service.minutes} dk`]] : []),
  ]
  return (
    <dl className={`grid grid-cols-2 gap-x-3 gap-y-2 ${className}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="border-t border-line pt-1.5">
          <dt className="text-xs text-mute">{k}</dt>
          <dd className="text-[13px] leading-snug">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function StyleGuide() {
  const { catalog } = useBooking()
  const [active, setActive] = useState<LightboxStart | null>(null)
  return (
    <section id="stiller" tabIndex={-1} className="section border-t border-line bg-coal max-md:scroll-mt-8 max-md:py-9">
      <div className="wrap">
        <Head n="05" title="İmza Stiller & Kesim Rehberi" className="mb-4 md:mb-6">
          <p className="max-w-xs text-sm leading-relaxed text-mute">Beğendiğinin adını aklında tut, geldiğinde ustana söylemen yeter.</p>
        </Head>
        <ul className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-3 lg:gap-4">
          {styles.map((s, i) => (
            <li key={s.id}>
              <article className="panel group relative flex h-full flex-col md:grid md:min-h-[264px] md:grid-cols-[38%_1fr] transition-colors duration-500 hover:border-gold/50">
                <div className="relative overflow-hidden border-line max-md:aspect-[4/3] max-md:border-b md:border-r">
                  <StyleImage style={s} className="absolute inset-0 max-md:object-[50%_15%] transition-transform duration-700 ease-out-expo group-hover:scale-[1.05]" />
                </div>
                <div className="flex min-w-0 flex-col p-2.5 md:p-3.5 lg:p-4">
                  <h3 className="text-[14px] leading-tight md:text-[17px]">
                    <button type="button" onClick={(e) => setActive(startFrom(e.currentTarget.closest('article')!, i))} className="text-left after:absolute after:inset-0">{s.title}</button>
                  </h3>
                  <p className="mt-0.5 text-[12px] text-gold md:text-[13px]">{s.summary}</p>
                  <p className="mt-2 mb-3 text-[13px] leading-normal text-bone/80 max-md:hidden">{s.description}</p>
                  <Specs style={s} className="mt-auto max-md:hidden" />
                  <p className="mt-1 text-[11px] text-mute md:hidden">{[s.renew, serviceOf(s, catalog)?.minutes].filter(Boolean).join(' · ')}{serviceOf(s, catalog) && ' dk'}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <a href={instagramNote.url} target="_blank" rel="noopener noreferrer" className="group/ig mt-2 md:mt-4 inline-flex items-center gap-2 py-2 text-sm text-bone/80 transition-colors hover:text-gold">
          {instagramNote.text} <ArrowUpRight size={15} strokeWidth={1.75} className="transition-transform duration-300 group-hover/ig:translate-x-0.5 group-hover/ig:-translate-y-0.5" />
        </a>
      </div>

      <Lightbox
        start={active}
        titles={styles.map((s) => s.title)}
        onClose={() => setActive(null)}
        art={(i) => <StyleImage style={styles[i]} />}
        body={(i) => (
          <>
            <h2 className="h-section">{styles[i].title}</h2>
            <p className="mt-2 text-gold">{styles[i].summary}</p>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-bone/80">{styles[i].description}</p>
            <Specs style={styles[i]} className="mt-6 max-w-lg" />
          </>
        )}
      />
    </section>
  )
}
