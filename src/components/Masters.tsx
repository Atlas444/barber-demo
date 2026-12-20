import { ArrowRight, Clock } from 'lucide-react'
import { initialsOf } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { Button, followLight, Head } from './ui'

export function Masters() {
  const { masters, setMaster, openDrawer, offReason, status, freeMasters, days } = useBooking()
  const open = status.tone === 'open'
  return (
    <section id="ustalar" tabIndex={-1} className="section border-t border-line max-md:scroll-mt-8 max-md:py-9">
      <div className="wrap">
        <Head n="02" title="Ustalar" className="mb-4 md:mb-8" />
        {!open && (
          <p className="mb-3 flex items-start gap-2.5 border border-line bg-bone/[.03] px-3 py-2.5 text-[13px] leading-snug text-mute md:mb-5 md:items-center md:px-4 md:py-3 md:text-[15px]">
            <Clock size={17} strokeWidth={1.75} className="shrink-0 text-gold" aria-hidden />
            <span><span className="font-medium text-bone">{status.label}.</span> {status.detail && `${status.detail}. `}{freeMasters.length > 0 && days.length > 0 && 'Randevunu şimdiden alabilirsin.'}</span>
          </p>
        )}
        <ul className="spotlight-group grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:gap-4" onPointerMove={followLight}>
          {masters.map((m) => {
            const reason = offReason(m.id)
            const off = reason !== undefined
            return (
              <li key={m.id} className="panel spotlight flex flex-col p-3 max-md:last:odd:col-span-2 md:p-5 transition-[translate] duration-500 ease-out-expo hover:-translate-y-1 lg:p-6">
                <div className={`flex flex-wrap items-start justify-between gap-2 md:gap-3 ${open ? '' : 'grayscale'}`}>
                  <span aria-hidden className={`ticks grid size-9 shrink-0 place-items-center font-display text-xl max-md:text-sm max-md:bg-size-[8px_1px,1px_8px] md:h-16 md:w-20 md:text-[28px] transition-opacity lg:h-20 lg:w-24 lg:text-4xl ${off || !open ? 'opacity-40' : 'text-gold'}`}>
                    {initialsOf(m)}
                  </span>
                  <div className="order-last min-w-0 flex-1 basis-full md:mt-1 lg:mt-3">
                    <h3 className="text-[15px] leading-tight md:text-2xl">{m.name}</h3>
                    {m.role && <p className="mt-0.5 text-[12px] text-gold md:mt-1 md:text-[15px]">{m.role}</p>}
                  </div>
                  <span className={`label flex shrink-0 items-center gap-1.5 border px-1.5 py-1 text-[10px]! md:gap-2 md:px-2.5 md:py-1.5 md:text-[11px]! ${!open ? 'border-line text-mute' : off ? 'border-[#c9705f]/40 text-[#e79a8b]' : 'border-line text-bone/85'}`}>
                    <span className={`size-1.5 rounded-full ${!open ? 'bg-mute' : off ? 'bg-[#c9705f]' : 'bg-[#8fbf8a]'}`} />
                    {off ? reason || 'Müsait değil' : open ? 'Müsait' : status.tone === 'break' ? 'Molada' : 'Kapalı'}
                  </span>
                </div>
                {(m.years > 0 || m.days) && (
                  <p className="mt-1.5 font-mono max-md:font-sans text-[11px] text-mute md:mt-2 md:text-[13px]">
                    {m.years > 0 && `${m.years} yıl deneyim`}{m.years > 0 && m.days && <> <span className="text-gold/60 md:mx-1.5">/</span> </>}{m.days}
                  </p>
                )}
                {m.note && <p className="mt-2 text-[12px] leading-snug text-bone/80 md:mt-3 md:text-[15px] md:leading-relaxed">{m.note}</p>}
                <ul className="mt-2 mb-3 flex flex-wrap gap-1 md:mt-3 md:mb-4 md:gap-1.5 lg:mt-4 lg:mb-5" aria-label="Öne çıktığı alanlar">
                  {m.focus.map((f) => <li key={f} className="rounded-full border border-line bg-bone/[.03] px-2 py-0.5 text-[11px] md:px-3 md:py-1 md:text-[13px]">{f}</li>)}
                </ul>
                <Button kind="line" className="mt-auto w-full max-md:px-2! max-md:text-[13px]!" disabled={off} aria-label={off ? `${m.name} şu an müsait değil` : `Bu ustayla randevu al: ${m.name}`} onClick={() => { setMaster(m.id); openDrawer() }}>
                  {off ? <><span className="md:hidden">Müsait değil</span><span className="max-md:hidden">Şu an müsait değil{reason && `: ${reason}`}</span></> : <><span className="md:hidden">Randevu al</span><span className="max-md:hidden">Bu ustayla randevu al</span> <ArrowRight size={16} strokeWidth={1.75} /></>}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
