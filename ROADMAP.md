# Balatro — Geliştirme Yol Haritası

Phaser 3 + Vite + TypeScript. Phase 0–3 tamamlandı (temel oyun, blind döngüsü, jokerler, boss kuralları, animasyonlar).

Bu belge tüm önerilen özellikleri fazlara ve numaralı adımlara ayırır. Göreli efor: **Düşük** / **Orta** / **Yüksek**.

---

## Faz 4 — Temel İlerleme (El + Ante)

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 1** | El seviyeleri | `handLevels.ts`, Planet mantığı, skor entegrasyonu, mağazada el yükseltme | Orta | ✅ Tamamlandı |
| **Adım 2** | Ante döngüsü | 3–5 ante × küçük/büyük/boss blind yapısı; mevcut 5 sabit blind yerine ante tabanlı ilerleme | Yüksek | ✅ Tamamlandı |

---

## Faz 5 — Mağaza ve Ekonomi

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 3** | Mağaza derinliği | Joker satışı (yarı fiyat), reroll ($2), faiz (max $5) | Orta | ✅ Tamamlandı |
| **Adım 4** | Mağaza: reroll | Teklifleri yenileme ($ maliyet, artan fiyat) | Düşük | ✅ Adım 3 ile |
| **Adım 5** | Mağaza: faiz | Kalan paraya faiz ($1 / $5 eşiği gibi) | Düşük | ✅ Adım 3 ile |
| **Adım 6** | El önizlemesi | Seçili kartlarda canlı el tipi + tahmini skor | Orta | ✅ Tamamlandı |
| **Adım 7** | Joker tooltip | HUD'da joker üzerine gelince açıklama / etki özeti | Düşük | ✅ Tamamlandı |

---

## Faz 6 — İçerik Genişletmesi

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 8** | Yeni jokerler (+8–15) | xMult, kopyalayan, discard/hand bonus jokerleri; `jokers.json` + `jokers.ts` efekt tipleri | Yüksek | ✅ Tamamlandı |
| **Adım 9** | Tarot / consumable set | 4–6 kullanılabilir kart (el yükseltme, joker dönüşümü, anlık buff) | Yüksek | ✅ Tamamlandı |
| **Adım 10** | Deste yükseltmeleri | Oyun destesine kalıcı kart ekleme / güçlendirme (koşu içi) | Orta | ✅ Tamamlandı |
| **Adım 11** | Boss çeşitliliği | Yeni boss efektleri; mevcut 3 boss'a ek kurallar | Orta | ✅ Tamamlandı |
| **Adım 12** | Blind skip + tag ödülleri | Ante yapısı sonrası: blind atlama, tag seçimi (para, el seviyesi, joker vb.) | Yüksek | ✅ Tamamlandı |

---

## Faz 7 — Modlar ve Meta (koşu içi)

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 13** | Zorluk modları + seed | Kolay/Normal/Zor hedef skor; seed ile deterministik mağaza/tag/boss | Orta | ✅ Tamamlandı |
| **Adım 14** | Seed sistemi | *(Adım 13 ile birleştirildi)* | Orta | ✅ Adım 13 ile |
| **Adım 15** | Başarımlar | Koşu içi ve istatistik rozetleri; **kalıcı unlock yok** | Orta | ✅ Tamamlandı |

---

## Faz 8 — Cila ve QoL

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 16** | Gerçek SFX | Web Audio beep yerine ses dosyaları; ses seviyesi ayarı | Orta | 🔄 Kısmen (gelişmiş Web Audio tonları, shake/particle) |
| **Adım 17** | Sprite'lar ve particle | Kart/joker görselleri, ekran shake, parçacık efektleri | Yüksek | 🔄 Kısmen (büyük el shake + particle) |
| **Adım 18** | Ayarlar menüsü | Ses, animasyon, dil (Türkçe sabit başlangıç) | Düşük | ✅ Tamamlandı |
| **Adım 19** | Tutorial | İlk koşu için adım adım rehber overlay | Orta | ✅ Tamamlandı |
| **Adım 20** | Koşu kaydı | localStorage ile devam et / istatistik; **Adım 1–2 sonrası** | Orta | ✅ Tamamlandı |

---

## Faz 9 — Teknik ve Dağıtım

| Adım | Özellik | Açıklama | Efor | Durum |
|------|---------|----------|------|-------|
| **Adım 21** | PWA | `manifest.json`, service worker, offline oynanabilirlik | Orta | ✅ Tamamlandı |
| **Adım 22** | VDS deploy | Dockerfile, nginx subdomain, image_transfer deploy | Orta | ✅ Tamamlandı (dosyalar hazır, deploy yapılmadı) |

---

## Özellik → Adım Eşlemesi

| Önerilen özellik | İlgili adımlar |
|------------------|----------------|
| 1. Ante döngüsü | Adım 2 |
| 2. El seviyeleri | Adım 1 ✅ |
| 3. Mağaza: joker satışı, reroll, faiz | Adım 3, 4, 5 |
| 4. El önizlemesi + joker tooltip | Adım 6, 7 |
| 5. +8–15 yeni joker | Adım 8 |
| 6. Tarot/consumable küçük set | Adım 9 |
| 7. Deste yükseltmeleri | Adım 10 |
| 8. Boss çeşitliliği + blind skip/tag | Adım 11, 12 |
| 9. Zorluk modları + seed | Adım 13, 14 |
| 10. Başarımlar (meta unlock olmadan) | Adım 15 |
| 11. Polish: SFX, sprite, particle/shake | Adım 16, 17 |
| 12. QoL: ayarlar, tutorial, koşu kaydı | Adım 18, 19, 20 |
| 13. Teknik: PWA, VDS deploy | Adım 21, 22 |

---

## FLAG CONFLICTS / RİSKLER

### Koşu kaydı (Adım 20) — ante + el seviyeleri sonrası
**Çelişki:** Save formatı ante yapısı ve el seviyeleri oturmadan sık değişir; erken kayıt kırılgan migration gerektirir.  
**Karar:** Adım 1–2 tamamlanana kadar localStorage kaydı **ertelenir**.

### Deploy (Adım 22) — en son adım
**Çelişki:** Sık değişiklik döneminde her deploy gereksiz VDS/nginx işi.  
**Karar:** Oynanabilir MVP + temel fazlar bitince deploy; geliştirme sırasında yalnızca `npm run dev`.

### Blind skip + tag (Adım 12) — sabit 5 blind ile çelişki
**Çelişki:** Skip/tag, blind seçim UI ve ante yapısı gerektirir; mevcut lineer 5 blind ile uyumsuz.  
**Karar:** Adım 2 (ante döngüsü) tamamlanmadan skip/tag **implement edilmez**; ante ile çözülür.

### xMult jokerler (Adım 8) — scoring pipeline sırası
**Risk:** Additive (+mult) ile multiplicative (×mult) jokerlerin uygulama sırası belirsizse denge bozulur.  
**Karar:** Adım 8 öncesi `jokers.ts` içinde açık fazlar: `base → additive chips/mult → xMult → boss`. Dokümante et.

### Meta progression — şimdilik YOK
**Çelişki yok:** Başarımlar (Adım 15) yalnızca koşu içi rozet ve istatistik; kalıcı unlock yok. El seviyeleri ve jokerler koşu içi kalır.

### Boss + el seviyesi + zayıflatma — denge
**Risk:** Cam Boss çift zayıflatması + yüksek seviye Kent build'i dengesiz olabilir.  
**Karar:** Çelişki değil; Adım 11 ve playtest ile hedef skorlar ayarlanır.

### Mağaza el yükseltme vs Planet kartları (Adım 9)
**Not:** Adım 1 mağazada sabit "El Yükseltme" slotu ekler. Adım 9 consumable Planet kartları gelince aynı `levelUpHand()` API'si paylaşılır; çift yol bilinçli.

---

## Sıradaki İş

Faz 9 (PWA + deploy) tamamlandı. Kalan kısmi işler: Adım 16–17 (gerçek SFX dosyaları, sprite görselleri). Otomatik testler: `npm test` — `TESTING.md` manuel checklist.

---

## Adım 21–22 — Tamamlanan İşler (Özet)

### Adım 21 — PWA
- `public/manifest.json` — **Balatro TR**, mor/altın tema (`#1a1428` / `#0d1b2a`)
- `vite-plugin-pwa` — Workbox service worker (`sw.js`, `registerSW.js`), `autoUpdate`
- `public/icon-192.svg`, `public/icon-512.svg`
- `index.html` — manifest, theme-color, apple-touch-icon
- Offline asset önbelleği (9 precache entry); `npm run build` ile SW üretimi

### Adım 22 — VDS deploy
- `Dockerfile` — node build → `nginx:alpine` serve `dist/`
- `nginx.conf` — SPA `try_files` fallback
- `.dockerignore`
- `README.md` — docker build/run + `docker save | ssh docker load` özeti

### Test altyapısı
- Vitest + `npm test` — `handEvaluator`, `scoring`, `handLevels` unit testleri
- `TESTING.md` — manuel tarayıcı checklist

---

## Adım 18–20 — Tamamlanan İşler (Özet)

### Adım 18 — Ayarlar
- `src/core/settings.ts` — `soundEnabled`, `animationSpeed` (0.5x / 1x / 2x / kapalı); localStorage `balatro_settings_v1`
- `src/scenes/SettingsScene.ts` — ses aç/kapa, animasyon hızı seçici, Türkçe UI
- `src/scenes/MenuScene.ts` — "Ayarlar" butonu
- `src/ui/sounds.ts` — `isSoundEnabled()` kontrolü
- `src/ui/animUtils.ts` + `CardSprite` / `GameScene` — tween süreleri ve ekran shake ayarlara bağlı

### Adım 19 — Tutorial
- `src/core/tutorial.ts` — `tutorialSeen` localStorage bayrağı; 3 adımlı Türkçe metinler
- `src/scenes/GameScene.ts` — ilk "Yeni Koşu"da overlay (Atla / Devam / Başla); tamamlanınca `markTutorialSeen()`

### Adım 20 — Koşu Kaydı
- `src/core/runSave.ts` — `RUN_SAVE_VERSION: 1`; ante, el seviyeleri, deste, joker, consumable, seed, zorluk, RNG durumu, mağaza teklifleri
- Kayıt: her el sonrası, blind kazanınca, mağazada (satın alma / reroll)
- `src/scenes/MenuScene.ts` — "Devam Et" (kayıt varsa); yeni koşu kaydı siler
- Devam: `GameScene` veya `ShopScene` uygun sahne ile
- Koşu bitince (zafer / yenilgi) `clearRunSave()`
- `rng.ts`, `anteManager.ts`, `deck.ts`, `jokers.ts` — snapshot / restore desteği

---

## Adım 15 — Tamamlanan İşler (Özet)

- `src/core/achievements.ts` — localStorage istatistikler; koşu sonu ve koşu içi kontrol
- `src/data/achievements.json` — 12 Türkçe başarım (İlk Zafer, Cam Kırıcı, Cimri, Floş Patlaması, vb.)
- `src/core/gameState.ts` — `moneySpent`, `bossesBeaten`, `bestHandScore/Mult`; `recordSpending()`, `recordHandPlayed()`
- `src/scenes/AchievementsScene.ts` — kilitli/açık liste, lifetime istatistikler
- `src/scenes/MenuScene.ts` — "Başarımlar" butonu
- `src/scenes/GameScene.ts` — koşu başında `recordRunStart()`; mid-run toast (`AchievementToast`)
- `src/scenes/GameOverScene.ts` — koşu sonu başarım işleme ve yeni rozet gösterimi
- `src/scenes/ShopScene.ts` — mağaza harcaması takibi
- `src/ui/sounds.ts` — gelişmiş Web Audio tonları; `bigHand`, `achievement` sesleri
- `src/scenes/GameScene.ts` — çarpan ≥4 veya skor >500: ekran shake + parçacık patlaması

---

## Adım 13 — Tamamlanan İşler (Özet)

- `src/core/difficulty.ts` — Kolay (×0.75 hedef, +$3 başlangıç), Normal, Zor (×1.5 hedef, mağaza +$1)
- `src/core/rng.ts` — mulberry32 `RunRng`; seed hash, shuffle, pick
- `src/core/gameState.ts` — `difficulty`, `seed`, `rng`; `RunOptions` menüden geçiş
- `src/core/blinds.ts` + `anteManager.ts` — hedef skor çarpanı; boss sırası seed ile shuffle
- `src/core/shop.ts` + `tags.ts` — seed'li teklif/tag seçimi; Zor modda fiyat +$1
- `src/scenes/MenuScene.ts` — zorluk seçici, seed girişi, Rastgele butonu
- `src/scenes/GameScene.ts` + `GameOverScene.ts` — HUD ve game over'da seed gösterimi

---

## Adım 12 — Tamamlanan İşler (Özet)

- `src/core/tags.ts` — 4 tag tipi: Ek Para ($5), Ücretsiz Joker, Ücretsiz Tarot, El Seviyesi +1
- `src/core/gameState.ts` — `canSkipCurrentBlind()`, `skipCurrentBlind()`, `currentSkipTag`, `getPlayBlockReason()`
- `src/scenes/GameScene.ts` — küçük blind intro: "Oyna" vs "Atla (Tag: X)"; tag ödül mesajı; skip sonrası sonraki blind intro
- Yalnızca küçük blind atlanabilir (büyük/boss değil)

---

## Adım 11 — Tamamlanan İşler (Özet)

- `src/data/blinds.json` — 3 yeni boss: Floş Boss, As Boss, Hız Boss
- `src/data/antes.json` — `bossOrder` 6 boss rotasyonu: Cam → Floş → Çelik → As → Altın → Hız
- `src/core/blinds.ts` — yeni efekt tipleri; `getBossPlayBlockReason()`, `isSkippableBlind()`
- `src/core/scoring.ts` — Floş Boss: flush/straight_flush çarpan ×0.5
- `src/core/gameState.ts` — As Boss: As içeren el oynanamaz (`canPlay` engeli)
- Hız Boss: şablonda 3 el, 0 atış (mevcut blind limit sistemi)

---

## Adım 10 — Tamamlanan İşler (Özet)

- `src/core/deckUpgrades.ts` — 5 deste yükseltmesi: Şanslı As, Altın Kart, Güçlendirme (+30 chip), Geniş Cep (+1 el), Joker Cebi (+1 slot)
- `src/core/deck.ts` — `Card.enhancement`, `addCardToRunDeck()`, `setCardEnhancement()`, `getRunDeck()`
- `src/core/scoring.ts` — kart enhancement bonus chip skora dahil
- `src/core/gameState.ts` — `handSize`, `maxJokerSlots`, `runUpgradeFlags`, `applyDeckUpgrade()`
- `src/core/shop.ts` — mağazada 1 "Deste Yükseltmesi" slotu; satın alma
- `src/scenes/ShopScene.ts` — yükseltme teklifi UI; güçlendirme için kart seçici
- `src/ui/CardSprite.ts` — enhancement badge (+chip)
- `src/scenes/GameScene.ts` — dinamik el boyutu ve joker slotu

---

## Adım 9 — Tamamlanan İşler (Özet)

- `src/core/consumables.ts` — `ConsumableDefinition`, `ConsumableInventory` (max 2 slot), `applyConsumableEffect()`, `useConsumable()` entegrasyonu
- `src/data/consumables.json` — 6 Türkçe tarot/planet kartı: Ölüm (sil), Yıldız (renk), Güneş (+el), Ay (+atış), Mars (el seviyesi), Kule (2 kart +1 değer)
- `src/core/deck.ts` — koşu boyunca kalıcı deste havuzu; `removeCardPermanently()`, `updateCard()`
- `src/core/shop.ts` — mağazada 1 consumable slotu; satın alma ve envantere ekleme
- `src/core/gameState.ts` — `consumableInventory`, `addConsumable()`, `useConsumable()`, `canUseConsumable()`
- `src/ui/ConsumableSlot.ts` — HUD ve mağaza consumable slot UI
- `src/scenes/GameScene.ts` — 2 consumable slotu; tıkla-kullan akışı (kart hedefi, renk seçici, el tipi seçici, anlık buff)
- `src/scenes/ShopScene.ts` — consumable teklifi satın alma; envanter gösterimi

---

## Adım 8 — Tamamlanan İşler (Özet)

- `src/core/scoring.ts` — 5 fazlı pipeline: base → kart chip → joker additive → joker xMult → boss; `total = chips × mult × xMult`
- `src/core/jokers.ts` — yeni efekt tipleri: `xmult_*`, `neighbor_copy`, `blind_bonus_*`, `black_chips`, `last_hand_*`; `getBlindBonuses()`
- `src/data/jokers.json` — 13 yeni joker (toplam 25); fiyatlar $3–$8
- `src/ui/HandPreview.ts` + `ScorePopup.ts` — xÇarpan breakdown gösterimi
- `src/core/gameState.ts` — blind başında ekstra el/atış bonusları

---

## Adım 6–7 — Tamamlanan İşler (Özet)

- `src/ui/HandPreview.ts` — seçili kartlarda canlı el tipi (Türkçe), chip × çarpan, joker/boss notları
- `src/ui/JokerTooltip.ts` — HUD joker hover: isim + tam açıklama
- `src/ui/JokerSlot.ts` — hover callback desteği
- `src/scenes/GameScene.ts` — `evaluateHand` + `calculateScore` ile önizleme; kart toggle'da anlık güncelleme

---

## Adım 3 — Tamamlanan İşler (Özet)

- `src/core/shop.ts` — `calculateSellPrice`, `sellJokerAt`, `rerollOffers`, `calculateInterest`, `REROLL_COST`
- `src/core/gameState.ts` — `sellJoker()`, `applyInterest()` (mağaza çıkışında)
- `src/core/jokers.ts` — `JokerManager.removeAt()` satış için
- `src/scenes/ShopScene.ts` — joker slot satışı ("Sat ($X)"), "Yenile ($2)" butonu, faiz popup'ı
- Satış fiyatı: `floor(fiyat / 2)`, min $1; faiz: `min(floor(para / 5), $5)`

---

## Adım 2 — Tamamlanan İşler (Özet)

- `src/core/anteManager.ts` — ante 1..N, küçük/büyük/boss blind takibi, ilerleme
- `src/data/antes.json` — `totalAntes: 3`, ölçekleme ve boss rotasyonu
- `src/data/blinds.json` — şablon yapısı; `generateRunBlinds()` ile 9 blind üretimi
- `src/core/gameState.ts` — `AnteManager` entegrasyonu; zafer = tüm anteler
- UI: HUD "Ante 2/3", blind intro ante bağlamı, GameOver ante istatistikleri
- Koşu yapısı: **3 ante × 3 blind = 9 blind** (küçük → büyük → boss; boss rotasyonu: Cam → Floş → Çelik)

---

## Adım 1 — Tamamlanan İşler (Özet)

- `src/core/handLevels.ts` — seviye takibi, `levelUpHand()`, leveled chip/mult formülü
- `src/data/hands.json` — `levelChipsBonus` / `levelMultBonus` alanları
- `src/core/scoring.ts` — el seviyesine göre taban chip/mult
- `src/core/gameState.ts` — `handLevels` koşu boyunca kalıcı (yeni koşuda sıfırlanır)
- Mağaza: **El Yükseltme** teklifi ($4, el tipi seçimi)
- UI: skor popup'ta "Çift Lv.2"; HUD'da en yüksek 3 el seviyesi
