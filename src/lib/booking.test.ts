import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from '../services/availability.ts'
import { brand } from '../data/brand.ts'
import { ANY_MASTER, badgeText, bookingHints, bookingMessage, hoursRows, initialsOf, scheduleOf, isClosed, makeBooking, openDays, openStatus, recommend, shopMode, shopNow, slotGrid, slotsFor, totals, waLink } from './booking.ts'

// 2026-12-19 Cumartesi, 2026-12-20 Pazar (İstanbul = UTC+3)
const standard = scheduleOf(parse(null))
const at = (iso: string) => shopNow(new Date(iso))

test('İstanbul saati gün sınırını doğru geçer', () => {
  assert.deepEqual(at('2026-12-19T21:30:00Z'), { dateKey: '2026-12-20', weekday: 0, minutes: 30 })
})

test('açık/kapalı durumu', () => {
  assert.equal(openStatus(at('2026-12-19T06:00:00Z')).tone, 'open')
  assert.equal(openStatus(at('2026-12-19T18:00:00Z')).tone, 'closed')
  assert.equal(openStatus(at('2026-12-19T18:00:00Z')).detail, 'Açılış Pazartesi 09:00')
  assert.equal(openStatus(at('2026-12-20T09:00:00Z')).detail, 'Açılış yarın 09:00')
  assert.equal(openStatus(at('2026-12-21T05:00:00Z')).detail, 'Açılış bugün 09:00')
})

test('pazar listelenmez, geçmiş saatler ve kapanışı aşan slotlar çıkar', () => {
  const now = at('2026-12-19T12:10:00Z') // 15:10
  const days = openDays(now)
  assert.equal(days.length, 7)
  assert.ok(days.every((d) => d.weekday !== 0))
  const slots = slotsFor(days[0], 75, now)
  assert.equal(slots[0].time, '15:30')
  assert.equal(slots.at(-1)?.time, '19:30')
})

test('toplam ve WhatsApp mesajı', () => {
  const services = brand.services.filter((s) => ['imza-sac', 'damat'].includes(s.id))
  assert.deepEqual(totals(services), { minutes: 165, price: 2300 })
  const now = at('2026-12-21T05:00:00Z')
  const msg = bookingMessage({ services, master: 'Fark etmez', day: openDays(now)[0], slot: '10:00', name: ' Işık Öz ' })
  assert.match(msg, /Ad soyad: Işık Öz\nTarih: 21 Ara Pazartesi, 10:00\nUsta: Fark etmez/)
  assert.match(msg, /Toplam: 165 dk, 2\.300 TL/)
  const url = new URL(waLink(msg))
  assert.equal(url.pathname, '/905000000000')
  assert.equal(url.searchParams.get('text'), msg)
})

test('dükkân durumu elle ezilir ve ertesi gün düşer', () => {
  const now = at('2026-12-21T08:00:00Z') // Pazartesi 11:00
  assert.equal(openStatus(now, standard, 'break').tone, 'break')
  assert.deepEqual(openStatus(now, standard, 'closed'), { tone: 'closed', label: 'Bugün kapalı', detail: 'Açılış yarın 09:00' })
  assert.notEqual(openDays(now, standard, true)[0].key, now.dateKey)
  const a = { ...parse(null), shop: { mode: 'closed' as const, date: '2026-12-20' } }
  assert.equal(shopMode(a, now), 'normal')
})

test('kapalı hücreye taşan uzun hizmet de dolu sayılır', () => {
  const now = at('2026-12-21T05:00:00Z')
  const day = openDays(now)[0]
  const free = (dur: number, step = 30) => slotsFor(day, dur, now, standard, step, ['10:30']).filter((s) => !s.free).map((s) => s.time)
  assert.deepEqual(free(30), ['10:30'])
  assert.deepEqual(free(75), ['09:30', '10:00', '10:30'])
  assert.deepEqual(free(45, 60), ['10:00'])
  assert.ok(isClosed('10:00', 60, ['10:30']))
  assert.equal(slotGrid(day, standard, 45).at(-1), '20:15')
})

test('Stil Bulucu 48 birleşimin hepsinde öneri verir', () => {
  const [face, hair, daily] = brand.finder.questions.map((q) => q.options.map(([id]) => id))
  for (const f of face) for (const h of hair) for (const d of daily) {
    const r = recommend(f, h, d)
    assert.ok(r.style && r.service?.price && r.beard && !r.why.includes('undefined'))
  }
  assert.equal(recommend('uzun', 'duz', 'hacimli').style.id, 'side-part')
})

test('paket uyarıları tekrarı bulur, tasarrufu hesaplar, üst üste binmez', () => {
  const removes = (...ids: string[]) => bookingHints(ids).map((h) => h.remove)
  assert.deepEqual(removes('imza-sac'), [])
  assert.deepEqual(removes('sakal', 'komur', 'yikama'), [])
  assert.deepEqual(removes('imza-sac', 'signature'), [['imza-sac']])
  assert.deepEqual(removes('imza-sac', 'yikama'), [['yikama']])
  assert.deepEqual(removes('imza-sac', 'sakal', 'signature', 'yikama'), [['imza-sac', 'sakal'], ['yikama']])
  assert.deepEqual(removes(...brand.services.map((s) => s.id)), [['imza-sac', 'sakal', 'signature', 'yikama', 'komur']])
  const [save] = bookingHints(['imza-sac', 'sakal'])
  assert.equal(save.add, 'signature')
  assert.match(save.text, /700 TL.*650 TL.*50 TL daha uygun/)
})

test('özel gün haftalık düzeni ezer, saat satırları gruplanır', () => {
  const now = at('2026-12-19T06:00:00Z') // Cumartesi 09:00
  const s = { ...standard, special: { '2026-12-20': { open: '10:00', close: '12:00' }, '2026-12-21': null } }
  const days = openDays(now, s)
  assert.deepEqual(days.slice(0, 3).map((d) => d.key), ['2026-12-19', '2026-12-20', '2026-12-22'])
  assert.deepEqual(slotGrid(days[1], s), ['10:00', '10:30', '11:00', '11:30'])
  assert.equal(openStatus(at('2026-12-21T09:00:00Z'), s).detail, 'Açılış yarın 09:00')
  assert.deepEqual(openDays(now, { week: Array(7).fill(null), special: {} }), [])
  assert.deepEqual(hoursRows(standard).map((r) => [r.days, r.time]), [['Pazartesi–Cumartesi', '09:00–21:00'], ['Pazar', 'Kapalı']])
})

test('paket avantajı güncel fiyattan hesaplanır, fark kalmayınca susar', () => {
  const list = (price: number) => brand.services.map((s) => (s.id === 'signature' ? { ...s, price } : s))
  const badge = (price: number) => badgeText(list(price).find((s) => s.id === 'signature')!, list(price))
  assert.equal(badge(650), 'EN ÇOK TERCİH EDİLEN · 50 TL AVANTAJ')
  assert.equal(badge(600), 'EN ÇOK TERCİH EDİLEN · 100 TL AVANTAJ')
  assert.equal(badge(700), 'EN ÇOK TERCİH EDİLEN')
  assert.equal(bookingHints(['imza-sac', 'sakal'], list(700)).length, 0)
  assert.equal(bookingHints(['imza-sac', 'sakal'], list(600).filter((s) => s.id !== 'signature')).length, 0)
  assert.match(bookingHints(['imza-sac', 'yikama'])[0].text, /^İmza Saç Kesimi içinde/)
})

test('kısaltma addan Türkçe büyük harfle üretilir, girilen öncelikli', () => {
  assert.equal(initialsOf({ name: ' işık  öz ' }), 'İÖ')
  assert.equal(initialsOf({ name: 'Kerem Kaya', initials: 'KR' }), 'KR')
})

test('alınan saat o ustada süresi boyunca kapanır, aynı saat iki kez alınamaz', () => {
  const now = at('2026-12-21T05:00:00Z')
  const a = parse(null)
  const [first, second, third] = brand.masters.map((m) => m.id)
  const ask = (master: string, start = '10:00', services = ['signature']) => ({ services, master, date: '2026-12-21', start, name: ' Işık ' })
  const one = makeBooking(a, [], ask(first), now, '1')!
  assert.deepEqual([one.master, one.minutes, one.name], [first, 75, 'Işık'])
  const taken = (masters: string[], busy = [one]) => slotsFor(openDays(now)[0], 30, now, standard, 30, [], busy, masters).filter((s) => s.taken).map((s) => s.time)
  assert.deepEqual(taken([first]), ['10:00', '10:30', '11:00'])
  assert.deepEqual(taken([first, second]), [])
  assert.equal(makeBooking(a, [one], ask(first, '09:30'), now, '2'), null) // 75 dk, 10:00'a taşar
  const two = makeBooking(a, [one], ask(ANY_MASTER), now, '2')!
  assert.equal(two.master, second)
  const three = makeBooking(a, [one, two], ask(ANY_MASTER), now, '3')!
  assert.equal(three.master, third)
  assert.equal(makeBooking(a, [one, two, three], ask(ANY_MASTER), now, '4'), null)
  // Kapalı saat, izinli usta, geçmiş saat, ızgara dışı saat, bilinmeyen hizmet
  assert.equal(makeBooking({ ...a, closedSlots: { '2026-12-21': ['10:00'] } }, [], ask(first), now, '5'), null)
  assert.equal(makeBooking({ ...a, mastersOff: { [first]: '' } }, [], ask(first), now, '5'), null)
  assert.equal(makeBooking(a, [], ask(first), at('2026-12-21T08:00:00Z'), '5'), null)
  assert.equal(makeBooking(a, [], ask(first, '10:07'), now, '5'), null)
  assert.equal(makeBooking(a, [], ask(first, '10:00', ['yok']), now, '5'), null)
})
