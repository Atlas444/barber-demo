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
  const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_PIN'].filter((k) => !env(k))
  if (missing.length) {
    console.error('Eksik ortam değişkeni:', missing.join(', '))
    return json(500, { error: 'Sunucu ayarı eksik.' })
  }
  if (!['GET', 'POST', 'PUT'].includes(req.method)) return json(405, { error: 'Desteklenmeyen istek.' })
  if (req.method !== 'GET' && !(await pinOk(req, env('ADMIN_PIN')))) return json(401, { error: 'PIN yanlış.' })
  try {
    return req.method === 'PUT' ? await write(req) : await read()
  } catch (error) {
    // Beklenmeyen hatanın metni başlıktaki anahtarı içerebilir: yalnızca türü yazılır
    const detail = error instanceof SupabaseError ? error.message : `Bağlantı hatası: ${(error as Error).name}`
    console.error('Supabase:', detail, '| anahtar:', keyKind())
    // shortcut: teşhis için ayrıntı herkese görünür, bağlantı çalışınca detail ve key kaldırılacak
    return json(502, { error: 'Veritabanına ulaşılamadı.', detail, key: keyKind() })
  }
}
