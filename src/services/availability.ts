/**
 * Merkezi veri katmanı: panelden değişen her şey (dükkân durumu, usta müsaitliği, saatler, özel günler,
 * hizmetler) yalnızca buradan okunur ve yazılır. src/data/brand.ts başlangıç verisidir: kayıtta `null`
 * olan alan oradan gelir.
 *
 * Alınan randevular ayrı kayıttadır: paneldeki kayıt onları ezemez.
 *
 * Yayında veri netlify/functions/state.ts üzerinden Supabase'de, geliştirmede localStorage'da durur.
 */
import { useSyncExternalStore } from 'react'
import { brand, type Category, type Hours, type Master, type Service, type Span } from '../data/brand.ts'
import { makeBooking, shopNow, type Booking, type BookingRequest, type Busy } from '../lib/booking.ts'

export type ShopMode = 'normal' | 'break' | 'closed'
export const INTERVALS = [30, 45, 60] as const
export const OFF_REASONS = ['Kısa mola', 'İzinli', 'Bugün dolu'] as const

export interface Availability {
  /** Mola ve "bugün kapalı" yalnızca seçildiği gün geçerlidir. */
  shop: { mode: ShopMode; date: string }
  /** Yalnızca müsait olmayan ustalar; değer kısa neden veya boş metin. */
  mastersOff: Record<string, string>
  /** Haftalık düzen, Pazar = 0. null: brand.hours */
  week: Hours | null
  /** Gün anahtarı → o güne özel saat; null değer: o gün kapalı */
  special: Record<string, Span | null>
  /** null: brand.services */
  services: Service[] | null
  /** null: brand.masters */
  masters: Master[] | null
  /** Paket önerisi metni. null: brand.upgrade.text */
  offer: string | null
  interval: number
  /** Gün anahtarı → kapatılmış saatler */
  closedSlots: Record<string, string[]>
}

export const weekOf = (a: Availability): Hours => a.week ?? brand.hours
export const servicesOf = (a: Availability): Service[] => a.services ?? brand.services
export const mastersOf = (a: Availability): Master[] => a.masters ?? brand.masters
export const offerOf = (a: Availability) => a.offer ?? brand.upgrade.text

// ---- Doğrulama: panel kaydederken ve kayıt okunurken aynı kurallar ----
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/
const isClock = (v: unknown): v is string => typeof v === 'string' && CLOCK.test(v)
const isDateKey = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k) && !Number.isNaN(Date.parse(k))

export const spanError = (s: { open: string; close: string }) =>
  !isClock(s.open) || !isClock(s.close) ? 'Açılış ve kapanış saatini gir.' : s.close <= s.open ? 'Kapanış saati açılıştan sonra olmalı.' : null

/** "500" ve "1.850" kabul; eksi, boş, kuruş ve harf null döner. */
export const parseAmount = (text: string) => (/^(\d{1,6}|\d{1,3}\.\d{3})$/.test(text.trim()) ? Number(text.trim().replace('.', '')) : null)

export function serviceError(s: { name: string; minutes: number | null; price: number | null }) {
  if (!s.name.trim()) return 'Hizmet adı boş olamaz.'
  if (s.minutes === null || !Number.isInteger(s.minutes) || s.minutes < 5 || s.minutes > 600) return 'Süre 5 ile 600 dakika arasında olmalı.'
  if (s.price === null || !Number.isInteger(s.price) || s.price < 0) return 'Fiyat boş veya eksi olamaz, tam sayı yaz (ör. 500).'
  return null
}

export function masterError(m: { name: string; years: number | null }) {
  if (!m.name.trim()) return 'Usta adı boş olamaz.'
  if (m.years === null || !Number.isInteger(m.years) || m.years < 0 || m.years > 80) return 'Deneyim yılı 0 ile 80 arasında olmalı.'
  return null
}

const entries = (v: unknown): [string, any][] => (v && typeof v === 'object' ? Object.entries(v) : [])
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const text = (v: unknown) => (typeof v === 'string' ? v : '')
const toSpan = (v: any): Span | null => (v && !spanError(v) ? { open: v.open, close: v.close } : null)

function toServices(v: unknown): Service[] | null {
  if (!Array.isArray(v)) return null
  const list = v
    .filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string' && !serviceError(s))
    .map((s): Service => ({
      id: s.id, name: s.name, description: text(s.description), minutes: s.minutes, price: s.price,
      categories: texts(s.categories) as Category[], icon: s.icon, features: texts(s.features), details: text(s.details),
      ...(text(s.badge) && { badge: s.badge }), ...(s.featured === true && { featured: true }), ...(s.active === false && { active: false }),
    }))
  return list.length ? list : null
}

function toMasters(v: unknown): Master[] | null {
  if (!Array.isArray(v)) return null
  const list = v
    .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string' && !masterError(m))
    .map((m): Master => ({
      id: m.id, name: m.name, role: text(m.role), years: m.years, focus: texts(m.focus), note: text(m.note), days: text(m.days),
      ...(text(m.initials) && { initials: m.initials }),
    }))
  return list.length ? list : null
}

/** Saklanan veri elle bozulmuş olabilir: tanınmayan her alan varsayılana döner. */
export function parse(raw: string | null): Availability {
  let v: any = null
  try {
    v = JSON.parse(raw ?? 'null')
  } catch {
    /* bozuk kayıt: varsayılan */
  }
  const weekOk = Array.isArray(v?.week) && v.week.length === 7 && v.week.every((h: any) => h === null || toSpan(h))
  return {
    shop: ['break', 'closed'].includes(v?.shop?.mode) ? { mode: v.shop.mode, date: String(v.shop.date) } : { mode: 'normal', date: '' },
    mastersOff: Object.fromEntries(entries(v?.mastersOff).filter(([, r]) => typeof r === 'string')),
    week: weekOk ? v.week.map(toSpan) : null,
    special: Object.fromEntries(entries(v?.special).filter(([k, s]) => isDateKey(k) && (s === null || toSpan(s))).map(([k, s]) => [k, toSpan(s)])),
    services: toServices(v?.services),
    masters: toMasters(v?.masters),
    offer: text(v?.offer).trim() ? v.offer : null,
    interval: INTERVALS.includes(v?.interval) ? v.interval : 30,
    closedSlots: Object.fromEntries(entries(v?.closedSlots).map(([k, s]) => [k, texts(s).filter(isClock)])),
  }
}

// ---- Depolama ----
/** Panel girişi yoksa yalnızca Busy alanları gelir. */
export type KnownBooking = Busy & Partial<Booking>
/** booking null: saat bu arada doldu */
export interface BookResult { booking: Booking | null; bookings: KnownBooking[] }

export interface Backend {
  /** Kaydı hemen (veya yüklenince) verir, her dış değişiklikte yeniden çağırır. */
  watch(onData: (raw: string | null) => void, onBookings: (list: KnownBooking[]) => void): void
  /** null: kaydı siler. Başarısızsa hata fırlatır. */
  save(raw: string | null): void | Promise<void>
  book(r: BookingRequest): Promise<BookResult>
  /** Kalan randevuları döner. */
  cancel(id: string): Promise<KnownBooking[]>
}

const KEY = 'atlas-availability'
const BOOKINGS_KEY = 'atlas-bookings'
const localBookings = (): Booking[] => {
  try {
    return JSON.parse(localStorage.getItem(BOOKINGS_KEY) ?? '[]')
  } catch {
    return []
  }
}
const saveLocal = (list: Booking[]) => {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list))
  return list
}
const local: Backend = {
  watch(onData, onBookings) {
    const read = () => {
      onBookings(localBookings())
      try {
        onData(localStorage.getItem(KEY))
      } catch {
        /* depolama kapalı: varsayılanlarla devam */
      }
    }
    read()
    window.addEventListener('storage', read)
  },
  save: (raw) => (raw === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, raw)),
  async book(r) {
    const list = localBookings()
    const booking = makeBooking(state, list, r, shopNow(), crypto.randomUUID())
    return { booking, bookings: booking ? saveLocal([...list, booking]) : list }
  },
  cancel: async (id) => saveLocal(localBookings().filter((b) => b.id !== id)),
}

/** Yalnızca `npm run dev` demo modundadır; yayınlanan site hep sunucudaki ortak veriyi kullanır. */
export const DEMO_MODE = !import.meta.env?.PROD

const ENDPOINT = '/.netlify/functions/state'
let pin = '' // yalnızca bellekte: sayfa yenilenince panel yeniden sorar
let publish: (data: Loaded) => void = () => {}
let writes = 0 // okuma sürerken yapılan kayıt, eski yanıtla ezilmesin
let queue: Promise<unknown> = Promise.resolve() // kayıtlar sırayla gider

async function request(method: string, body?: string) {
  const res = await fetch(ENDPOINT, { method, body, cache: 'no-store', headers: pin ? { 'x-admin-pin': pin } : {} })
  if (!res.ok && res.status !== 409) throw new Error(String(res.status))
  return res
}
interface Loaded { raw: string; bookings: KnownBooking[] }
async function load(): Promise<Loaded> {
  // PIN varsa POST: randevular ad ve hizmetleriyle gelir
  const { payload, bookings } = (await (await request(pin ? 'POST' : 'GET')).json()) as { payload: unknown; bookings: KnownBooking[] }
  return { raw: JSON.stringify(payload), bookings }
}
/** Sırayla yazar; bu sırada yolda olan eski okuma yanıtı yok sayılır. */
function write(method: string, body: string) {
  writes++
  const run = queue.then(() => request(method, body)).finally(() => writes++)
  queue = run.catch(() => {})
  return run
}

const remote: Backend = {
  watch(onData, onBookings) {
    publish = ({ raw, bookings }) => {
      onBookings(bookings)
      onData(raw)
    }
    let last: string | null = null
    const read = async () => {
      if (document.hidden) return
      const seen = writes
      try {
        const { raw, bookings } = await load()
        if (seen !== writes) return
        onBookings(bookings)
        if (raw !== last) onData((last = raw))
      } catch {
        /* sunucuya ulaşılamadı: eldeki veriyle devam, bir sonraki turda yeniden denenir */
      }
    }
    void read()
    setInterval(read, 60_000)
    document.addEventListener('visibilitychange', read)
  },
  save: async (raw) => void (await write('PUT', raw ?? '{}')),
  book: async (r) => (await write('PATCH', JSON.stringify(r))).json(),
  cancel: async (id) => ((await (await write('DELETE', JSON.stringify({ id }))).json()) as BookResult).bookings,
}

const backend = DEMO_MODE ? local : remote

/** Panel girişi. Güncel veri yüklenmeden panel açılmaz; yoksa ilk kayıt sunucudakini varsayılanlarla ezerdi. */
export async function login(input: string): Promise<'ok' | 'wrong' | 'offline'> {
  if (DEMO_MODE) return input === '1234' ? 'ok' : 'wrong'
  pin = input
  try {
    publish(await load())
    return 'ok'
  } catch (error) {
    pin = ''
    return (error as Error).message === '401' ? 'wrong' : 'offline'
  }
}

let state = parse(null)
let bookings: KnownBooking[] = []
let started = false
const listeners = new Set<() => void>()
const set = (next: Availability) => {
  state = next
  listeners.forEach((l) => l())
}
const setBookings = (list: KnownBooking[]) => {
  bookings = list
  listeners.forEach((l) => l())
}

export function getAvailability(): Availability {
  if (!started) {
    started = true
    backend.watch((raw) => set(parse(raw)), setBookings)
  }
  return state
}

/** Siteye anında yansır; kalıcı yazılamazsa false döner (değişiklik yalnızca bu sekmede kalır). */
async function commit(next: Availability, raw: string | null) {
  set(next)
  try {
    await backend.save(raw)
    return true
  } catch {
    return false
  }
}

export function updateAvailability(change: (a: Availability) => Partial<Availability>) {
  const current = getAvailability()
  const next = { ...current, ...change(current) }
  return commit(next, JSON.stringify(next))
}

export const resetAvailability = () => commit(parse(null), null)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useAvailability = () => useSyncExternalStore(subscribe, getAvailability)
export const useBookings = () => useSyncExternalStore(subscribe, () => bookings)

export async function book(r: BookingRequest): Promise<Booking | 'taken' | 'offline'> {
  try {
    const result = await backend.book(r)
    setBookings(result.bookings)
    return result.booking ?? 'taken'
  } catch {
    return 'offline'
  }
}

export async function cancelBooking(id: string) {
  try {
    setBookings(await backend.cancel(id))
    return true
  } catch {
    return false
  }
}
