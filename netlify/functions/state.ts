/**
 * Site durumu (saatler, hizmetler, müsaitlik): Supabase `barber_state` tablosunda id = 'default' satırı.
 *   GET   herkese açık okuma          → { payload }
 *   POST  panel girişi (x-admin-pin)  → { payload }
 *   PUT   kaydetme (x-admin-pin)      → 204
 * Service role anahtarı RLS'i aşar; yalnızca burada, sunucuda kalır.
 */
declare const process: { env: Record<string, string | undefined> }

const MAX_BYTES = 200_000

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).join()

// shortcut: deneme sınırı yok, kısa PIN denenerek bulunabilir; uzun ADMIN_PIN kullan, gerekirse Netlify rate limit kuralı ekle
const pinOk = async (req: Request, pin: string) => (await digest(req.headers.get('x-admin-pin') ?? '')) === (await digest(pin))

async function supabase(query: string, init: RequestInit = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const res = await fetch(`${process.env.SUPABASE_URL!.replace(/\/+$/, '')}/rest/v1/barber_state${query}`, {
    ...init,
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', ...init.headers },
  })
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`)
  return res
}

async function read() {
  const rows = (await (await supabase('?id=eq.default&select=payload')).json()) as { payload: unknown }[]
  return json(200, { payload: rows[0]?.payload ?? null })
}

async function write(req: Request) {
  const text = await req.text()
  if (text.length > MAX_BYTES) return json(413, { error: 'Veri çok büyük.' })
  let payload: unknown
  try {
    payload = JSON.parse(text)
  } catch {
    /* aşağıda reddedilir */
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return json(400, { error: 'Geçersiz veri.' })
  await supabase('?on_conflict=id', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 'default', payload }),
  })
  return new Response(null, { status: 204 })
}

export default async (req: Request) => {
  const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_PIN'].filter((k) => !process.env[k])
  if (missing.length) {
    console.error('Eksik ortam değişkeni:', missing.join(', '))
    return json(500, { error: 'Sunucu ayarı eksik.' })
  }
  if (!['GET', 'POST', 'PUT'].includes(req.method)) return json(405, { error: 'Desteklenmeyen istek.' })
  if (req.method !== 'GET' && !(await pinOk(req, process.env.ADMIN_PIN!))) return json(401, { error: 'PIN yanlış.' })
  try {
    return req.method === 'PUT' ? await write(req) : await read()
  } catch (error) {
    console.error(error) // ayrıntı yalnızca Netlify günlüğünde
    return json(502, { error: 'Veritabanına ulaşılamadı.' })
  }
}
