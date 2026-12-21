# Alınan saatin kapanması

**Amaç:** Bir müşterinin aldığı saati başka müşteri alamasın. WhatsApp mesajı gelen randevu onaylanmış sayılır, ayrıca yazışma gerekmez.

**Yaklaşımlar:** (1) Müşteri "WhatsApp'ta Onayla"ya basınca kapat: **seçildi**, berberden iş istemez; mesajı göndermeyen kişi de saati kapatabilir. (2) Berber panelden onaylayınca kapat: boş kapanma olmaz, ama onaya kadar çakışma sürer.

**Kurallar**
- Kapanma usta bazlıdır. "Fark etmez" o saatte boş olan ilk ustaya atanır; boş usta yoksa saat kapanır.
- Randevu, süresi boyunca bütün saatleri kapatır.
- Son sözü sunucu söyler: aynı saate ilk basan alır, diğeri uyarı görür.
- Müşteri "Alındı" görür; ad ve hizmet yalnızca PIN ile okunur.
- Panel > Bugün: yaklaşan randevular ve "İptal et" (saat yeniden açılır).

**Kayıt:** `barber_state` tablosunda `id = 'bookings'` satırı, `{ rev, list }`. `rev` koşullu güncelleme eşzamanlı kaydı korur. Silme izni gerekmez. Geçmiş günler her yazmada ayıklanır.

**Kapsam dışı:** SMS/telefon doğrulama, müşterinin siteden iptali, takvim.
