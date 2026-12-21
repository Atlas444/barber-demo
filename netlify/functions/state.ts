/**
 * Supabase `barber_state` tablosu. id = 'default': saatler, hizmetler, müsaitlik. id = 'bookings': { rev, list } randevular.
 *   GET    herkese açık okuma             → { payload, bookings } (randevularda ad ve hizmet yok)
 *   PATCH  randevu al, herkese açık       → 200 | 409 { booking, bookings }
 *   POST   panel girişi (x-admin-pin)     → { payload, bookings }
 *   PUT    ayar kaydetme (x-admin-pin)    → 204
 *   DELETE randevu iptali (x-admin-pin)   → { bookings }
 * Service role anahtarı RLS'i aşar; yalnızca burada, sunucuda kalır.
 */
import { makeBooking, shopNow, type Booking, type BookingRequest } from '../../src/lib/booking.ts'
import { parse, type Availability } from '../../src/services/availability.ts'

declare const process: { env: Record<string, string | undefined> }

const MAX_BYTES = 200_000

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).join()

// shortcut: deneme sınırı yok, kısa PIN denenerek bulunabilir; uzun ADMIN_PIN kullan, gerekirse Netlify rate limit kuralı ekle
const pinOk = async (req: Request, pin: string) => (await digest(req.headers.get('x-admin-pin') ?? '')) === (await digest(pin))

// Netlify alanına yapıştırırken sona eklenen boşluk veya satır sonu başlığı geçersiz kılar
const env = (name: string) => (process.env[name] ?? '').trim()

class SupabaseError extends Error {}

/** Anahtarın kendisi değil, yalnızca türü: yanlış anahtar yapıştırıldığını ele verir. */
function keyKind() {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  if (!key.startsWith('eyJ')) return key.startsWith('sb_secret_') ? 'sb_secret' : key.startsWith('sb_publishable_') ? 'sb_publishable (yanlış anahtar)' : 'tanınmayan biçim'
  try {
    const { role, ref } = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return `jwt, role=${role}, proje ${env('SUPABASE_URL').includes(`//${ref}.`) ? 'aynı' : 'FARKLI'}`
  } catch {
    return 'bozuk jwt'
  }
}

async function supabase(query: string, init: RequestInit = {}) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const res = await fetch(`${env('SUPABASE_URL').replace(/\/+$/, '')}/rest/v1/barber_state${query}`, {
    ...init,
    // sb_secret_ anahtarları JWT değildir, Bearer olarak gönderilmez
    headers: { apikey: key, ...(key.startsWith('eyJ') && { authorization: `Bearer ${key}` }), 'content-type': 'application/json', ...init.headers },
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string; hint?: string }
    throw new SupabaseError([`HTTP ${res.status}`, body.code, body.message, body.hint].filter(Boolean).join(' | '))
  }
  return res
}

interface Ledger { rev: number; list: Booking[] }

async function rows() {
  const all = (await (await supabase('?id=in.(default,bookings)&select=id,payload')).json()) as { id: string; payload: unknown }[]
  const of = (id: string) => all.find((r) => r.id === id)?.payload ?? null
  return { payload: of('default'), ledger: of('bookings') as Ledger | null }
}

const upcoming = (list: Booking[]) => {
  const { dateKey } = shopNow()
  return list.filter((b) => b.date >= dateKey)
}
/** Müşteriye yalnızca dolu zamanlar gider; ad ve hizmet panele kalır. */
const visible = (list: Booking[], admin: boolean) =>
  upcoming(list).map((b) => (admin ? b : { master: b.master, date: b.date, start: b.start, minutes: b.minutes }))

async function read(admin: boolean) {
  const { payload, ledger } = await rows()
  return json(200, { payload, bookings: visible(ledger?.list ?? [], admin) })
}

/** `rev` okunduğundan beri değiştiyse güncelleme hiçbir satıra uymaz ve baştan denenir: aynı saati iki kişi alamaz. */
async function changeBookings(change: (list: Booking[], a: Availability) => Booking[] | null) {
  for (let i = 0; i < 6; i++) {
    const { payload, ledger } = await rows()
    if (!ledger) {
      await supabase('?on_conflict=id', {
        method: 'POST',
        headers: { prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify({ id: 'bookings', payload: { rev: 0, list: [] } }),
      })
      continue
    }
    const current = upcoming(ledger.list)
    const list = change(current, parse(JSON.stringify(payload)))
    if (!list) return { ok: false, list: current }
    const res = await supabase(`?id=eq.bookings&payload->>rev=eq.${ledger.rev}`, {
      method: 'PATCH',
      headers: { prefer: 'return=representation' },
      body: JSON.stringify({ payload: { rev: ledger.rev + 1, list } }),
    })
    if (((await res.json()) as unknown[]).length) return { ok: true, list }
  }
  throw new SupabaseError('Randevu kaydı üst üste çakıştı')
}

const isRequest = (r: any): r is BookingRequest =>
  Array.isArray(r.services) && r.services.length > 0 && r.services.length <= 50 && r.services.every((s: unknown) => typeof s === 'string') &&
  ['master', 'date', 'start', 'name'].every((k) => typeof r[k] === 'string') && r.name.trim().length > 0 && r.name.length <= 80

// shortcut: kişi başı sınır yok, kötü niyetli biri boş saatleri doldurabilir; olursa Netlify rate limit kuralı veya telefon doğrulaması ekle
async function book(r: object, admin: boolean) {
  if (!isRequest(r)) return json(400, { error: 'Geçersiz veri.' })
  let booking: Booking | null = null
  const { ok, list } = await changeBookings((current, a) => {
    booking = makeBooking(a, current, r, shopNow(), crypto.randomUUID())
    return booking && [...current, booking]
  })
  return json(ok ? 200 : 409, { booking, bookings: visible(list, admin) })
}

async function cancel(r: { id?: unknown }) {
  const { list } = await changeBookings((current) => current.filter((b) => b.id !== r.id))
  return json(200, { bookings: visible(list, true) })
}

async function write(payload: object) {
  await supabase('?on_conflict=id', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 'default', payload }),
  })
  return new Response(null, { status: 204 })
}

async function change(req: Request, admin: boolean) {
  const text = await req.text()
  if (text.length > MAX_BYTES) return json(413, { error: 'Veri çok büyük.' })
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    /* aşağıda reddedilir */
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json(400, { error: 'Geçersiz veri.' })
  return req.method === 'PUT' ? write(body) : req.method === 'DELETE' ? cancel(body) : book(body, admin)
}

export default async (req: Request) => {
  const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_PIN'].filter((k) => !env(k))
  if (missing.length) {
    console.error('Eksik ortam değişkeni:', missing.join(', '))
    return json(500, { error: 'Sunucu ayarı eksik.' })
  }
  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return json(405, { error: 'Desteklenmeyen istek.' })
  const admin = await pinOk(req, env('ADMIN_PIN'))
  if (!['GET', 'PATCH'].includes(req.method) && !admin) return json(401, { error: 'PIN yanlış.' })
  try {
    return ['GET', 'POST'].includes(req.method) ? await read(admin) : await change(req, admin)
  } catch (error) {
    // Beklenmeyen hatanın metni başlıktaki anahtarı içerebilir: yalnızca türü yazılır
    const detail = error instanceof SupabaseError ? error.message : `Bağlantı hatası: ${(error as Error).name}`
    // Ayrıntı yalnızca Netlify günlüğünde
    console.error('Supabase:', detail, '| anahtar:', keyKind())
    return json(502, { error: 'Veritabanına ulaşılamadı.' })
  }
}
