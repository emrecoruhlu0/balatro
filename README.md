# Balatro — Roguelike Poker (Phase 3)

Phaser 3 + Vite + TypeScript ile Balatro tarzı roguelike poker oyunu.

## Kurulum

```bash
npm install
```

## Geliştirme

```bash
npm run dev
```

Tarayıcıda `http://localhost:5173` adresinde açılır.

## Derleme

```bash
npm run build
```

Çıktı `dist/` klasöründe oluşur. Önizleme:

```bash
npm run preview
```

## PWA (Adım 21)

- `public/manifest.json` — uygulama adı **Balatro TR**, SVG ikonlar
- `vite-plugin-pwa` — service worker; ilk yüklemeden sonra önbelleğe alınmış statik dosyalar offline çalışır
- `index.html` — manifest, theme-color ve apple-touch-icon bağlantıları

## Docker ile çalıştırma (Adım 22)

Çok aşamalı build: Node ile `dist/` üretimi → nginx alpine ile statik sunum.

```bash
docker build -t balatro .
docker run -p 5173:80 balatro
```

Tarayıcı: `http://localhost:5173`

## VDS deploy (hazırlık)

Gerçek deploy yapılmadı; dosyalar hazır. Emre'nin image transfer deseni:

```bash
# Lokal build + image oluştur
docker build -t balatro .

# SSH pipe ile VDS'e aktar (sunucuda git/build yok)
docker save balatro | ssh -i <anahtar> -p <port> -o StrictHostKeyChecking=accept-new <user>@<host> "docker load"

# VDS'te container (örnek)
docker run -d --name balatro -p 127.0.0.1:5xxx:80 --restart unless-stopped balatro
```

Ardından nginx reverse proxy ile subdomain (`*.avesitesi.xyz`) tanımlanır. Gizli bilgiler yalnızca sunucu `.env` dosyasında tutulur; repoya commit edilmez.

## Testler

```bash
npm test
```

Çekirdek poker mantığı (`handEvaluator`, `scoring`, `handLevels`) için Vitest birim testleri. Manuel tarayıcı kontrol listesi: `TESTING.md`.

## Docker

```bash
docker build -t balatro .
docker run -p 8080:80 balatro
```

Tarayıcıda http://localhost:8080 — nginx SPA fallback ile `dist/` sunar.

### VDS image transfer (kısa)

Lokal build sonrası image'ı SSH pipe ile sunucuya aktar:

```bash
docker build -t balatro:latest .
docker save balatro:latest | ssh -i <anahtar> -p <port> -o StrictHostKeyChecking=accept-new <user>@<host> "docker load"
```

Sunucuda container başlat (örnek):

```bash
docker run -d --name balatro --restart unless-stopped -p 127.0.0.1:5080:80 balatro:latest
```

Ardından nginx reverse proxy + subdomain (ör. `balatro.avesitesi.xyz`).

## PWA

`npm run build` sonrası service worker ve manifest otomatik üretilir. `npm run preview` ile offline önbelleği doğrulanabilir.

## Phase 0 Özellikleri

- 52 kartlık deste, karıştırma ve çekme
- Poker el değerlendirme (Yüksek Kart → Straight Flush)
- Chips × mult puanlama
- Türkçe el isimleri ve skor popup'ı

## Phase 1 — Koşu Döngüsü ve Blindler

- **5 blind** (Küçük → Büyük → 3 Boss): her birinde artan hedef skor
- Her blindde sınırlı **el** (oynama) ve **atış** (discard) hakkı
- **Oyna**: seçili kartlarla puan kazan, el hakkını harca
- **At**: puan almadan kart değiştir, atış hakkını harca
- Hedef skora ulaşınca blind geçilir ve **para** ödülü kazanılır
- Eller biter ve hedef tutmazsa koşu biter; 5 blind tamamlanınca zafer ekranı
- Menü → Yeni Koşu → blind döngüsü

## Phase 2 — Jokerler ve Mağaza

- Blind kazanınca **mağazaya** gidilir (doğrudan sonraki blind'e geçilmez)
- **12 joker** kataloğu: sabit chip/çarpan, el tipi bonusu, renk bonusu, koşullu efektler
- En fazla **5 joker slotu**; mağazada 3 rastgele teklif
- Jokerler **$2–$6** arası fiyatla satın alınır (kazanılan parayla)
- Skor: el tabanı + kart chip değerleri → jokerler sırayla uygulanır → chips × mult
- HUD'da joker slotları; skor popup'ında joker katkıları gösterilir
- Mağazada **Devam** ile sonraki blind'e geçilir (satın almadan da atlanabilir)

## Phase 3 — Boss Kuralları, Animasyonlar ve Cila

### Boss blind kuralları

| Boss | Kural |
|------|-------|
| **Cam Boss** | Çift oynanınca çarpan yarıya iner |
| **Çelik Boss** | En fazla 3 kart seçilebilir (Oyna butonu >3 seçimde kapalı) |
| **Altın Boss** | Maça (♠) ve Sine (♣) kartları chip katkısı vermez |

- Boss mantığı `src/core/scoring.ts` ve `src/core/blinds.ts` içinde (Phaser'dan bağımsız)
- Boss kuralı blind başlangıç overlay'inde ve HUD alt başlığında gösterilir

### Animasyonlar ve juice

- Kart seçimi: bounce/scale tween
- El oynama: seçili kartlar yukarı uçup solar, yeni kartlar alttan kayarak gelir
- Skor popup: chip ve çarpan count-up animasyonu, ardından toplam
- Skor HUD: yeşil flaş ve pulse
- Blind başlangıcı: kısa intro overlay (boss kuralı dahil)

### GameOverScene

- **Zafer** (5 blind): kazanılan para, joker sayısı, geçilen blind özeti
- **Yenilgi**: neden (hedef tutmadı), ulaşılan blind, skor
- **Ana Menü** ve **Yeni Koşu** butonları

### Görsel cila

- Koyu mor/yeşil Balatro paleti (`src/ui/theme.ts`)
- Yuvarlatılmış köşeli kartlar, kırmızı/siyah suit renkleri
- HUD tipografi hiyerarşisi (blind adı altın, istatistikler okunaklı)
- Dolu joker slotlarında renkli kenarlık
- Menü sahnesi: altın başlık, arka plan parıltıları

### Ses (basit)

- Web Audio beep: kart seçimi, el oynama, blind kazanma / yenilgi (`src/ui/sounds.ts`)

### Joker örnekleri

| Joker | Etki |
|-------|------|
| Joker | +4 çarpan |
| Madenci | +30 chip |
| Çift Ustası | Çift oynanınca +8 çarpan |
| Kupa Sevgisi | Her Kupa kartı +3 chip |
| İlk El | Blind'ın ilk elinde +10 çarpan |
| Şanslı Yedi | Seçili kartlarda 7 varsa +20 chip |

Tam liste: `src/data/jokers.json`
