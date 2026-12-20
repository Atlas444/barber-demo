# Atlas Barber Lab

Kartal'daki bir erkek berberi için tek sayfalık, koyu/altın temalı tanıtım + randevu sitesi. Başka esnaflara uyarlanan **ana şablon**. Arayüz dili Türkçe (ç ğ ı İ ö ş ü eksiksiz).

Yığın: Vite 8, React 19, TypeScript 7, Tailwind v4 (`src/index.css` içinde `@theme`), Framer Motion, GSAP ScrollTrigger + Lenis, lucide-react. Sunucu yok. Yazı tipleri (Google Fonts): Playfair Display (`font-brand`: marka adı, hero ve bölüm başlıkları), Archivo (`font-display`: kart başlıkları, fiyatlar), Geist, Geist Mono.

## Komutlar
- `npm run dev`: geliştirme, http://localhost:5173
- `npm run build`: tip kontrolü + `dist/`
- `npm test`: randevu ve müsaitlik mantığı. Mantık ya da hizmet verisi değişince çalıştır.
- `npm run preview`: `dist` önizleme

## Dosya haritası
- `src/data/brand.ts`: **tek ayar dosyası**. Marka, SEO, adres, telefon, saatler, hizmetler, çakışma kuralları (`overlaps`, `upgrade`), ustalar, stiller, Stil Bulucu, mekân, yorumlar, istatistikler, PIN. Saatler, hizmetler ve `upgrade.text` yalnızca **başlangıç verisidir**
- `src/services/availability.ts`: **merkezi veri katmanı**. Dükkân/usta durumu, haftalık saatler, özel günler, hizmetler, paket önerisi; doğrulama kuralları, `DEMO_MODE`, `Backend` arayüzü. Bileşenler `brand.services`/`brand.hours` okumaz: `useBooking()` içindeki `catalog` (aktif hizmetler) ve `hours` kullanılır
- `src/components/Admin.tsx` (panel kabuğu + Bugün), `AdminTabs.tsx` (Özel Gün, Saatler, Hizmetler)
- `src/lib/booking.ts`: saat, slot, toplam, `bookingHints`, WhatsApp metni (saf mantık, testli)
- `src/lib/BookingContext.tsx`: seçim durumu. `src/lib/scroll.ts`: Lenis/ScrollTrigger, `useModal`
- `src/components/ui.tsx`: ortak parçalar (`Button`, `Head`, `RouteLink`, `Lines`, `Count`); yenisini yazmadan önce bak
- `public/images/stiller/<stil-id>.webp`: 3D saç görselleri, `scripts/render_styles.py` üretir (Python: numpy, scipy, opencv-python, torch). Aynı adla gerçek fotoğraf konabilir.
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
- **Kesim Rehberi** düz grid: masaüstü 3×2, tablet 2×3, mobil 2 sütun (kısa görsel; ayrıntı dokununca açılır). GSAP yatay kaydırma/pin geri gelmez; stil kartında ve büyük görünümde "Bu stil için randevu al" butonu olmaz.
- **Ustalar**: yüzde, puan ya da bar yok. Deneyim yılı, odak alanları, kısa not, canlı müsaitlik rozeti kalır.
- Ekranda "Fotoğraf ekle:", kırık görsel ya da eski "MAKAS & FORM" adı görünmez.
- **Hero** sade çağrı metni ve sabit "Yol Tarifi Al" bağlantısıyla (`mapsDirectionsUrl`, yeni sekme) tek ekrana sığar: 390×844, 1366×768, 1440×900.
- Mobil (<768 px) kompakt ve dikey: hizmetler ince açılır satır (`Services.tsx` içinde `Row`, masaüstü `Card`), ustalar 2 sütun. Bu üç bölümde yatay kaydırma/carousel yok, taşma yok (360 ve 390 px'te kontrol et).
- **Yorumlar** mobilde (<768 px) tek kartlık dikey dönme dolap (`Reviews.tsx` içinde `Wheel`): sürükleme yalnızca kartta çalışır, kart dışı normal sayfa kaydırmasıdır. Masaüstü kayan şerit.
- **Randevu uyarıları** (çakışma, paket avantajı) engellemez: "Devam et" hep çalışır.
- Preloader, `prefers-reduced-motion` desteği, klavye/odak davranışı bozulmaz.
- Müşteriye özel metin bileşene yazılmaz, `brand.ts`'e girer.

## Yönetim paneli
`#yonetim`, demo PIN `7745` (`brand.adminPin`). Renk, font ve düzen ayarı **eklenmez**.
- **Bugün**: dükkân durumu, usta müsaitliği, randevu aralığı, kapalı slotlar
- **Özel Gün**: "Yarın Kapalı", tarihe özel kapalı/saat (haftalık düzeni ezer)
- **Saatler**: Pzt–Paz açık/kapalı ve saat
- **Hizmetler**: ekle, düzenle, sil, pasif yap; paket önerisi metni ve avantaj. Avantaj ayrı saklanmaz, paket fiyatını değiştirir. Öneri hizmet id'lerine bağlıdır (`brand.upgrade`): parçası silinirse kapanır, geçici durdurma için pasif yap.

**Demo modu:** (`DEMO_MODE`, `remote` boşken açık) veri yalnızca o tarayıcının `localStorage`'ında (`atlas-availability`); başka cihazlar görmez. "Varsayılana sıfırla" kaydı siler. PIN istemci kodunda göründüğü için güvenlik sağlamaz. Randevular kaydedilmez, WhatsApp mesajı olarak açılır.

**Gerçek teslimde:** `availability.ts` içindeki `remote`'a Supabase ya da Firebase için bir `Backend` (`watch`, `save`) ver; gerisi değişmez, demo modu kendiliğinden kapanır. `save` tüm kaydı yazar (son yazan kazanır), PIN yerine gerçek şifreli giriş kur, yazma yetkisini sunucu kurallarıyla sınırla.

## Yeni müşteriye uyarlama
1. Ana şablonu kopyala (`node_modules` ve `dist` hariç), `npm install`.
2. `src/data/brand.ts`'i baştan sona güncelle. `stats`, `reviews`, telefon, sosyal bağlantılar ve "EN ÇOK TERCİH EDİLEN" rozeti demodur; gerçeğiyle değiştir ya da kaldır.
3. Gerçek Google yorumlarını `reviews`'a gir. Google yorum linki için henüz alan yok; istenirse `brand.ts` ve `Reviews.tsx`'e ekle.
4. `public/images/mekan/` fotoğraflarını ve gerekiyorsa `public/favicon.svg`'yi koy.
5. `npm test`, `npm run build`, 390 px ve masaüstünde gözle kontrol.
6. `dist` **içeriğini** alan adının kök dizinine yükle (yollar `/` ile başlar; alt klasör için Vite `base` ve görsel yolları değişmeli).
