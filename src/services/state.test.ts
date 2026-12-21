import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import handler from '../../netlify/functions/state.ts'
import { openDays, shopNow } from '../lib/booking.ts'

let table: Record<string, any>
let calls: { url: string; init: RequestInit }[]
let failing = false

beforeEach(() => {
  table = {}
  calls = []
  failing = false
  Object.assign(process.env, { SUPABASE_URL: 'https://db.example/', SUPABASE_SERVICE_ROLE_KEY: 'gizli', ADMIN_PIN: 'dogru-pin' })
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    if (failing) return new Response('gizli ayrinti', { status: 500 })
    const body = init.body ? JSON.parse(init.body as string) : null
    if (init.method === 'PATCH') {
      if (new URL(url).searchParams.get('payload->>rev') !== `eq.${table.bookings.rev}`) return Response.json([])
      table.bookings = body.payload
      return Response.json([{}])
    }
    if (init.method !== 'POST') return Response.json(Object.entries(table).map(([id, payload]) => ({ id, payload })))
    const keep = new Headers(init.headers).get('prefer')?.includes('ignore-duplicates') && body.id in table
    if (!keep) table[body.id] = body.payload
    return new Response(null, { status: 201 })
  }) as typeof fetch
})

const call = (method: string, pin?: string, body?: string) =>
  handler(new Request('https://site.example/.netlify/functions/state', { method, body, headers: pin ? { 'x-admin-pin': pin } : {} }))

test('boş tablo null döner, kaydedilen veri geri okunur', async () => {
  assert.deepEqual(await (await call('GET')).json(), { payload: null, bookings: [] })
  assert.equal((await call('PUT', 'dogru-pin', '{"interval":45}')).status, 204)
  assert.deepEqual(await (await call('GET')).json(), { payload: { interval: 45 }, bookings: [] })
  assert.equal(calls[0].url, 'https://db.example/rest/v1/barber_state?id=in.(default,bookings)&select=id,payload')
  assert.equal(JSON.parse(calls[1].init.body as string).id, 'default')
})

test('PIN olmadan veya yanlış PIN ile giriş ve yazma yok', async () => {
  for (const pin of [undefined, 'yanlis']) {
    assert.equal((await call('POST', pin)).status, 401)
    assert.equal((await call('PUT', pin, '{"interval":45}')).status, 401)
    assert.equal((await call('DELETE', pin, '{"id":"1"}')).status, 401)
  }
  assert.equal(calls.length, 0)
  assert.equal((await call('POST', 'dogru-pin')).status, 200)
})

test('Supabase hatasının sebebi yalnızca günlüğe yazılır, anahtar hiçbir yere', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const logged = (i: number) => log.mock.calls[i].arguments.join(' ')
  const key = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'anon', ref: 'db' }))}.imza`
  process.env.SUPABASE_SERVICE_ROLE_KEY = ` ${key}\n`
  let sent: Record<string, string> = {}
  globalThis.fetch = (async (_: string, init: RequestInit) => {
    sent = init.headers as Record<string, string>
    return Response.json({ code: '42501', message: 'permission denied for table barber_state' }, { status: 403 })
  }) as typeof fetch
  const body = await (await call('GET')).json()
  assert.deepEqual(body, { error: 'Veritabanına ulaşılamadı.' })
  assert.equal(logged(0), 'Supabase: HTTP 403 | 42501 | permission denied for table barber_state | anahtar: jwt, role=anon, proje aynı')
  assert.equal(sent.authorization, `Bearer ${key}`)
  globalThis.fetch = (async () => { throw new TypeError(`Bearer ${key} is an invalid header value`) }) as typeof fetch
  assert.doesNotMatch((await (await call('GET')).text()) + logged(1), /eyJ/)
})

test('bozuk veri, eksik ayar ve veritabanı hatası sızdırmadan reddedilir', async () => {
  for (const body of ['', 'x', 'null', '[]', '5']) assert.equal((await call('PUT', 'dogru-pin', body)).status, 400)
  assert.equal((await call('OPTIONS', 'dogru-pin')).status, 405)
  failing = true
  const res = await call('GET')
  assert.equal(res.status, 502)
  assert.doesNotMatch(await res.text(), /gizli/)
  delete process.env.ADMIN_PIN
  assert.equal((await call('PUT', undefined, '{}')).status, 500)
})

const day = openDays(shopNow())[1].key
const ask = JSON.stringify({ services: ['imza-sac'], master: 'kerem', date: day, start: '10:00', name: 'Gizli Müşteri' })

test('aynı anda gelen iki istekten yalnızca biri saati alır, ad herkese açık yanıtta yok', async () => {
  const results = await Promise.all([call('PATCH', undefined, ask), call('PATCH', undefined, ask)])
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  assert.equal(table.bookings.list.length, 1)
  const text = await (await call('GET')).text()
  assert.doesNotMatch(text, /Gizli/)
  assert.deepEqual(JSON.parse(text).bookings, [{ master: 'kerem', date: day, start: '10:00', minutes: 45 }])
  // Panel ayar kaydı randevuları silmez
  assert.equal((await call('PUT', 'dogru-pin', '{"interval":30}')).status, 204)
  const { bookings } = await (await call('POST', 'dogru-pin')).json()
  assert.equal(bookings[0].name, 'Gizli Müşteri')
  assert.deepEqual(await (await call('DELETE', 'dogru-pin', JSON.stringify({ id: bookings[0].id }))).json(), { bookings: [] })
  assert.equal((await call('PATCH', undefined, ask)).status, 200)
})

test('eksik randevu isteği reddedilir, geçmiş randevu ayıklanır', async () => {
  for (const bad of ['{}', '{"services":"x"}', ask.replace('Gizli Müşteri', ' '), ask.replace('"kerem"', '5')]) assert.equal((await call('PATCH', undefined, bad)).status, 400)
  table.bookings = { rev: 4, list: [{ id: 'eski', master: 'kerem', date: '2020-01-01', start: '10:00', minutes: 45 }] }
  assert.equal((await call('PATCH', undefined, ask)).status, 200)
  assert.deepEqual([table.bookings.rev, table.bookings.list.length], [5, 1])
})
