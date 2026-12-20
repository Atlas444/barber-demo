/**
 * TEK AYAR DOSYASI: başka bir esnafa uyarlamak için yalnızca burayı değiştir.
 * Saatler, hizmetler, ustalar ve paket önerisi burada yalnızca başlangıç verisidir; panelden değişenler src/services/availability.ts'ten okunur.
 */

export type Category = 'sac' | 'sakal' | 'bakim' | 'vip'
export type StyleId = 'low-fade' | 'skin-fade' | 'textured-crop' | 'buzz-cut' | 'side-part' | 'sakal'
export type ServiceIcon = 'scissors' | 'beard' | 'crown' | 'droplets' | 'mask' | 'gem'
export type VenueArt = 'studio' | 'facade' | 'stations' | 'lounge'
export type FeatureIcon = 'door' | 'chair' | 'coffee' | 'wifi' | 'parking'

export interface Service {
  id: string
  name: string
  description: string
  minutes: number
  price: number
  categories: Category[]
  icon: ServiceIcon
  /** Kartta görünen kısa içerik etiketleri */
  features: string[]
  /** “Neler dahil?” açılınca görünen metin */
  details: string
  /** {avantaj}: paketin güncel fiyat farkı */
  badge?: string
  featured?: boolean
  /** false: sitede görünmez, panelde durur */
  active?: boolean
}

/** `service` seçiliyken `covers` içindekiler tekrardır. {ad}: hizmetin güncel adı */
export interface Overlap { service: string; covers: string[]; text: string }

export interface Master {
  id: string
  name: string
  /** Boşsa addan üretilir */
  initials?: string
  role: string
  years: number
  focus: string[]
  note: string
  days: string
}

export interface Style {
  id: StyleId
  title: string
  summary: string
  description: string
  face: string
  hair: string
  renew: string
  /** Süre ve Stil Bulucu’daki fiyat bu hizmetten okunur. */
  service: string
}

export interface VenueItem {
  title: string
  note: string
  area: 'dis' | 'ic'
  image: string
  art: VenueArt
}

/** Pazar = 0 … Cumartesi = 6. Kapalı gün: null */
export interface Span { open: string; close: string }
export type Hours = (Span | null)[]
const weekday = { open: '09:00', close: '21:00' }

const address = {
  full: 'Ankara Caddesi No:42, Kartal, İstanbul',
  lines: ['Ankara Caddesi No:42', 'Kartal, İstanbul'],
  short: 'Ankara Caddesi No:42, Kartal',
}
const instagram = 'https://www.instagram.com/atlasbarberlab'

export const brand = {
  name: 'Atlas Barber Lab',
  heroLines: ['Atlas', 'Barber Lab'],
  descriptor: 'Erkek berberi ve bakım stüdyosu',
  tagline: 'Kartal / İstanbul · Est. 2019',
  intro: 'Stilini bul, ustanı seç, saatini ayır. Gerisi bizde.',
  seo: {
    title: 'Atlas Barber Lab | Kartal Erkek Berberi',
    description:
      'Kartal Ankara Caddesi’nde erkek berberi: saç kesimi, sakal şekillendirme, cilt bakımı ve damat paketi. WhatsApp ile randevu al.',
  },

  // Yönetim paneli (#yonetim) demo kilidi. Bu PIN tarayıcıya giden kodda görünür, güvenlik sağlamaz:
  // canlı satışta gerçek kimlik doğrulamaya (ör. Supabase Auth / Firebase Auth) geçir.

  phone: '0500 000 00 00',
  address,
  /** Pin değil, doğrudan yol tarifi ekranını açar. */
  mapsDirectionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.full)}`,
  timeZone: 'Europe/Istanbul',
  // Varsayılan saatler; işletme sahibi yönetim panelinden değiştirebilir.
  hours: [null, weekday, weekday, weekday, weekday, weekday, weekday] as Hours,
  social: [
    { label: 'Instagram', url: instagram },
    { label: 'TikTok', url: 'https://www.tiktok.com/' },
    { label: 'YouTube', url: 'https://www.youtube.com/' },
  ],
  instagramNote: { text: 'Güncel kesimler için Instagram’da @atlasbarberlab', url: instagram },
  // Saatler ve adres şeride otomatik eklenir.
  marquee: ['Low Fade', 'Makas Kesim', 'Sakal Kesim & Şekillendirme', 'Sıcak Havlu', 'Damat Bakımı'],

  // DEMO: yayına almadan önce gerçek rakamlarla değiştir.
  stats: [
    { value: 4.9, decimals: 1, suffix: '★', label: 'Google puanı' },
    { value: 3800, decimals: 0, suffix: '+', label: 'tamamlanan kesim' },
    { value: 7, decimals: 0, suffix: ' yıl', label: 'Kartal’da' },
  ],

  services: [
    {
      id: 'imza-sac', name: 'İmza Saç Kesimi', description: 'Yüzüne ve günlük kullanımına göre planlanan tam saç kesimi.', minutes: 45, price: 450, categories: ['sac'], icon: 'scissors',
      features: ['Yüz şekline göre kesim', 'Yıkama & masaj', 'Fön & şekillendirme'],
      details: 'Kısa bir konuşmayla başlarız, boyu birlikte belirleriz. Kesimden sonra saçın yıkanır, fönlenir ve evde nasıl şekil vereceğin gösterilir.',
    },
    {
      id: 'sakal', name: 'Sakal Kesim & Şekillendirme', description: 'Yanak ve boyun hattı temiz, boyu dengeli sakal.', minutes: 30, price: 250, categories: ['sakal'], icon: 'beard',
      features: ['Ustura ile net hat', 'Boy ve simetri ayarı', 'Sakal yağı & bakım'],
      details: 'Sakal boyu yüzüne göre eşitlenir, yanak ve boyun hattı usturayla çizilir. Sakal yağıyla yumuşatılıp taranarak bitirilir.',
    },
    {
      id: 'signature', name: 'Atlas Signature Paket', description: 'Saç ve sakal tek seansta, sıcak havluyla birlikte.', minutes: 75, price: 650, categories: ['sac', 'sakal'], icon: 'crown',
      features: ['İmza saç kesimi', 'Sakal şekillendirme', 'Sıcak havlu', 'Yıkama & fön'],
      details: 'İmza Saç Kesimi ve Sakal Kesim & Şekillendirme’nin tamamını içerir. Ustura öncesi sıcak havlu eklenir, yıkama ve fönle biter.',
      badge: 'EN ÇOK TERCİH EDİLEN · {avantaj} AVANTAJ', featured: true,
    },
    {
      id: 'yikama', name: 'Yıkama, Masaj & Şekillendirme', description: 'Kesim olmadan ferahlık ve hazır bir görünüm.', minutes: 25, price: 180, categories: ['sac', 'bakim'], icon: 'droplets',
      features: ['Derin temizlik', 'Saç derisi masajı', 'Fön & ürünle şekil'],
      details: 'Saç iki kez yıkanır, saç derisine masaj yapılır. Fön ve saç tipine uygun ürünle şekil verilir.',
    },
    {
      id: 'komur', name: 'Kömür Maskeli Cilt Bakımı', description: 'Yağlanan ve yorgun görünen cilt için temizlik.', minutes: 40, price: 420, categories: ['bakim'], icon: 'mask',
      features: ['Buharla gözenek açma', 'Kömür maske', 'Tonik & nemlendirme'],
      details: 'Cilt buharla yumuşatılır, kömür maske uygulanır ve temizlenir. Tonik ve nemlendiriciyle biter. Hassas cildin varsa önceden söyle.',
    },
    {
      id: 'damat', name: 'VIP Damat & Özel Gün Bakımı', description: 'Düğün, nişan ve çekim günü için eksiksiz hazırlık.', minutes: 120, price: 1850, categories: ['bakim', 'vip'], icon: 'gem',
      features: ['Saç & sakal', 'Cilt bakımı', 'Sıcak havlu & masaj', 'İkram'],
      details: 'Saç, sakal ve cilt bakımı tek randevuda acele etmeden yapılır. Sıcak havlu, masaj ve ikram dahildir. Özel günden bir iki gün önce gelmeni öneririz.',
      badge: 'ÖZEL GÜN',
    },
  ] as Service[],

  // Randevudaki uyarılar. Sıra önemlidir: üstteki kuralın kapsadığı hizmet için alttakiler tekrar uyarmaz.
  overlaps: [
    { service: 'damat', covers: ['imza-sac', 'sakal', 'signature', 'yikama', 'komur'], text: 'VIP bakım zaten saç, sakal ve cilt bakımını içerir.' },
    { service: 'signature', covers: ['imza-sac', 'sakal'], text: 'Seçtiğin paket zaten saç ve sakal kesimini kapsıyor. Tek kişi için alıyorsan fazladan eklenmiş olabilir.' },
    { service: 'signature', covers: ['yikama'], text: '{ad} içinde yıkama ve fön zaten yer alır.' },
    { service: 'imza-sac', covers: ['yikama'], text: '{ad} içinde yıkama ve fön zaten yer alır.' },
  ] as Overlap[],
  /** Ayrı ayrı seçilince pakete yönlendirir; süslü parantezler güncel fiyatlardan dolar. */
  upgrade: { from: ['imza-sac', 'sakal'], to: 'signature', text: 'İkisini ayrı almak {ayrı} — {paket} ({fiyat}) ile {avantaj} daha uygun ve sıcak havlu dahil.' },

  masters: [
    {
      id: 'kerem', name: 'Kerem Kaya', role: 'Baş Stilist', years: 9, days: 'Pzt–Cmt',
      focus: ['Low Fade', 'Taper', 'Makas Kesim'],
      note: 'Kısa yanlar ve temiz geçiş isteyenler için ideal. Kesimden önce nasıl kullandığını sorar, ona göre boy bırakır.',
    },
    {
      id: 'mert', name: 'Mert Aydın', role: 'Klasik Kesim & Sakal', years: 7, days: 'Pzt–Cmt',
      focus: ['Sakal Şekillendirme', 'Sıcak Havlu', 'Klasik Kesim'],
      note: 'Sakalını uzatan ya da düzene sokmak isteyenler için ideal. Sakin çalışır, hattı usturayla bitirir.',
    },
    {
      id: 'emre', name: 'Emre Yılmaz', role: 'Günlük Stil & Bakım', years: 5, days: 'Pzt–Cmt',
      focus: ['Dalgalı Saç', 'Doğal Üst', 'Cilt Bakımı'],
      note: 'Sabah iki dakikada hazır olmak isteyenler için ideal. Evde nasıl şekil vereceğini de gösterir.',
    },
  ] as Master[],

  // Görseller: public/images/stiller/<id>.webp (scripts/render_styles.py üretir, gerçek fotoğrafla değiştirilebilir)
  styles: [
    {
      id: 'low-fade', title: 'Low Fade', summary: 'Yumuşak geçiş', service: 'imza-sac',
      description: 'Geçiş kulağın hemen üstünden başlar, enseye doğru yavaşça açılır. Üst doğal boyunda kalır.',
      face: 'Oval, yuvarlak, kare', hair: 'Düz, kıvırcık', renew: '2–3 haftada bir',
    },
    {
      id: 'skin-fade', title: 'Mid & Skin Fade', summary: 'Sıfır geçiş', service: 'imza-sac',
      description: 'Yanlar orta yükseklikten aşağı ciltle sıfırlanır. Üst dokulu ve hacimli bırakılır, kontrast güçlüdür.',
      face: 'Oval, yuvarlak, kare', hair: 'Düz, dalgalı, gür', renew: '2 haftada bir',
    },
    {
      id: 'textured-crop', title: 'Textured Crop', summary: 'Dokulu modern kısa', service: 'imza-sac',
      description: 'Üst kısa ve katmanlıdır, öne küt bir kahkül iner. Elle dağıtmak yeter, fön istemez.',
      face: 'Oval, uzun, kare', hair: 'Dalgalı, kıvırcık, ince telli', renew: '3 haftada bir',
    },
    {
      id: 'buzz-cut', title: 'Buzz Cut & Taper', summary: 'Kısa, ense gölgeli', service: 'imza-sac',
      description: 'Üst 3–6 mm makineyle alınır, favori ve ense hafifçe gölgelenir. Sabah hiç uğraştırmaz.',
      face: 'Oval, kare', hair: 'Her saç tipi', renew: '2 haftada bir',
    },
    {
      id: 'side-part', title: 'Classic Side Part', summary: 'Klasik makas kesim', service: 'imza-sac',
      description: 'Doğal ayrımdan yana taranır, ağırlıkla makasla kesilir. Yanlar doğal boyunda kalır, uzarken de düzgün durur.',
      face: 'Oval, uzun, kare', hair: 'Düz, hafif dalgalı', renew: '4–5 haftada bir',
    },
    {
      id: 'sakal', title: 'Beard Trim & Sculpt', summary: 'Sakal şekillendirme & bakım', service: 'sakal',
      description: 'Yanak ve boyun hattı usturayla netleşir, boy yüzüne göre dengelenir. Sıcak havlu cildi rahatlatır.',
      face: 'Her yüz şekli', hair: 'Her sakal tipi', renew: '1–2 haftada bir',
    },
  ] as Style[],

  /**
   * Stil Bulucu kuralları: günlük tarz + saç yapısı kesimi seçer (`cuts`),
   * yüz şekli gerekiyorsa onu değiştirir (`faces[..].swap`).
   * Öneri metni = saç açıklaması + yüz açıklaması.
   */
  finder: {
    questions: [
      { id: 'face', title: 'Yüz şeklin', options: [['oval', 'Oval'], ['kare', 'Kare'], ['yuvarlak', 'Yuvarlak'], ['uzun', 'Uzun']] },
      { id: 'hair', title: 'Saç yapın', options: [['duz', 'Düz'], ['dalgali', 'Dalgalı'], ['kivircik', 'Kıvırcık'], ['ince', 'İnce Telli']] },
      { id: 'daily', title: 'Günlük tarzın', options: [['kisa', 'Uğraşsız & Kısa'], ['klasik', 'Temiz & Klasik'], ['hacimli', 'Hacimli & Şekilli']] },
    ] as { id: 'face' | 'hair' | 'daily'; title: string; options: [string, string][] }[],
    cuts: {
      kisa: { duz: 'buzz-cut', dalgali: 'textured-crop', kivircik: 'low-fade', ince: 'textured-crop' },
      klasik: { duz: 'side-part', dalgali: 'side-part', kivircik: 'low-fade', ince: 'side-part' },
      hacimli: { duz: 'skin-fade', dalgali: 'skin-fade', kivircik: 'textured-crop', ince: 'textured-crop' },
    } as Record<string, Record<string, StyleId>>,
    hair: {
      duz: 'Düz saçın yönü kolay kontrol edilir, kesim gün boyu formunu korur.',
      dalgali: 'Saçının dalgası üstte kendiliğinden hareket ve hacim verir.',
      kivircik: 'Yanlar toplandığında kıvrımların üstte düzenli durur.',
      ince: 'Kısa ve dengeli bir boy, ince telli saçı daha dolgun gösterir.',
    } as Record<string, string>,
    faces: {
      oval: { why: 'Oval yüz dengelidir, bu kesimi olduğu gibi taşır.', beard: 'Kirli sakal ya da kısa, eşit boy sakal.' },
      kare: { why: 'Temiz yanlar belirgin çene hattını öne çıkarır.', beard: 'Köşeleri yumuşatan kısa ve yuvarlak hatlı sakal.' },
      yuvarlak: { why: 'Üstte kalan boy yuvarlak yüzü daha ince gösterir.', beard: 'Yanlarda kısa, çene ucunda biraz daha uzun sakal.', swap: { 'buzz-cut': 'low-fade' } },
      uzun: { why: 'Üstte fazla yükseklik olmadığı için yüzünü daha uzun göstermez.', beard: 'Yanları dolgun, çene ucu kısa sakal.', swap: { 'skin-fade': 'side-part' } },
    } as Record<string, { why: string; beard: string; swap?: Partial<Record<StyleId, StyleId>> }>,
  },

  // Gerçek dükkâna teslimde bir kez: fotoğrafları bu yollara koy, çizimlerin yerini kendiliğinden alırlar.
  venue: [
    { title: 'İç Mekân · Genel Bakış', note: 'Üç istasyon, bekleme alanı ve resepsiyon aynı açık planda.', area: 'ic', image: '/images/mekan/ic-mekan-genel.jpg', art: 'studio' },
    { title: 'Bina & Dış Cephe', note: 'Cadde üzerinde, zemin katta. Işıklı tabelayı uzaktan görürsün.', area: 'dis', image: '/images/mekan/dis-cephe.jpg', art: 'facade' },
    { title: 'Kesim İstasyonları', note: 'Her koltuğun kendi aynası, ışığı ve temiz takım seti var.', area: 'ic', image: '/images/mekan/kesim-istasyonlari.jpg', art: 'stations' },
    { title: 'Bekleme & Kahve Alanı', note: 'Erken gelirsen kahven hazır, otur ve dinlen.', area: 'ic', image: '/images/mekan/bekleme-alani.jpg', art: 'lounge' },
  ] as VenueItem[],
  venueFeatures: [
    { icon: 'door', text: 'Zemin Kat / Kolay Giriş' },
    { icon: 'chair', text: '3 Özel İstasyon' },
    { icon: 'coffee', text: 'Bekleme & İkram' },
    { icon: 'wifi', text: 'Ücretsiz Wi-Fi' },
    { icon: 'parking', text: 'Yakın Otopark' },
  ] as { icon: FeatureIcon; text: string }[],

  // DEMO: gerçek müşteri yorumlarıyla değiştir.
  reviews: [
    { name: 'Burak T.', service: 'İmza Saç Kesimi', text: 'İlk seferde ne istediğimi anladı. Üç haftadır formu bozulmadı.' },
    { name: 'Onur Ş.', service: 'Atlas Signature Paket', text: 'Sıcak havlu kısmı için bile gidilir. Saatinde aldılar, beklemedim.' },
    { name: 'Çağrı D.', service: 'Sakal Kesim', text: 'Sakalımın bir tarafı hep seyrek dururdu, hat çizilince kayboldu.' },
    { name: 'Yiğit A.', service: 'Low Fade', text: 'Kerem Usta geçişi aynada tek tek gösterdi. Temiz iş.' },
    { name: 'Uğur K.', service: 'VIP Damat Bakımı', text: 'Düğün sabahı iki saat hiç stres yapmadım. Fotoğraflar ortada.' },
    { name: 'Serkan Ö.', service: 'Cilt Bakımı', text: 'Maskeden sonra cildim gerçekten rahatladı. Ayda bir geliyorum.' },
    { name: 'İlker G.', service: 'Klasik Kesim', text: 'Babamla beraber gidiyoruz, ikimiz de aynı ustadan memnunuz.' },
    { name: 'Tolga B.', service: 'Textured Crop', text: 'Evde şekil vermesi iki dakika sürüyor. Kesim doğru olunca kolaymış.' },
  ],
}
