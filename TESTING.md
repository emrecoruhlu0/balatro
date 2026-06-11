# Balatro — Test Rehberi

## Otomatik testler

```bash
npm test
```

Vitest ile `src/core/` altındaki framework-bağımsız birim testleri çalışır:

| Dosya | Kapsam |
|-------|--------|
| `handEvaluator.test.ts` | Çift, floş ve el tipi tespiti |
| `handEvaluator.stone.test.ts` | Taş kart el değerlendirmesi |
| `scoring.test.ts` | chips × mult × xMult pipeline, joker fazları |
| `handLevels.test.ts` | Seviye yükseltme formülü |
| `shop.test.ts` | Mağaza joker teklifleri (lanet slotu dahil) |
| `difficultyAxes.test.ts` | Zorluk eksenleri ve board key |
| `bossDrama.test.ts` | Boss–joker dramaturji ipuçları |

API (sunucu):

```bash
cd server && node --test src/nameBlacklist.test.js
```

Derleme doğrulaması:

```bash
npm run build
```

## Manuel tarayıcı kontrol listesi

`npm run dev` → http://localhost:5173

### Menü ve meta
- [ ] Yeni Koşu: zorluk, seed, Rastgele seed
- [ ] Oyun modu: Standart / Boss Avcılığı
- [ ] Özel eksenler: Skor / Ekonomi / Boss (0–2)
- [ ] Skor Tablosu: API çalışırken top 50 listesi
- [ ] Devam Et: kayıt varken doğru sahneye dönüş
- [ ] Ayarlar: ses, animasyon hızı
- [ ] Başarımlar: kilitli/açık liste
- [ ] İlk koşuda tutorial overlay

### Oyun çekirdeği
- [ ] Kart seçimi, el oynama, atış
- [ ] Skor hedefi, blind kazanma / kaybetme
- [ ] Joker slotları ve etkileri
- [ ] Boss kuralları (Cam, Çelik, Altın)

### El seviyeleri ve ante
- [ ] HUD el seviyeleri; mağazadan yükseltme ($4)
- [ ] Ante 1/3 → 3/3; 9 blind döngüsü
- [ ] Zafer ekranı

### Mağaza
- [ ] Joker satışı, reroll, faiz (Zor/ekonomi 2 → faiz tavanı $2)
- [ ] Lanet joker slotu (LANET etiketi, ucuz fiyat)
- [ ] Consumable satın al / kullan
- [ ] Deste yükseltmesi

### UI ve içerik
- [ ] El önizlemesi ve joker tooltip
- [ ] xMult breakdown; yeni boss'lar; blind skip + tag
- [ ] Ante sözleşmesi: Güvenli / Riskli (küçük & büyük blind)
- [ ] Boss dramaturjisi: intro'da tehdit/fırsat satırları
- [ ] Taş kart: TAŞ görünümü, +50 chip, ele katılmaz
- [ ] Boss avcılığı: boss sonrası kalıcı debuff
- [ ] Seed determinizmi; zorluk modları
- [ ] Başarım toast ve koşu sonu rozetleri
- [ ] Zaferde 3 harfli skor gönderimi; blacklist reddi

### Kayıt ve polish
- [ ] F5 sonrası Devam Et ile state geri geliyor
- [ ] Zafer / yenilgi sonrası kayıt siliniyor
- [ ] Ses, shake, particle efektleri

### PWA (Adım 21)
- [ ] `npm run build` + `npm run preview` sonrası uygulama yükleniyor
- [ ] DevTools → Application → Manifest: "Balatro TR", mor/altın tema
- [ ] Service worker kayıtlı; offline'da sayfa açılıyor

### Docker (Adım 22)
- [ ] `docker build -t balatro .` başarılı
- [ ] `docker run -p 8080:80 balatro` → http://localhost:8080 oynanabilir
- [ ] `docker compose up --build` → oyun + SQLite API (`/api/leaderboard`)

### Skor API (geliştirme)
- [ ] `cd server && npm run dev` (port 3001)
- [ ] `npm run dev` ile Vite proxy `/api` → API
- [ ] POST `/api/scores` rate limit ve blacklist doğrulaması
