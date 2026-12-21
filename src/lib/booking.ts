import { brand, type Hours, type Master, type Service, type Span, type Style } from '../data/brand.ts'
import { mastersOf, servicesOf, weekOf, type Availability, type ShopMode } from '../services/availability.ts'

export const ANY_MASTER = 'any'
export const initialsOf = (m: Pick<Master, 'name' | 'initials'>) =>
  m.initials || m.name.trim().split(/\s+/).slice(0, 3).map((w) => w.charAt(0)).join('').toLocaleUpperCase('tr')
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const toClock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export interface LocalNow { dateKey: string; weekday: number; minutes: number }

/** Ziyaretçi nerede olursa olsun dükkânın saatini verir. */
export function shopNow(date = new Date(), timeZone = brand.timeZone): LocalNow {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((x) => [x.type, x.value]),
  )
  const dateKey = `${p.year}-${p.month}-${p.day}`
  return { dateKey, weekday: new Date(`${dateKey}T00:00Z`).getUTCDay(), minutes: Number(p.hour) * 60 + Number(p.minute) }
}

const utc = (key: string) => new Date(`${key}T00:00Z`)
export function addDays(key: string, n: number) {
  const d = utc(key)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** "25 Ara" */
export const shortDate = (key: string) => `${utc(key).getUTCDate()} ${MONTHS[utc(key).getUTCMonth()]}`
export const dayName = (key: string) => DAYS[utc(key).getUTCDay()]

/** Haftalık düzen + onu o gün için ezen özel günler. */
export interface Schedule { week: Hours; special: Record<string, Span | null> }
export const scheduleOf = (a: Availability): Schedule => ({ week: weekOf(a), special: a.special })
const standard: Schedule = { week: brand.hours, special: {} }
export const hoursOn = (s: Schedule, key: string): Span | null => (key in s.special ? s.special[key] : s.week[utc(key).getUTCDay()])

/** Pazartesiden başlayarak aynı saatli ardışık günleri tek satırda toplar. */
export function hoursRows({ week }: Schedule) {
  const rows: { first: string; days: string; time: string }[] = []
  for (const wd of [1, 2, 3, 4, 5, 6, 0]) {
    const h = week[wd]
    const time = h ? `${h.open}–${h.close}` : 'Kapalı'
    const last = rows.at(-1)
    if (last?.time === time) last.days = `${last.first}–${DAYS[wd]}`
    else rows.push({ first: DAYS[wd], days: DAYS[wd], time })
  }
  return rows
}

/** Mola / bugün kapalı seçimi ertesi gün kendiliğinden düşer. */
export const shopMode = (a: Availability, now: LocalNow): ShopMode => (a.shop.date === now.dateKey ? a.shop.mode : 'normal')

export function openStatus(now: LocalNow, hours = standard, mode: ShopMode = 'normal') {
  const today = hoursOn(hours, now.dateKey)
  if (mode === 'break') return { tone: 'break', label: 'Şu an molada', detail: 'Birazdan dönüyoruz' }
  if (mode === 'normal' && today && now.minutes >= toMinutes(today.open) && now.minutes < toMinutes(today.close))
    return { tone: 'open', label: 'Şu an açık', detail: `Kapanış ${today.close}` }
  const label = mode === 'closed' ? 'Bugün kapalı' : 'Şu an kapalı'
  for (let i = 0; i < 60; i++) {
    const key = addDays(now.dateKey, i)
    const h = hoursOn(hours, key)
    if (!h || (i === 0 && (mode === 'closed' || now.minutes >= toMinutes(h.open)))) continue
    const day = i === 0 ? 'bugün' : i === 1 ? 'yarın' : i < 7 ? dayName(key) : shortDate(key)
    return { tone: 'closed', label, detail: `Açılış ${day} ${h.open}` }
  }
  return { tone: 'closed', label, detail: '' }
}

export interface Day { key: string; weekday: number; name: string; date: string }

/** Bugünden başlayarak açık olunan `count` gün. */
export function openDays(now: LocalNow, hours = standard, skipToday = false, count = 7): Day[] {
  const days: Day[] = []
  for (let i = 0; days.length < count && i < 60; i++) {
    const key = addDays(now.dateKey, i)
    const h = hoursOn(hours, key)
    if (!h || (i === 0 && (skipToday || now.minutes >= toMinutes(h.close) - 30))) continue
    days.push({
      key,
      weekday: utc(key).getUTCDay(),
      name: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : dayName(key),
      date: shortDate(key),
    })
  }
  return days
}

/** Günün tüm saat hücreleri (yönetim paneli ızgarası). */
export function slotGrid(day: Day, hours = standard, interval = 30): string[] {
  const h = hoursOn(hours, day.key)
  const grid: string[] = []
  if (h) for (let m = toMinutes(h.open); m + interval <= toMinutes(h.close); m += interval) grid.push(toClock(m))
  return grid
}

/** Aralık sonradan değişse bile kapatılan saat, içine düştüğü hücreyi kapatır. */
export const isClosed = (cell: string, interval: number, closed: string[]) =>
  closed.some((c) => toMinutes(c) >= toMinutes(cell) && toMinutes(c) < toMinutes(cell) + interval)

/** Bir ustanın alınmış zamanı. Herkese açık okunan tek randevu bilgisi budur. */
export interface Busy { master: string; date: string; start: string; minutes: number }
/** Ad ve hizmetler yalnızca panelde görünür. */
export interface Booking extends Busy { id: string; masterName: string; name: string; services: string }
export interface BookingRequest { services: string[]; master: string; date: string; start: string; name: string }

/** Seçime göre randevu alabilecek ustalar: "Fark etmez" ise müsait olan herkes. */
export const candidatesOf = (a: Availability, master: string) =>
  mastersOf(a).filter((m) => a.mastersOff[m.id] === undefined && (master === ANY_MASTER || m.id === master)).map((m) => m.id)

/** Aralığın tamamında boş olan ilk usta. */
export const freeMaster = (busy: Busy[], masters: string[], date: string, start: number, minutes: number) =>
  masters.find((id) => !busy.some((b) =>
    b.master === id && b.date === date && toMinutes(b.start) < start + Math.max(minutes, 1) && toMinutes(b.start) + b.minutes > start))

/** Kapanışı aşmayan başlangıçlar. Süresi kapalı bir hücreye taşan başlangıç da doludur; `taken`: ustaların hepsi randevulu. */
export function slotsFor(day: Day, duration: number, now: LocalNow, hours = standard, interval = 30, closed: string[] = [], busy: Busy[] = [], masters: string[] = []) {
  const grid = slotGrid(day, hours, interval)
  const h = hoursOn(hours, day.key)
  const full = grid.filter((c) => isClosed(c, interval, closed)).map(toMinutes)
  return grid
    .map((time) => ({ time, start: toMinutes(time) }))
    .filter(({ start }) => h && start + duration <= toMinutes(h.close) && (day.key !== now.dateKey || start > now.minutes))
    .map(({ time, start }) => {
      const open = !full.some((c) => c < start + Math.max(duration, interval) && c + interval > start)
      const taken = open && masters.length > 0 && !freeMaster(busy, masters, day.key, start, duration)
      return { time, free: open && !taken, taken }
    })
}

/** İstek hâlâ geçerliyse randevuyu kurar; saat dolmuş, geçmiş veya kapanmışsa null. Son sözü sunucuda bu söyler. */
export function makeBooking(a: Availability, busy: Busy[], r: BookingRequest, now: LocalNow, id: string): Booking | null {
  const services = servicesOf(a).filter((s) => s.active !== false && r.services.includes(s.id))
  const { minutes } = totals(services)
  const hours = scheduleOf(a)
  const day = openDays(now, hours, shopMode(a, now) === 'closed').find((d) => d.key === r.date)
  const masters = candidatesOf(a, r.master)
  if (!services.length || services.length !== r.services.length || !day || !masters.length) return null
  if (!slotsFor(day, minutes, now, hours, a.interval, a.closedSlots[day.key], busy, masters).some((s) => s.free && s.time === r.start)) return null
  const master = freeMaster(busy, masters, day.key, toMinutes(r.start), minutes)!
  return {
    id, master, date: day.key, start: r.start, minutes,
    masterName: mastersOf(a).find((m) => m.id === master)!.name, name: r.name.trim(), services: services.map((s) => s.name).join(', '),
  }
}

/** Stil Bulucu: kurallar brand.finder içinde. */
export function recommend(face: string, hair: string, daily: string, services: Service[] = brand.services) {
  const { cuts, hair: hairWhy, faces } = brand.finder
  const cut = cuts[daily][hair]
  const id = faces[face].swap?.[cut] ?? cut
  const style = brand.styles.find((x) => x.id === id)!
  return { style, service: serviceOf(style, services), why: `${hairWhy[hair]} ${faces[face].why}`, beard: faces[face].beard }
}
/** Hizmet panelden silinmiş veya pasif olabilir. */
export const serviceOf = (style: Style, services: Service[]): Service | undefined => services.find((x) => x.id === style.service)

export const totals = (services: Service[]) => ({
  minutes: services.reduce((s, x) => s + x.minutes, 0),
  price: services.reduce((s, x) => s + x.price, 0),
})

export interface Hint { text: string; action: string; remove: string[]; add?: string }

/** Paketin ayrı ayrı almaya göre güncel farkı; parçalardan biri satışta değilse veya fark yoksa null. */
export function packOffer(services: Service[]) {
  const { from, to } = brand.upgrade
  const parts = services.filter((s) => from.includes(s.id))
  const pack = services.find((s) => s.id === to)
  const separate = totals(parts).price
  return pack && parts.length === from.length && separate > pack.price ? { pack, separate, saving: separate - pack.price } : null
}

export function offerText(template: string, offer: NonNullable<ReturnType<typeof packOffer>>) {
  const values: Record<string, string> = { ayrı: formatTL(offer.separate), paket: offer.pack.name, fiyat: formatTL(offer.pack.price), avantaj: formatTL(offer.saving) }
  return template.replace(/\{(ayrı|paket|fiyat|avantaj)\}/g, (_, k) => values[k])
}

/** Fark kalmadıysa {avantaj} geçen parça rozetten düşer. */
export function badgeText(s: Service, services: Service[]) {
  const offer = s.id === brand.upgrade.to ? packOffer(services) : null
  return (s.badge ?? '').split(' · ').filter((p) => offer || !p.includes('{avantaj}')).join(' · ').replaceAll('{avantaj}', offer ? formatTL(offer.saving) : '')
}

/** Birbirini kapsayan seçimler için engellemeyen uyarılar; kurallar brand.overlaps ve brand.upgrade içinde. */
export function bookingHints(ids: string[], services: Service[] = brand.services, template: string = brand.upgrade.text): Hint[] {
  const { from, to } = brand.upgrade
  let active = ids
  const hints: Hint[] = []
  for (const o of brand.overlaps) {
    const remove = o.covers.filter((id) => active.includes(id))
    if (!active.includes(o.service) || !remove.length) continue
    hints.push({ text: o.text.replace('{ad}', services.find((s) => s.id === o.service)?.name ?? ''), action: 'Tekrarı çıkar', remove })
    active = active.filter((id) => !remove.includes(id))
  }
  const offer = packOffer(services)
  if (offer && from.every((id) => active.includes(id)) && !active.includes(to))
    hints.unshift({ text: offerText(template, offer), action: 'Pakete geç', remove: from, add: to })
  return hints
}

export const formatTL = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} TL`

export const intlPhone = brand.phone.replace(/\D/g, '').replace(/^0/, '90')
export const waLink = (text: string) => `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`

export function bookingMessage(b: { services: Service[]; master: string; day: Day; slot: string; name: string }) {
  const t = totals(b.services)
  return [
    `Merhaba ${brand.name}, siteden randevu aldım.`,
    '',
    `Ad soyad: ${b.name.trim()}`,
    `Tarih: ${b.day.date} ${dayName(b.day.key)}, ${b.slot}`,
    `Usta: ${b.master}`,
    'Hizmetler:',
    ...b.services.map((s) => `- ${s.name} (${s.minutes} dk, ${formatTL(s.price)})`),
    '',
    `Toplam: ${t.minutes} dk, ${formatTL(t.price)}`,
  ].join('\n')
}
