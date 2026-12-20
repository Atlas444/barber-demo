import { ChevronDown, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react'
import { brand, type Category, type Master, type Service, type Span } from '../data/brand'
import { addDays, dayName, formatTL, hoursOn, initialsOf, offerText, packOffer, shortDate } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'
import { masterError, mastersOf, offerOf, parseAmount, serviceError, servicesOf, spanError, updateAvailability, weekOf, type Availability } from '../services/availability'
import { tabs as categories } from './Services'
import { Button } from './ui'

export const pill = (on: boolean) => `min-h-12 border px-3 text-[15px] font-medium transition-colors duration-200 ${on ? 'border-gold bg-gold text-ink' : 'border-line bg-bone/[.03] hover:border-gold/60'}`
const box = 'h-12 w-full min-w-0 border border-bone/25 bg-ink px-3 text-base text-bone transition-colors focus:border-gold aria-invalid:border-[#c9705f] disabled:opacity-40'

export function Block({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return <section className={`panel p-4 sm:p-5 ${className}`}><h3 className="mb-3 text-base">{title}</h3>{children}</section>
}

export function Switch({ on, className = '', children, ...rest }: ComponentProps<'button'> & { on: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`flex items-center justify-between gap-4 text-left ${className}`} {...rest}>
      {children}
      <span className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors duration-300 ${on ? 'border-gold bg-gold' : 'border-bone/25 bg-ink'}`}>
        <span className={`absolute top-1 left-1 size-5.5 rounded-full transition-[translate,background-color] duration-300 ease-out-expo ${on ? 'translate-x-6 bg-ink' : 'bg-bone/60'}`} />
      </span>
    </button>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 text-sm text-mute"><span className="mb-1 block">{label}</span>{children}</label>
}

function Clock({ label, ...rest }: ComponentProps<'input'> & { label: string }) {
  return <Field label={label}><input type="time" className={`${box} font-mono [color-scheme:dark]`} {...rest} /></Field>
}

type Note = { ok: boolean; text: string } | null
const Message = ({ note }: { note: Note }) => (
  <p role={note && !note.ok ? 'alert' : 'status'} className={`text-sm ${note ? '' : 'sr-only'} ${note?.ok ? 'text-[#a5cf9f]' : 'text-[#e79a8b]'}`}>{note?.text}</p>
)
const save = async (change: (a: Availability) => Partial<Availability>, done: string): Promise<Note> =>
  (await updateAvailability(change)) ? { ok: true, text: done } : { ok: false, text: 'Kalıcı kaydedilemedi. Değişiklik yalnızca bu sekmede geçerli.' }

/** Taslak varken panel kapanmadan önce sorulsun diye üst bileşene haber verir. */
export type OnDirty = (id: string, dirty: boolean) => void
function useDraft<T>(id: string, saved: T, onDirty: OnDirty) {
  const [draft, setDraft] = useState<T | null>(null)
  const dirty = draft !== null
  useEffect(() => {
    onDirty(id, dirty)
    return () => onDirty(id, false)
  }, [id, dirty, onDirty])
  return [draft ?? saved, (next: T | null) => setDraft(next), dirty] as const
}

function SaveBar({ note, dirty, onSave, onCancel }: { note: Note; dirty: boolean; onSave: () => void; onCancel: () => void }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-4 -mb-4 grid gap-2 border-t border-line bg-raised px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:-mx-5 sm:-mb-5 sm:px-5">
      <Message note={note} />
      <div className="flex gap-2">
        {dirty && <Button kind="line" onClick={onCancel}>Vazgeç</Button>}
        <Button className="flex-1" disabled={!dirty} onClick={onSave}>Kaydet</Button>
      </div>
    </div>
  )
}

// ---- Özel günler ----
export function SpecialTab() {
  const { availability: a, hours, now } = useBooking()
  const tomorrow = addDays(now.dateKey, 1)
  const [date, setDate] = useState(tomorrow)
  const [edit, setEdit] = useState<Span | null>(null)
  const [note, setNote] = useState<Note>(null)
  const span = edit ?? (date ? hoursOn(hours, date) : null) ?? weekOf(a).find(Boolean) ?? { open: '09:00', close: '21:00' }
  const label = (k: string) => `${shortDate(k)} ${dayName(k)}`
  const upcoming = Object.keys(a.special).filter((k) => k >= now.dateKey).sort()
  const tomorrowOff = hoursOn(hours, tomorrow) === null

  // Geçmiş günler kayıtta birikmesin diye her yazmada ayıklanır. undefined: o gün haftalık düzene döner
  const write = async (key: string, value: Span | null | undefined) => {
    if (!key || key < now.dateKey) return setNote({ ok: false, text: 'Bugün veya sonrası için bir tarih seç.' })
    const done = value === undefined ? 'normal düzene döndü.' : value ? `${value.open}–${value.close} olarak kaydedildi.` : 'kapalı olarak kaydedildi.'
    setNote(await save((v) => {
      const rest = Object.fromEntries(Object.entries(v.special).filter(([k]) => k >= now.dateKey && k !== key))
      return { special: value === undefined ? rest : { ...rest, [key]: value } }
    }, `${label(key)} ${done}`))
    setEdit(null)
  }
  const saveSpan = () => {
    const error = spanError(span)
    if (error) return setNote({ ok: false, text: error })
    void write(date, { open: span.open, close: span.close })
  }

  return (
    <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
      <Block title="Özel gün ekle">
        <button type="button" disabled={tomorrowOff} onClick={() => void write(tomorrow, null)} className={`${pill(tomorrowOff)} min-h-14! w-full disabled:cursor-default`}>
          {tomorrowOff ? `Yarın kapalı · ${label(tomorrow)}` : 'Yarın Kapalı'}
        </button>
        <div className="mt-4 grid gap-3 border-t border-line pt-4">
          <Field label="Tarih">
            <input type="date" min={now.dateKey} value={date} onChange={(e) => { setDate(e.target.value); setEdit(null); setNote(null) }} className={`${box} font-mono [color-scheme:dark]`} />
          </Field>
          <Button kind="line" onClick={() => void write(date, null)}>Bu günü kapat</Button>
          <div className="grid grid-cols-2 gap-2">
            <Clock label="Açılış" value={span.open} onChange={(e) => setEdit({ ...span, open: e.target.value })} />
            <Clock label="Kapanış" value={span.close} onChange={(e) => setEdit({ ...span, close: e.target.value })} />
          </div>
          <Button onClick={saveSpan}>Bu güne özel saati kaydet</Button>
          <Message note={note} />
        </div>
      </Block>
      <Block title="Kayıtlı özel günler">
        {upcoming.length ? (
          <ul className="divide-y divide-line">
            {upcoming.map((k) => {
              const s = a.special[k]
              return (
                <li key={k} className="flex min-h-14 items-center justify-between gap-3">
                  <span>
                    <span className="block font-medium">{label(k)}</span>
                    <span className={`text-sm ${s ? 'text-mute' : 'text-[#e79a8b]'}`}>{s ? `${s.open}–${s.close}` : 'Kapalı'}</span>
                  </span>
                  <button type="button" aria-label={`${label(k)} özel gününü kaldır`} onClick={() => void write(k, undefined)} className="grid size-11 place-items-center text-mute hover:text-gold"><X size={18} strokeWidth={1.75} /></button>
                </li>
              )
            })}
          </ul>
        ) : <p className="text-sm text-mute">Henüz özel gün yok. Bayram ve izin günlerini buradan ekle.</p>}
      </Block>
    </div>
  )
}

// ---- Haftalık saatler ----
const WEEK = [1, 2, 3, 4, 5, 6, 0]
// 2024-01-07 pazardır: gün adları tek yerden gelsin
const weekdayName = (wd: number) => dayName(`2024-01-0${wd || 7}`)
type DayDraft = Span & { on: boolean }

export function HoursTab({ onDirty }: { onDirty: OnDirty }) {
  const { availability: a } = useBooking()
  const week = weekOf(a)
  const usual = week.find(Boolean) ?? { open: '09:00', close: '21:00' }
  const [days, setDays, dirty] = useDraft<DayDraft[]>('saatler', week.map((h) => ({ ...(h ?? usual), on: !!h })), onDirty)
  const [note, setNote] = useState<Note>(null)
  const set = (wd: number, patch: Partial<DayDraft>) => { setNote(null); setDays(days.map((d, i) => (i === wd ? { ...d, ...patch } : d))) }

  const submit = async () => {
    const bad = WEEK.find((wd) => days[wd].on && spanError(days[wd]))
    if (bad !== undefined) return setNote({ ok: false, text: `${weekdayName(bad)}: ${spanError(days[bad])}` })
    if (!days.some((d) => d.on)) return setNote({ ok: false, text: 'En az bir gün açık olmalı. Geçici kapanış için Özel Gün sekmesini kullan.' })
    setNote(await save(() => ({ week: days.map((d) => (d.on ? { open: d.open, close: d.close } : null)) }), 'Çalışma saatleri kaydedildi.'))
    setDays(null)
  }

  return (
    <Block title="Çalışma saatleri">
      <ul className="divide-y divide-line">
        {WEEK.map((wd) => {
          const d = days[wd]
          const bad = !!spanError(d)
          return (
            <li key={wd} className="grid gap-x-6 gap-y-2 py-3 first:pt-0 sm:grid-cols-2 sm:items-center">
              <Switch on={d.on} aria-label={`${weekdayName(wd)} açık`} onClick={() => set(wd, { on: !d.on })} className="min-h-11 w-full">
                <span><span className="font-medium">{weekdayName(wd)}</span> <span className={`ml-2 text-sm ${d.on ? 'text-[#a5cf9f]' : 'text-[#e79a8b]'}`}>{d.on ? 'Açık' : 'Kapalı'}</span></span>
              </Switch>
              {d.on && (
                <div className="grid grid-cols-2 gap-2">
                  <Clock label="Açılış" aria-invalid={bad} value={d.open} onChange={(e) => set(wd, { open: e.target.value })} />
                  <Clock label="Kapanış" aria-invalid={bad} value={d.close} onChange={(e) => set(wd, { close: e.target.value })} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <SaveBar note={note} dirty={dirty} onSave={() => void submit()} onCancel={() => { setDays(null); setNote(null) }} />
    </Block>
  )
}

// ---- Hizmetler ----
type ServiceDraft = Omit<Service, 'minutes' | 'price' | 'features'> & { minutes: string; price: string; features: string }
const toDraft = (s: Service): ServiceDraft => ({ ...s, minutes: String(s.minutes), price: String(s.price), features: s.features.join(', ') })
const amounts = (s: ServiceDraft) => ({ name: s.name, minutes: parseAmount(s.minutes), price: parseAmount(s.price) })
const iconFor = { sac: 'scissors', sakal: 'beard', bakim: 'mask', vip: 'gem' } as const
/** Geçersiz taslaklar dışarıda kalır: öneri önizlemesi yarım yazılmış fiyatla hesaplanmasın. */
const toServices = (list: ServiceDraft[]): Service[] =>
  list.filter((s) => !serviceError(amounts(s))).map((s) => ({
    ...s, name: s.name.trim(), description: s.description.trim(), details: s.details.trim(), badge: s.badge?.trim() || undefined,
    minutes: parseAmount(s.minutes)!, price: parseAmount(s.price)!, features: s.features.split(',').map((f) => f.trim()).filter(Boolean),
  }))

export function ServicesTab({ onDirty }: { onDirty: OnDirty }) {
  const { availability: a } = useBooking()
  const [{ list, offer }, setDraft, dirty] = useDraft('hizmetler', { list: servicesOf(a).map(toDraft), offer: offerOf(a) }, onDirty)
  const [note, setNote] = useState<Note>(null)
  const [savingInput, setSavingInput] = useState<string | null>(null) // avantaj kutusuna yazılan ham metin
  const id = useId()
  const change = (next: ServiceDraft[]) => { setNote(null); setDraft({ list: next, offer }) }
  const set = (sid: string, patch: Partial<ServiceDraft>) => change(list.map((s) => (s.id === sid ? { ...s, ...patch } : s)))

  const { from, to } = brand.upgrade
  const onSale = list.filter((s) => s.active !== false)
  const parts = onSale.filter((s) => from.includes(s.id))
  const pack = onSale.find((s) => s.id === to)
  const packPrice = pack ? parseAmount(pack.price) : null
  const current = packOffer(toServices(onSale))
  const separate = parts.reduce((t, s) => t + (parseAmount(s.price) ?? NaN), 0)
  const savingOk = (n: number | null) => n !== null && n <= separate
  const savingBad = savingInput !== null && !savingOk(parseAmount(savingInput))
  /** Avantaj ayrı saklanmaz: paketin fiyatını değiştirir, böylece sitede yazan fark hep doğrudur. */
  const onSaving = (text: string) => {
    const n = parseAmount(text)
    setSavingInput(text)
    if (savingOk(n)) set(to, { price: String(separate - n!) })
    else change(list)
  }

  const add = () => {
    const sid = `h-${Date.now().toString(36)}`
    change([...list, { id: sid, name: '', description: '', minutes: '30', price: '', categories: ['sac'], icon: 'scissors', features: '', details: '' }])
  }
  const cancel = () => { setDraft(null); setSavingInput(null); setNote(null) }
  const submit = async () => {
    const bad = list.find((s) => serviceError(amounts(s)))
    if (bad) {
      document.getElementById(`${id}${bad.id}`)?.scrollIntoView({ block: 'center' })
      return setNote({ ok: false, text: `${bad.name.trim() || 'Adsız hizmet'}: ${serviceError(amounts(bad))}` })
    }
    if (!onSale.length) return setNote({ ok: false, text: 'En az bir hizmet aktif olmalı.' })
    if (savingBad) return setNote({ ok: false, text: 'Avantaj tutarı boş, eksi veya ayrı ayrı toplamdan büyük olamaz.' })
    const result = await save(() => ({ services: toServices(list), offer: offer.trim() || null }), 'Kaydedildi, site güncellendi.')
    cancel()
    setNote(result)
  }

  return (
    <Block title="Hizmetler ve fiyatlar">
      <ul className="grid gap-3 lg:grid-cols-2 lg:items-start">
        {list.map((s) => {
          const label = s.name.trim() || 'Yeni hizmet'
          const on = s.active !== false
          return (
            <li key={s.id} className={`grid gap-2.5 border border-line bg-bone/[.02] p-3 ${on ? '' : 'opacity-75'}`}>
              <div className="flex items-center justify-between gap-2">
                <Switch on={on} aria-label={`${label} sitede görünsün`} onClick={() => set(s.id, { active: on ? false : undefined })} className="min-h-11 flex-row-reverse gap-2.5!">
                  <span className={`text-sm ${on ? 'text-[#a5cf9f]' : 'text-[#e79a8b]'}`}>{on ? 'Aktif' : 'Pasif'}</span>
                </Switch>
                <button type="button" aria-label={`${label} hizmetini sil`} onClick={() => change(list.filter((x) => x.id !== s.id))} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm text-mute hover:text-[#e79a8b]"><Trash2 size={16} strokeWidth={1.75} /> Sil</button>
              </div>
              <Field label="Hizmet adı"><input id={`${id}${s.id}`} autoFocus={!s.name} maxLength={60} value={s.name} aria-invalid={note?.ok === false && !s.name.trim()} onChange={(e) => set(s.id, { name: e.target.value })} className={box} /></Field>
              <Field label="Kısa açıklama"><input maxLength={120} value={s.description} onChange={(e) => set(s.id, { description: e.target.value })} className={box} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Süre (dk)"><input inputMode="numeric" maxLength={3} value={s.minutes} aria-invalid={parseAmount(s.minutes) === null} onChange={(e) => set(s.id, { minutes: e.target.value })} className={`${box} font-mono`} /></Field>
                <Field label="Fiyat (TL)"><input inputMode="numeric" maxLength={7} value={s.price} aria-invalid={parseAmount(s.price) === null} onChange={(e) => { setSavingInput(null); set(s.id, { price: e.target.value }) }} className={`${box} font-mono`} /></Field>
              </div>
              <details className="group/more">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm text-mute hover:text-gold [&::-webkit-details-marker]:hidden">Diğer bilgiler <ChevronDown size={15} strokeWidth={1.75} className="transition-transform group-open/more:rotate-180" /></summary>
                <div className="grid gap-2.5 pt-1">
                  <div role="group" aria-label={`${label} kategorileri`} className="grid grid-cols-4 gap-1.5">
                    {categories.filter((c) => c.id !== 'all').map((c) => {
                      const cid = c.id as Category
                      const has = s.categories.includes(cid)
                      const next = has ? s.categories.filter((x) => x !== cid) : [...s.categories, cid]
                      // Yeni hizmetin simgesi kategorisinden gelir; mevcutların simgesi sabittir
                      return <button key={cid} type="button" aria-pressed={has} onClick={() => set(s.id, { categories: next, ...(s.id.startsWith('h-') && { icon: iconFor[next[0] ?? 'sac'] }) })} className={`${pill(has)} min-h-11! px-1! text-sm!`}>{c.label}</button>
                    })}
                  </div>
                  <Field label="Etiketler (virgülle ayır)"><input maxLength={160} value={s.features} onChange={(e) => set(s.id, { features: e.target.value })} className={box} /></Field>
                  <Field label="Neler dahil?"><textarea rows={3} maxLength={400} value={s.details} onChange={(e) => set(s.id, { details: e.target.value })} className={`${box} h-auto! py-2`} /></Field>
                  <Field label="Satış başlığı (kart rozeti)"><input maxLength={60} value={s.badge ?? ''} onChange={(e) => set(s.id, { badge: e.target.value })} className={box} /></Field>
                </div>
              </details>
            </li>
          )
        })}
      </ul>
      <Button kind="line" className="mt-3 w-full" onClick={add}><Plus size={17} strokeWidth={1.75} /> Yeni hizmet veya paket ekle</Button>

      <div className="mt-5 grid gap-2.5 border-t border-line pt-4">
        <h3 className="text-base">Akıllı paket önerisi</h3>
        {pack && parts.length === from.length ? (
          <>
            <p className="text-sm text-mute">{parts.map((s) => s.name).join(' + ')} birlikte seçilince {pack.name} önerilir.</p>
            <div className="grid gap-2.5 lg:grid-cols-[220px_1fr]">
              <Field label="Avantaj tutarı (TL)">
                <input inputMode="numeric" maxLength={7} value={savingInput ?? (Number.isNaN(separate) || packPrice === null ? '' : String(Math.max(0, separate - packPrice)))} aria-invalid={savingBad} onChange={(e) => onSaving(e.target.value)} className={`${box} font-mono`} />
                <span className="mt-1 block text-xs">Paket fiyatı buna göre değişir.</span>
              </Field>
              <Field label="Öneri metni">
                <textarea rows={3} maxLength={240} value={offer} onChange={(e) => { setNote(null); setDraft({ list, offer: e.target.value }) }} className={`${box} h-auto! py-2`} />
                <span className="mt-1 block text-xs">{'{ayrı} {paket} {fiyat} {avantaj}'} yerine güncel değerler yazılır. Satış başlığında da {'{avantaj}'} kullanabilirsin.</span>
              </Field>
            </div>
            <p className="border border-[#d9a441]/45 bg-[#d9a441]/10 px-3 py-2.5 text-[13px] leading-snug text-bone/90">
              {current ? offerText(offer.trim() || brand.upgrade.text, current) : Number.isNaN(separate) || packPrice === null ? 'Önizleme için fiyatları tamamla.' : `Ayrı ayrı toplam ${formatTL(separate)}. Paket daha ucuz olmadığı için öneri gösterilmez.`}
            </p>
          </>
        ) : <p className="text-sm text-mute">{[...from, to].every((x) => list.some((s) => s.id === x)) ? 'Öneri kapalı: paket ve içindeki iki hizmet aktif olunca yeniden görünür.' : 'Öneri kapalı: paket veya içindeki hizmetlerden biri silinmiş.'}</p>}
      </div>
      <SaveBar note={note} dirty={dirty} onSave={() => void submit()} onCancel={cancel} />
    </Block>
  )
}

// ---- Ustalar ----
/** `off` yalnızca yeni eklenen ustada kullanılır; kayıtlı ustanın müsaitliği Bugün sekmesinden değişir. */
type MasterDraft = Omit<Master, 'initials' | 'years' | 'focus'> & { initials: string; years: string; focus: string; isNew?: boolean; off?: boolean }

export function MastersTab({ onDirty }: { onDirty: OnDirty }) {
  const { availability: a } = useBooking()
  const [list, setDraft, dirty] = useDraft<MasterDraft[]>('ustalar', mastersOf(a).map((m) => ({ ...m, initials: m.initials ?? '', years: String(m.years), focus: m.focus.join(', ') })), onDirty)
  const [note, setNote] = useState<Note>(null)
  const id = useId()
  const change = (next: MasterDraft[]) => { setNote(null); setDraft(next) }
  const set = (mid: string, patch: Partial<MasterDraft>) => change(list.map((m) => (m.id === mid ? { ...m, ...patch } : m)))
  const yearsOf = (m: MasterDraft) => (m.years.trim() ? parseAmount(m.years) : 0)
  const errorOf = (m: MasterDraft) => masterError({ name: m.name, years: yearsOf(m) })

  const remove = (m: MasterDraft) => {
    if (!m.isNew && !window.confirm(`${m.name.trim() || 'Bu usta'} listeden çıkarılsın mı? Kaydet’e basınca siteden kalkar.`)) return
    change(list.filter((x) => x.id !== m.id))
  }
  const submit = async () => {
    const bad = list.find(errorOf)
    if (bad) {
      document.getElementById(`${id}${bad.id}`)?.scrollIntoView({ block: 'center' })
      return setNote({ ok: false, text: `${bad.name.trim() || 'Adsız usta'}: ${errorOf(bad)}` })
    }
    if (!list.length) return setNote({ ok: false, text: 'En az bir usta kalmalı, yoksa randevu alınamaz.' })
    const masters = list.map(({ isNew: _, off: __, ...m }): Master => ({
      ...m, name: m.name.trim(), role: m.role.trim(), note: m.note.trim(), years: yearsOf(m)!,
      initials: m.initials.trim().toLocaleUpperCase('tr') || undefined, focus: m.focus.split(',').map((f) => f.trim()).filter(Boolean),
    }))
    const result = await save((v) => ({
      masters,
      mastersOff: {
        ...Object.fromEntries(Object.entries(v.mastersOff).filter(([k]) => masters.some((m) => m.id === k))),
        ...Object.fromEntries(list.filter((m) => m.off).map((m) => [m.id, ''])),
      },
    }), 'Kaydedildi, site güncellendi.')
    setDraft(null)
    setNote(result)
  }

  return (
    <Block title="Ustalar">
      <p className="mb-3 text-sm text-mute">Kayıtlı ustaların müsaitliğini Bugün sekmesinden değiştir.</p>
      <ul className="grid gap-3 lg:grid-cols-2 lg:items-start">
        {list.map((m) => {
          const label = m.name.trim() || 'Yeni usta'
          return (
            <li key={m.id} className="grid gap-2.5 border border-line bg-bone/[.02] p-3">
              <div className="flex items-center justify-between gap-2">
                {m.isNew ? (
                  <Switch on={!m.off} aria-label={`${label} müsait`} onClick={() => set(m.id, { off: !m.off })} className="min-h-11 flex-row-reverse gap-2.5!">
                    <span className={`text-sm ${m.off ? 'text-[#e79a8b]' : 'text-[#a5cf9f]'}`}>{m.off ? 'Müsait değil' : 'Müsait'}</span>
                  </Switch>
                ) : <span className="grid h-8 min-w-10 place-items-center border border-gold/50 px-2 font-display text-xs text-gold" aria-hidden>{initialsOf(m)}</span>}
                <button type="button" aria-label={`${label} adlı ustayı sil`} onClick={() => remove(m)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm text-mute hover:text-[#e79a8b]"><Trash2 size={16} strokeWidth={1.75} /> Sil</button>
              </div>
              <div className="grid grid-cols-[1fr_96px] gap-2">
                <Field label="Ad soyad"><input id={`${id}${m.id}`} autoFocus={!m.name} maxLength={40} value={m.name} aria-invalid={note?.ok === false && !m.name.trim()} onChange={(e) => set(m.id, { name: e.target.value })} className={box} /></Field>
                <Field label="Kısaltma"><input maxLength={3} value={m.initials} placeholder={initialsOf({ name: m.name })} onChange={(e) => set(m.id, { initials: e.target.value })} className={`${box} text-center uppercase placeholder:text-mute/60`} /></Field>
              </div>
              <details className="group/more">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm text-mute hover:text-gold [&::-webkit-details-marker]:hidden">Kart bilgileri <ChevronDown size={15} strokeWidth={1.75} className="transition-transform group-open/more:rotate-180" /></summary>
                <div className="grid gap-2.5 pt-1">
                  <div className="grid grid-cols-[1fr_96px] gap-2">
                    <Field label="Unvan"><input maxLength={40} value={m.role} onChange={(e) => set(m.id, { role: e.target.value })} className={box} /></Field>
                    <Field label="Deneyim (yıl)"><input inputMode="numeric" maxLength={2} value={m.years} aria-invalid={yearsOf(m) === null} onChange={(e) => set(m.id, { years: e.target.value })} className={`${box} font-mono`} /></Field>
                  </div>
                  <Field label="Uzmanlıklar (virgülle ayır)"><input maxLength={120} value={m.focus} onChange={(e) => set(m.id, { focus: e.target.value })} className={box} /></Field>
                  <Field label="Kısa not"><textarea rows={3} maxLength={200} value={m.note} onChange={(e) => set(m.id, { note: e.target.value })} className={`${box} h-auto! py-2`} /></Field>
                </div>
              </details>
            </li>
          )
        })}
      </ul>
      <Button kind="line" className="mt-3 w-full" onClick={() => change([...list, { id: `u-${Date.now().toString(36)}`, name: '', initials: '', role: '', years: '', focus: '', note: '', days: '', isNew: true }])}><Plus size={17} strokeWidth={1.75} /> Yeni usta ekle</Button>
      <SaveBar note={note} dirty={dirty} onSave={() => void submit()} onCancel={() => { setDraft(null); setNote(null) }} />
    </Block>
  )
}
