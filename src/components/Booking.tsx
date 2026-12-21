import { AnimatePresence, LayoutGroup, motion, useInView } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Copy, Info, MessageCircle, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ANY_MASTER, bookingHints, bookingMessage, dayName, formatTL, hoursRows, initialsOf, waLink } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { useModal } from '../lib/scroll'
import { book } from '../services/availability'
import { ServiceRow } from './ServiceRow'
import { Button, Count, expo, Head } from './ui'

const steps = ['Hizmet', 'Usta', 'Gün ve saat']
const option = (on: boolean) =>
  `flex w-full items-center gap-4 border px-4 py-3 text-left transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'border-gold bg-gold/10' : 'border-line hover:border-bone/30'}`

/** Birbirini kapsayan seçimlerde bilgi verir, ilerlemeyi engellemez. */
function Hints() {
  const { ids, catalog, offer, swap } = useBooking()
  return (
    <div role="status" className="shrink-0">
      <AnimatePresence initial={false}>
        {bookingHints(ids, catalog, offer).map((h) => (
          <motion.div key={h.text} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: expo }} className="overflow-hidden">
            <div className="flex items-center gap-3 border-t border-[#d9a441]/45 bg-[#d9a441]/10 px-5 py-2.5 lg:px-6">
              <Info size={17} strokeWidth={1.75} className="shrink-0 text-[#e5b965]" aria-hidden />
              <p className="min-w-0 flex-1 text-[13px] leading-snug text-bone/90">{h.text}</p>
              <button type="button" onClick={() => swap(h.remove, h.add)} className="min-h-10 shrink-0 border border-[#d9a441]/60 px-3 text-[13px] font-medium text-[#f0cd86] transition-colors hover:bg-[#d9a441] hover:text-ink">{h.action}</button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** Saat ayrıldı. WhatsApp açılmadıysa veya mesaj gönderilmediyse buradan yeniden açılır. */
function Booked({ focus }: { focus: boolean }) {
  const { booked, setBooked, copy } = useBooking()
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true })
  }, [focus])
  const { summary, text } = booked!
  return (
    <div role="status" className="flex min-h-0 flex-1 flex-col justify-center gap-4 overflow-y-auto p-5 lg:p-6">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center bg-gold text-ink"><Check strokeWidth={1.75} /></span>
      <h3 ref={ref} tabIndex={-1} className="text-2xl outline-none">Bu saat sana ayrıldı</h3>
      <p className="font-medium text-gold">{summary}</p>
      <p className="text-mute">Özetin bize ulaşması için WhatsApp’taki mesajı göndermeyi unutma. Gelemeyeceksen aynı yerden yaz, saati açalım.</p>
      <div className="flex gap-2">
        <Button className="flex-1 px-3!" href={waLink(text)}><MessageCircle size={18} strokeWidth={1.75} /> WhatsApp’ı aç</Button>
        <Button kind="line" className="px-4!" aria-label="Randevu özetini kopyala" onClick={() => void copy(text, 'Randevu özeti kopyalandı')}><Copy size={18} strokeWidth={1.75} /></Button>
      </div>
      <Button kind="line" onClick={() => setBooked(null)}>Yeni randevu al</Button>
    </div>
  )
}

/** Çekmece ve sayfa içi bölüm aynı durumu paylaşır. */
function BookingFlow() {
  const b = useBooking()
  const id = useId()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [mine, setMine] = useState(false) // onay ekranında odak, randevunun alındığı yere gider
  const last = b.step === 2
  const noMaster = b.freeMasters.length === 0
  const masterIssue = noMaster ? 'Şu an müsait usta yok. Lütfen daha sonra tekrar dene.' : 'Seçtiğin usta şu an müsait değil, başka bir usta seç.'
  const freeNames = b.freeMasters.map((m) => m.name)
  const allFree = freeNames.length === b.masters.length

  const goto = (n: number) => {
    setError('')
    b.setStep(n)
  }
  /** Eksik varsa ilgili adıma götürür; yoksa saati ayırır ve WhatsApp mesajını açar. */
  const confirm = async () => {
    const checks: [boolean, number, string][] = [
      [b.services.length > 0, 0, 'Devam etmek için en az bir hizmet seç.'],
      [b.masterOk, 1, masterIssue],
      [!!b.slot, 2, 'Randevu için bir saat seç.'],
      [!!b.name.trim(), 2, 'Adını ve soyadını yaz.'],
    ]
    const missing = checks.find(([ok]) => !ok)
    if (missing) {
      b.setStep(missing[1])
      setError(missing[2])
      return
    }
    setError('')
    setSending(true)
    const { services, name } = b
    const day = b.day!
    // Kayıttan sonra açılan pencereyi tarayıcı engeller: sekme dokunuş anında açılır, adresi sonra verilir
    const tab = window.open('', '_blank')
    const result = await book({ services: b.ids, master: b.master, date: day.key, start: b.slot!, name })
    setSending(false)
    if (typeof result === 'string') {
      tab?.close()
      setError(result === 'taken' ? 'Bu saat az önce doldu, başka bir saat seç.' : 'Randevu kaydedilemedi. Bağlantını kontrol edip tekrar dene veya bizi ara.')
      return
    }
    const text = bookingMessage({ services, master: result.masterName, day, slot: result.start, name })
    b.setBooked({ text, summary: `${day.date} ${dayName(day.key)}, ${result.start} · ${result.masterName}` })
    b.clear()
    setMine(true)
    if (tab) {
      tab.opener = null
      tab.location.href = waLink(text)
    }
  }

  if (b.booked && !b.ids.length) return <Booked focus={mine} />

  return (
    <LayoutGroup id={id}>
      <div className="flex min-h-0 flex-1 flex-col">
        <ol className="grid shrink-0 grid-cols-3 border-b border-line">
          {steps.map((s, n) => (
            <li key={s}>
              <button type="button" aria-current={n === b.step ? 'step' : undefined} onClick={() => goto(n)} className={`relative min-h-12 w-full px-1 text-sm font-medium transition-colors ${n === b.step ? 'text-bone' : 'text-mute hover:text-bone'}`}>
                <span className="mr-1 font-mono text-gold">{n + 1}</span> {s}
                {n === b.step && <motion.span layoutId="step" className="absolute inset-x-0 -bottom-px h-0.5 bg-gold" transition={{ duration: 0.5, ease: expo }} />}
              </button>
            </li>
          ))}
        </ol>

        <div data-lenis-prevent className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-5 lg:p-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={b.step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
              {b.step === 0 && (
                <ul className="-mx-5 -my-5 divide-y divide-line lg:-mx-6">
                  {b.catalog.map((s) => <li key={s.id}><ServiceRow service={s} onToggle={() => setError('')} /></li>)}
                </ul>
              )}

              {b.step === 1 && (
                <>
                  {!b.masterOk && <p role="alert" className="mb-3 border border-[#c9705f]/40 bg-[#c9705f]/10 px-4 py-3 text-sm text-[#e79a8b]">{masterIssue}</p>}
                  <ul className="grid gap-2">
                    {[{ id: ANY_MASTER, name: 'Fark etmez', initials: '—', role: allFree || noMaster ? 'O saatte uygun olan usta' : `Müsait: ${freeNames.join(', ')}` }, ...b.masters].map((m) => {
                      const reason = b.offReason(m.id)
                      const off = m.id === ANY_MASTER ? noMaster : reason !== undefined
                      const on = b.master === m.id && !off
                      return (
                        <li key={m.id}>
                          <button type="button" aria-pressed={on} disabled={off} onClick={() => { b.setMaster(m.id); setError('') }} className={option(on)}>
                            <span aria-hidden className={`grid size-10 shrink-0 place-items-center border font-display text-sm transition-colors ${on ? 'border-gold bg-gold text-ink' : 'border-bone/20 text-gold'}`}>
                              {initialsOf(m)}
                            </span>
                            <span>
                              <span className="block font-medium">{m.name}</span>
                              <span className="text-sm text-mute">{off ? `Şu an müsait değil${reason ? `: ${reason}` : ''}` : m.role}</span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}

              {last && (
                <div className="grid gap-5">
                  <fieldset className="min-w-0">
                    <legend className="mb-2 font-medium">Gün</legend>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(98px,1fr))] gap-2">
                      {b.days.map((d) => {
                        const on = d.key === b.day?.key
                        return (
                          <button key={d.key} type="button" aria-pressed={on} onClick={() => b.setDayKey(d.key)} className={`border px-3 py-2 text-left transition-colors ${on ? 'border-gold bg-gold text-ink' : 'border-line hover:border-bone/30'}`}>
                            <span className="block text-sm">{d.name}</span>
                            <span className="block font-medium">{d.date}</span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                  <fieldset className="min-w-0">
                    <legend className="mb-2 font-medium">Başlangıç saati</legend>
                    {b.slots.length > 0 ? (
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
                        {b.slots.map(({ time, free, taken }) => (
                          <button key={time} type="button" disabled={!free} aria-label={free ? time : `${time}, ${taken ? 'alındı' : 'dolu'}`} aria-pressed={time === b.slot} onClick={() => { b.setSlot(time); setError('') }} className={`min-h-11 border font-mono text-sm leading-tight transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-bone/[.03] disabled:text-mute/60 ${time === b.slot ? 'border-gold bg-gold text-ink' : 'border-line hover:border-gold/60'}`}>
                            {free ? time : <><s className="block text-xs">{time}</s><span className="text-[11px]">{taken ? 'Alındı' : 'Dolu'}</span></>}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-mute">{b.day ? 'Seçtiğin hizmetler bu güne sığmıyor. Başka bir gün dene.' : 'Şu an randevuya açık gün yok. Lütfen bizi ara.'}</p>
                    )}
                  </fieldset>
                  <div>
                    <label htmlFor={`${id}n`} className="mb-2 block font-medium">Ad soyad</label>
                    <input
                      id={`${id}n`}
                      value={b.name}
                      maxLength={80}
                      autoComplete="name"
                      onChange={(e) => { b.setName(e.target.value); setError('') }}
                      className="h-12 w-full border border-bone/25 bg-ink px-4 text-base transition-colors focus:border-gold"
                    />
                    <p className="mt-3 text-sm text-mute">Butona basınca saat sana ayrılır, özet WhatsApp’tan bize gelir.</p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {b.step === 0 && <Hints />}
        <div className="shrink-0 border-t border-line bg-ink/80 px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,.05)] lg:px-6">
          <p role="alert" className={error ? 'mb-4 text-[15px] text-[#e79a8b]' : ''}>{error}</p>
          <dl className="mb-3 flex items-end justify-between gap-4">
            <div><dt className="text-sm text-mute">Toplam süre</dt><dd className="font-mono text-lg"><Count value={b.total.minutes} format={(n) => `${Math.round(n)} dk`} /></dd></div>
            <div className="text-right"><dt className="text-sm text-mute">Toplam tutar</dt><dd className="font-mono text-2xl leading-tight text-gold"><Count value={b.total.price} format={formatTL} /></dd></div>
          </dl>
          <div className="flex gap-2">
            {b.step > 0 && <Button kind="line" className="px-4!" aria-label="Önceki adım" onClick={() => goto(b.step - 1)}><ArrowLeft size={18} strokeWidth={1.75} /></Button>}
            {last ? (
              <Button className="flex-1 px-3!" disabled={sending} onClick={() => void confirm()}><MessageCircle size={18} strokeWidth={1.75} /> {sending ? 'Saat ayrılıyor…' : 'WhatsApp’ta Onayla'}</Button>
            ) : (
              <Button className="flex-1" disabled={(b.step === 0 && !b.services.length) || (b.step === 1 && !b.masterOk)} onClick={() => goto(b.step + 1)}>Devam et <ArrowRight size={18} strokeWidth={1.75} /></Button>
            )}
          </div>
        </div>
      </div>
    </LayoutGroup>
  )
}

export function BookingSection() {
  const b = useBooking()
  const ref = useRef<HTMLElement>(null)
  const visible = useInView(ref, { amount: 0.2 })

  return (
    <section ref={ref} id="randevu" tabIndex={-1} className="section border-t border-line bg-coal">
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_minmax(0,600px)] lg:gap-16">
        <div className="lg:self-center">
          <Head n="03" title="Randevunu Kur" className="mb-4" />
          <p className="max-w-sm leading-relaxed text-mute">Hizmeti, ustayı ve saati seç. Süre ve tutar anında hesaplanır, özet WhatsApp’tan bize gelir.</p>
          <dl className="mt-6 max-w-sm border-t border-line text-[15px] max-lg:hidden">
            {hoursRows(b.hours).map((h) => (
              <div key={h.days} className="flex justify-between border-b border-line py-2.5"><dt className="text-mute">{h.days}</dt><dd className="font-mono text-sm">{h.time}</dd></div>
            ))}
          </dl>
        </div>
        <div className="panel flex h-[600px] max-h-[82svh] min-h-[500px] min-w-0 flex-col"><BookingFlow /></div>
      </div>

      <AnimatePresence>
        {b.services.length > 0 && !visible && !b.drawer && (
          <motion.a
            href="#randevu"
            onClick={() => b.setStep(0)}
            className="badge-bar fixed inset-x-0 bottom-0 z-40 border-t border-gold/40 bg-raised/95 backdrop-blur-md"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.5, ease: expo }}
          >
            <span className="wrap flex min-h-16 items-center justify-between gap-4 py-2">
              <span className="text-sm leading-snug sm:text-[15px]">
                {b.services.length} hizmet seçildi <span className="text-mute max-sm:hidden">·</span>{' '}
                <span className="whitespace-nowrap text-mute max-sm:block">{b.total.minutes} dk · <span className="text-gold"><Count value={b.total.price} format={formatTL} /></span></span>
              </span>
              <span className="flex min-h-11 shrink-0 items-center gap-2 bg-gold px-4 text-sm font-medium text-ink sm:px-5 sm:text-[15px]">Randevunu kur’a geç <ArrowRight size={17} strokeWidth={1.75} /></span>
            </span>
          </motion.a>
        )}
      </AnimatePresence>
    </section>
  )
}

export function BookingDrawer() {
  const { drawer, closeDrawer } = useBooking()
  const ref = useModal(drawer, closeDrawer)
  return createPortal(
    <AnimatePresence>
      {drawer && (
        <motion.div key="drawer" className="fixed inset-0 z-[75]" exit={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          <motion.div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeDrawer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal
            aria-label="Randevu al"
            tabIndex={-1}
            className="badge-room absolute inset-y-0 right-0 flex w-full max-w-[500px] flex-col border-l border-line bg-gradient-to-b from-raised to-coal shadow-[inset_1px_1px_0_rgba(255,255,255,.06)]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.6, ease: expo }}
          >
            <div className="flex shrink-0 items-center justify-between py-2.5 pr-3 pl-5 lg:pl-6">
              <h2 className="text-xl">Randevu al</h2>
              <button type="button" aria-label="Kapat" onClick={closeDrawer} className="grid size-11 place-items-center hover:text-gold"><X strokeWidth={1.5} /></button>
            </div>
            <BookingFlow />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
