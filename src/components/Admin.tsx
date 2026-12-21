import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { addDays, dayName, isClosed, openDays, shortDate, slotGrid, type Day } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { useModal } from '../lib/scroll'
import { cancelBooking, DEMO_MODE, INTERVALS, login, mastersOf, OFF_REASONS, resetAvailability, updateAvailability, type Availability, type ShopMode } from '../services/availability'
import { Block, HoursTab, MastersTab, pill, ServicesTab, SpecialTab, Switch, type OnDirty } from './AdminTabs'
import { Button, expo } from './ui'

const HASH = '#yonetim'
const modes: [ShopMode, string][] = [['normal', 'Normal Saatler'], ['break', 'Şu an Molada'], ['closed', 'Bugün Kapalı']]
const sections = ['Bugün', 'Özel Gün', 'Saatler', 'Hizmetler', 'Ustalar'] as const

export function Admin() {
  const [open, setOpen] = useState(() => location.hash === HASH)
  useEffect(() => {
    const sync = () => setOpen(location.hash === HASH)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const drafts = useRef(new Set<string>())
  const onDirty = useCallback<OnDirty>((id, dirty) => void (dirty ? drafts.current.add(id) : drafts.current.delete(id)), [])
  const close = () => {
    if (drafts.current.size && !window.confirm('Kaydedilmemiş değişiklikler silinecek. Panel kapansın mı?')) return
    history.replaceState(null, '', location.pathname + location.search)
    setOpen(false)
  }
  const [unlocked, setUnlocked] = useState(false)
  const ref = useModal(open, close)

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal
          aria-label="Yönetim paneli"
          tabIndex={-1}
          data-lenis-prevent
          className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-ink"
          initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          transition={{ duration: 0.5, ease: expo }}
        >
          <div className="sticky top-0 z-10 border-b border-line bg-raised">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-2">
              <h2 className="text-lg">Yönetim Paneli</h2>
              <button type="button" aria-label="Paneli kapat" onClick={close} className="-mr-2 grid size-11 place-items-center hover:text-gold"><X strokeWidth={1.5} /></button>
            </div>
          </div>
          {unlocked ? <Panel onDirty={onDirty} /> : <Lock onUnlock={() => setUnlocked(true)} />}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function Lock({ onUnlock }: { onUnlock: () => void }) {
  const id = useId()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const result = await login(pin)
    setBusy(false)
    if (result === 'ok') return onUnlock()
    setError(result === 'wrong' ? 'PIN yanlış, tekrar dene.' : 'Sunucuya ulaşılamadı, biraz sonra tekrar dene.')
    if (result === 'wrong') setPin('')
  }
  return (
    <form onSubmit={submit} className="panel mx-auto mt-[12svh] grid w-[min(100%-2.5rem,360px)] gap-4 p-6">
      <label htmlFor={id} className="font-medium">İşletme PIN’i</label>
      <input id={id} type="password" autoComplete="off" data-autofocus value={pin} onChange={(e) => { setPin(e.target.value); setError('') }} className="h-14 border border-bone/25 bg-ink px-4 text-center font-mono text-2xl tracking-[.4em] focus:border-gold" />
      <p role="alert" className="min-h-5 text-sm text-[#e79a8b]">{error}</p>
      <Button type="submit" disabled={busy || !pin}>{busy ? 'Kontrol ediliyor…' : 'Giriş yap'}</Button>
    </form>
  )
}

function Panel({ onDirty }: { onDirty: OnDirty }) {
  const [tab, setTab] = useState<(typeof sections)[number]>('Bugün')
  const [version, setVersion] = useState(0) // sıfırlayınca açık taslaklar da gider
  const reset = async () => {
    if (!window.confirm('Saatler, özel günler, hizmetler, ustalar ve müsaitlik başlangıç hâline dönsün mü?')) return
    await resetAvailability()
    setVersion((v) => v + 1)
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-4 sm:px-5">
      <div role="group" aria-label="Panel bölümleri" className="mb-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5 sm:gap-2">
        {sections.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`${pill(tab === t)} px-1! text-sm!`}>{t}</button>)}
      </div>
      {/* Sekme değişince taslaklar kaybolmasın diye hepsi bağlı kalır */}
      <div key={version}>
        <div hidden={tab !== 'Bugün'}><TodayTab /></div>
        <div hidden={tab !== 'Özel Gün'}><SpecialTab /></div>
        <div hidden={tab !== 'Saatler'}><HoursTab onDirty={onDirty} /></div>
        <div hidden={tab !== 'Hizmetler'}><ServicesTab onDirty={onDirty} /></div>
        <div hidden={tab !== 'Ustalar'}><MastersTab onDirty={onDirty} /></div>
      </div>
      {DEMO_MODE && (
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="min-w-60 flex-1 text-sm text-mute">Demo modu: Değişiklikler yalnızca bu tarayıcıda kalır, başka ziyaretçileri etkilemez. Yayındaki sitede tüm müşterilere yansır.</p>
          <Button kind="line" onClick={() => void reset()}>Varsayılana sıfırla</Button>
        </div>
      )}
    </div>
  )
}

/** Siteden alınan, günü geçmemiş randevular. */
function BookingList({ onResult }: { onResult: (ok: boolean) => void }) {
  const { bookings, now } = useBooking()
  const [busy, setBusy] = useState('')
  const list = bookings.filter((b) => b.id && b.date >= now.dateKey).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start))
  const dayOf = (key: string) => (key === now.dateKey ? 'Bugün' : key === addDays(now.dateKey, 1) ? 'Yarın' : `${shortDate(key)} ${dayName(key)}`)
  const cancel = async (id: string, label: string) => {
    if (!window.confirm(`${label} randevusu iptal edilsin mi? Saat müşterilere yeniden açılır. Müşteriye haber gitmez, WhatsApp’tan sen yaz.`)) return
    setBusy(id)
    onResult(await cancelBooking(id))
    setBusy('')
  }
  return (
    <Block title={`Alınan randevular (${list.length})`} className="lg:col-span-2">
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((b) => {
            const label = `${b.name}, ${dayOf(b.date)} ${b.start}`
            return (
              <li key={b.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 break-words">
                  <p className="font-medium"><span className="text-gold">{dayOf(b.date)} <span className="font-mono">{b.start}</span></span> · {b.name}</p>
                  <p className="text-sm text-mute">{b.masterName} · {b.services} · {b.minutes} dk</p>
                </div>
                <button type="button" disabled={busy === b.id} aria-label={`${label} randevusunu iptal et`} onClick={() => void cancel(b.id!, label)} className="min-h-11 shrink-0 border border-[#c9705f]/50 px-3 text-sm text-[#e79a8b] transition-colors hover:bg-[#c9705f]/15 disabled:opacity-50">İptal et</button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-mute">Henüz randevu yok. Siteden alınanlar burada görünür.</p>
      )}
    </Block>
  )
}

function TodayTab() {
  const { availability: a, hours, mode, now } = useBooking()
  const days = openDays(now, hours)
  const [dayKey, setDayKey] = useState('')
  const day: Day | undefined = days.find((d) => d.key === dayKey) ?? days[0]
  const grid = day ? slotGrid(day, hours, a.interval) : []
  const closed = (day && a.closedSlots[day.key]) ?? []
  const [failed, setFailed] = useState(false)
  const save = async (change: (v: Availability) => Partial<Availability>) => setFailed(!(await updateAvailability(change)))

  // Geçmiş günler kayıtta birikmesin diye her yazmada ayıklanır
  const setClosed = (slots: string[]) =>
    save((v) => ({
      closedSlots: { ...Object.fromEntries(Object.entries(v.closedSlots).filter(([k]) => k >= now.dateKey)), [day!.key]: slots },
    }))
  const toggleSlot = (cell: string) =>
    setClosed(isClosed(cell, a.interval, closed) ? closed.filter((c) => !isClosed(cell, a.interval, [c])) : [...closed, cell])
  const setMaster = (id: string, reason: string | null) =>
    save((v) => {
      const { [id]: _, ...rest } = v.mastersOff
      return { mastersOff: reason === null ? rest : { ...rest, [id]: reason } }
    })

  return (
    <div className="grid gap-3 lg:grid-cols-[5fr_7fr] lg:items-start">
      {failed && <p role="alert" className="sticky top-16 z-10 border border-[#c9705f]/50 bg-raised px-4 py-3 text-sm text-[#e79a8b] lg:col-span-2">Son değişiklik kaydedilemedi, müşteriler görmüyor. Bağlantını kontrol edip tekrar dene.</p>}
      <BookingList onResult={(ok) => setFailed(!ok)} />
      <div className="grid gap-3">
        <Block title="Dükkân durumu">
          <div className="grid grid-cols-3 gap-2">
            {modes.map(([id, text]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => save(() => ({ shop: { mode: id, date: now.dateKey } }))} className={`${pill(mode === id)} min-h-14! text-sm! leading-tight`}>{text}</button>
            ))}
          </div>
          <p className="mt-3 text-sm text-mute">Mola ve kapalı seçimi gece yarısı kendiliğinden normale döner.</p>
        </Block>

        <Block title="Usta müsaitliği">
          <ul className="divide-y divide-line">
            {mastersOf(a).map((m) => {
              const reason: string | undefined = a.mastersOff[m.id]
              const on = reason === undefined
              return (
                <li key={m.id} className="py-2 first:pt-0 last:pb-0">
                  <Switch on={on} aria-label={`${m.name} müsait`} onClick={() => setMaster(m.id, on ? '' : null)} className="min-h-14 w-full">
                    <span>
                      <span className="block font-medium">{m.name}</span>
                      <span className={`text-sm ${on ? 'text-[#a5cf9f]' : 'text-[#e79a8b]'}`}>{on ? 'Müsait' : 'Şu an müsait değil'}</span>
                    </span>
                  </Switch>
                  {!on && (
                    <div className="grid grid-cols-3 gap-2 pb-2" role="group" aria-label={`${m.name} için neden`}>
                      {OFF_REASONS.map((r) => <button key={r} type="button" aria-pressed={reason === r} onClick={() => setMaster(m.id, reason === r ? '' : r)} className={`${pill(reason === r)} min-h-11! px-1! text-sm!`}>{r}</button>)}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Block>
      </div>

      <Block title="Randevu saatleri">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Randevu aralığı">
          {INTERVALS.map((n) => <button key={n} type="button" aria-pressed={a.interval === n} onClick={() => save(() => ({ interval: n }))} className={`${pill(a.interval === n)} font-mono`}>{n} dk</button>)}
        </div>
        <div className="no-scrollbar mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7" role="group" aria-label="Gün">
          {days.map((d) => (
            <button key={d.key} type="button" aria-pressed={d.key === day?.key} onClick={() => setDayKey(d.key)} className={`${pill(d.key === day?.key)} px-1! py-1.5 text-sm! leading-tight`}>
              <span className="block truncate text-xs opacity-80">{d.name}</span>{d.date}
            </button>
          ))}
        </div>
        <div className="mt-4 mb-2 flex flex-wrap gap-2">
          <Button kind="line" className="flex-1" disabled={!day} onClick={() => setClosed(grid)}>Tümünü kapat</Button>
          <Button kind="line" className="flex-1" disabled={!day} onClick={() => setClosed([])}>Varsayılana dön</Button>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {grid.map((c) => {
            const full = isClosed(c, a.interval, closed)
            return (
              <button key={c} type="button" aria-pressed={full} aria-label={`${c}, ${full ? 'dolu' : 'açık'}`} onClick={() => toggleSlot(c)} className={`min-h-14 border font-mono text-[15px] leading-tight transition-colors duration-200 ${full ? 'border-[#c9705f]/50 bg-[#c9705f]/15 text-[#e79a8b]' : 'border-line bg-bone/[.03] hover:border-gold/60'}`}>
                {c}<span className="block font-sans text-xs opacity-80">{full ? 'Dolu' : 'Açık'}</span>
              </button>
            )
          })}
        </div>
      </Block>
    </div>
  )
}
