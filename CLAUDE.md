# Atlas Barber Lab

Kartal'daki bir erkek berberi için tek sayfalık, koyu/altın temalı tanıtım + randevu sitesi. Başka esnaflara uyarlanan **ana şablon**. Arayüz dili Türkçe (ç ğ ı İ ö ş ü eksiksiz).

Yığın: Vite 8, React 19, TypeScript 7, Tailwind v4 (`src/index.css` içinde `@theme`), Framer Motion, GSAP ScrollTrigger + Lenis, lucide-react. Sunucu: tek Netlify fonksiyonu + Supabase. Yazı tipleri (Google Fonts): Playfair Display (`font-brand`: marka adı, hero ve bölüm başlıkları), Archivo (`font-display`: kart başlıkları, fiyatlar), Geist, Geist Mono.

## Komutlar
- `npm run dev`: geliştirme, http://localhost:5173
- `npm run build`: tip kontrolü + `dist/`
- `npm test`: randevu ve müsaitlik mantığı. Mantık ya da hizmet verisi değişince çalıştır.
- `npm run preview`: `dist` önizleme

## Dosya haritası
- `src/data/brand.ts`: **tek ayar dosyası**. Marka, SEO, adres, telefon, saatler, hizmetler, çakışma kuralları (`overlaps`, `upgrade`), ustalar, stiller, Stil Bulucu, mekân, yorumlar, istatistikler. Saatler, hizmetler, ustalar ve `upgrade.text` yalnızca **başlangıç verisidir**
- `src/services/availability.ts`: **merkezi veri katmanı**. Dükkân/usta durumu, haftalık saatler, özel günler, hizmetler, ustalar, paket önerisi; doğrulama kuralları, `DEMO_MODE`, `Backend` arayüzü. Bileşenler `brand.services`/`brand.hours` ya da `brand.masters` okumaz: `useBooking()` içindeki `catalog` (aktif hizmetler), `hours` ve `masters` kullanılır
- `netlify/functions/state.ts` + `netlify.toml`: Supabase'e giden tek uç, testi `src/services/state.test.ts`
- `src/components/Admin.tsx` (panel kabuğu + Bugün), `AdminTabs.tsx` (Özel Gün, Saatler, Hizmetler, Ustalar)
- `src/lib/booking.ts`: saat, slot, toplam, `makeBooking` (randevu kuralı, sunucuda ve demoda aynı), `bookingHints`, WhatsApp metni (saf mantık, testli)
- `src/lib/BookingContext.tsx`: seçim durumu. `src/lib/scroll.ts`: Lenis/ScrollTrigger, `useModal`
- `src/components/ui.tsx`: ortak parçalar (`Button`, `Head`, `RouteLink`, `Lines`, `Count`); yenisini yazmadan önce bak
- `public/images/stiller/<stil-id>.webp`: yapay zekâ ile üretilmiş stil fotoğrafları (800×1200). `scripts/render_styles.py` yerel Z-Image-Turbo modeliyle (Apache 2.0, ~31 GB, 12 GB ekran kartı) her stilden birkaç deneme üretir, en iyisi elle seçilir. Aynı adla gerçek fotoğraf konabilir.
- `public/tanitim.html`: berberlere gönderilen özellik tanıtımı (`/tanitim.html`, aramada çıkmaz). Müşteri kopyasında sil.
- `public/images/mekan/`: **henüz yok**. Fotoğraf gelince oluştur: `ic-mekan-genel.jpg`, `dis-cephe.jpg`, `kesim-istasyonlari.jpg`, `bekleme-alani.jpg`. Yoksa `VenueDrawing.tsx` çizimi görünür.

## Bölüm sırası (`src/App.tsx`)
| No | Bölüm | id | Bileşen |
|---|---|---|---|
| – | Hero + Canlı Stüdyo Kartı | `top` | `Hero` |
| 01 | Hizmetler ve Fiyatlar | `hizmetler` | `Services` |
| 02 | Ustalar | `ustalar` | `Masters` |
| 03 | Randevunu Kur | `randevu` | `Booking` (bölüm + çekmece) |
| 04 | Mekân & Stüdyo | `mekan` | `Venue` |
| 05 | İmza Stiller & Kesim Rehberi | `stiller` | `StyleGuide` |
| 06 | Sana Uygun Kesimi Bul | `stil-bulucu` | `StyleFinder` |
| 07 | Müşteri Yorumları | `yorumlar` | `Reviews` |
| 08 | Konum & İletişim + Footer | `konum` | `Closing` |

## Korunacak kurallar
- **Kesim Rehberi** düz grid: masaüstü 3×2, tablet 2×3, mobil 2 sütun (kare görsel, ad ve özet; ayrıntı dokununca açılır). GSAP yatay kaydırma/pin geri gelmez; stil kartında ve büyük görünümde "Bu stil için randevu al" butonu olmaz.
- **Ustalar**: yüzde, puan ya da bar yok. Deneyim yılı, odak alanları, kısa not, canlı müsaitlik rozeti kalır.
- Ekranda "Fotoğraf ekle:", kırık görsel ya da eski "MAKAS & FORM" adı görünmez.
- **Hero** sade çağrı metni ve sabit "Yol Tarifi Al" bağlantısıyla (`mapsDirectionsUrl`, yeni sekme) tek ekrana sığar: 390×844, 1366×768, 1440×900.
- Mobil (<768 px) kompakt ve dikey: hizmetler ince açılır satır (`Services.tsx` içinde `Row`, masaüstü `Card`), ustalar 2 sütun (not "Hakkında" ile açılır, dar sütuna paragraf konmaz). Bu üç bölümde yatay kaydırma/carousel yok, taşma yok (360 ve 390 px'te kontrol et).
- **Yorumlar** mobilde (<768 px) tek kartlık dikey dönme dolap (`Reviews.tsx` içinde `Wheel`): sürükleme yalnızca kartta çalışır, kart dışı normal sayfa kaydırmasıdır. Masaüstü kayan şerit.
- **Randevu uyarıları** (çakışma, paket avantajı) engellemez: "Devam et" hep çalışır.
- Preloader, `prefers-reduced-motion` desteği, klavye/odak davranışı bozulmaz.
- Müşteriye özel metin bileşene yazılmaz, `brand.ts`'e girer.

## Yönetim paneli
`#yonetim`. Renk, font ve düzen ayarı **eklenmez**.
- **Bugün**: siteden alınan randevular (iptal edince saat açılır), dükkân durumu, usta müsaitliği, randevu aralığı, kapalı slotlar
- **Özel Gün**: "Yarın Kapalı", tarihe özel kapalı/saat (haftalık düzeni ezer)
- **Saatler**: Pzt–Paz açık/kapalı ve saat
- **Ustalar**: ekle, adını/kısaltmasını/kart bilgisini düzenle, onayla sil (en az bir usta kalır). Liste kaydedilmediyse `brand.masters` kullanılır
- **Hizmetler**: ekle, düzenle, sil, pasif yap; paket önerisi metni ve avantaj. Avantaj ayrı saklanmaz, paket fiyatını değiştirir. Öneri hizmet id'lerine bağlıdır (`brand.upgrade`): parçası silinirse kapanır, geçici durdurma için pasif yap.

**Yayında:** veri Supabase `barber_state` tablosunda (`id = 'default'`, `payload` jsonb). Site `/.netlify/functions/state` adresinden okur (açılışta, sekmeye dönünce ve dakikada bir), panel oraya yazar. PIN'i sunucu doğrular. Netlify ortam değişkenleri: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PIN`. Bunlar koda, `VITE_` değişkenine ya da bu dosyaya **yazılmaz**. Kayıt tüm veriyi yazar (son yazan kazanır). 502 gelirse sebep Netlify fonksiyon günlüğündedir. Yeni tabloda izin gerekir: `grant select, insert, update on public.barber_state to service_role;` ve `alter table public.barber_state enable row level security;`

**Demo modu:** (`DEMO_MODE`) yalnızca `npm run dev`. Veri o tarayıcının `localStorage`'ında, PIN `1234`. "Varsayılana sıfırla" yalnızca burada görünür. `npm run preview` fonksiyonu çalıştırmaz: site varsayılanları gösterir, panel açılmaz.

**Randevular:** Müşteri "WhatsApp'ta Onayla"ya basınca saat o usta için kapanır (diğerleri "Alındı" görür) ve WhatsApp mesajı açılır; ayrıca onay beklenmez. Kayıt aynı tabloda `id = 'bookings'` satırıdır, `rev` ile korunur; panel kaydı onu ezmez. Herkese açık yanıtta ad ve hizmet **bulunmaz**. Geçmiş günler sonraki yazmada silinir.

## Yeni müşteriye uyarlama
1. Ana şablonu kopyala (`node_modules` ve `dist` hariç), `npm install`.
2. `src/data/brand.ts`'i baştan sona güncelle. `stats`, `reviews`, telefon, sosyal bağlantılar ve "EN ÇOK TERCİH EDİLEN" rozeti demodur; gerçeğiyle değiştir ya da kaldır.
3. Gerçek Google yorumlarını `reviews`'a gir. Google yorum linki için henüz alan yok; istenirse `brand.ts` ve `Reviews.tsx`'e ekle.
4. `public/images/mekan/` fotoğraflarını ve gerekiyorsa `public/favicon.svg`'yi koy.
5. `npm test`, `npm run build`, 390 px ve masaüstünde gözle kontrol.
6. Müşteri için Supabase'de `barber_state` tablosu aç, depoyu Netlify'a bağla, üç ortam değişkenini gir. Yalnızca `dist` yüklemek fonksiyonu yayınlamaz; panel çalışmaz.
