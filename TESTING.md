# Balatro — Test Rehberi

## Otomatik testler

```bash
npm test
```

Vitest ile `src/core/` altındaki framework-bağımsız birim testleri çalışır:

| Dosya | Kapsam |
|-------|--------|
| `handEvaluator.test.ts` | Çift, floş ve el tipi tespiti |
| `scoring.test.ts` | chips × mult × xMult pipeline, joker fazları |
| `handLevels.test.ts` | Seviye yükseltme formülü |

Derleme doğrulaması:

```bash
npm run build
```

## Manuel tarayıcı kontrol listesi

`npm run dev` → http://localhost:5173

### Menü ve meta
- [ ] Yeni Koşu: zorluk, seed, Rastgele seed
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
- [ ] Joker satışı, reroll, faiz
- [ ] Consumable satın al / kullan
- [ ] Deste yükseltmesi

### UI ve içerik
- [ ] El önizlemesi ve joker tooltip
- [ ] xMult breakdown; yeni boss'lar; blind skip + tag
- [ ] Seed determinizmi; zorluk modları
- [ ] Başarım toast ve koşu sonu rozetleri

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
