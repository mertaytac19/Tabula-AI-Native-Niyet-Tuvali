# Tabula — AI-Native Niyet Tuvali

> **Boş tuvalden kullanıcının niyetiyle şekillenen, şema-doğrulamalı ("decision, not generate") AI-native kişisel web çalışma alanı.**

- **GitHub Deposu:** https://github.com/mertaytac19/Tabula-AI-Native-Niyet-Tuvali
- **Canlı Demo (GitHub Pages):** https://mertaytac19.github.io/Tabula-AI-Native-Niyet-Tuvali/
- **Demo Videosu (YouTube · Liste Dışı):** `<!-- demo-video/tabula-demo.webm dosyasını YouTube'a Liste Dışı yükleyip linki buraya ekle -->`
- **Ders:** YZM301 — *İçerik Kodsa Test Edilir* (Vize Bonus Ödevi · Kısım 2)

---

## Fikir ve Özgünlük

Claude Home Screen widget’ları, niyetin doğrudan ürüne dönüştüğü yeni bir yazılım deneyimini gösterdi. **Tabula** (*Tabula Rasa* — boş levha), bu yaklaşımı web’e taşıyan bir AI-native tuval uygulamasıdır:

- Kullanıcı giriş yaptığında **tamamen boş bir tuvalle (0 kutu)** karşılaşır.
- Ne görmek istediğini Türkçe veya İngilizce olarak **yazar ya da sesle söyler** (Web Speech API).
- Karar motoru niyeti katı bir **JSON şemasına** dönüştürür ve tuvalde önizleme açarak sorar: **"Saklayayım mı?"**
- Onaylanan kutu 12 sütunluk uzamsal tuvale sabitlenir; sürüklenebilir, çakışmasız şekilde boyutlandırılabilir, kilitlenebilir, konuşarak iyileştirilebilir (`"geri sayıma ilerleme çubuğu ekle"`, `"rengini yeşil yap"`) veya silinebilir.
- Yerleşik **Karar Defteri & Şema Denetçisi** paneli ile üretilen ham JSON şeması, model/maliyet izi ve **Z9 Hata Simülatörü** canlı olarak incelenebilir.

---

## Ekran Görüntüleri

### 1. Boş Tuval (İlk Giriş · Z2)
![Boş Tuval](docs/screenshots/02-empty-canvas.png)

### 2. Niyetten Önizleme ve Onay: "Saklayayım mı?" (Z3 & Z4)
![Önizleme ve Onay](docs/screenshots/03-preview-confirm.png)

### 3. 5 Kutulu Kişiselleştirilmiş Dolu Tuval (Z3–Z7)
*Canlı geri sayım (iyileştirilmiş ilerleme çubuğuyla v2), etkileşimli yapılacaklar, canlı Open-Meteo İstanbul hava durumu, Pomodoro zamanlayıcı ve SVG haftalık çalışma grafiği:*

![Dolu Tuval](docs/screenshots/04-populated-canvas.png)

### 4. Karar Defteri, Determinizm Sözleşmesi ve Z9 Hata Yönetimi
![Şema Denetçisi ve Z9 Hata Yönetimi](docs/screenshots/05-schema-inspector-z9.png)

### 5. Çok Kullanıcılı İzole Giriş Ekranı (Z1)
![Giriş Ekranı](docs/screenshots/01-login.png)

---

## Mimari: "Decision, Not Generate"

LLM’den serbest HTML/JavaScript üretip çalıştırmak hem güvenlik açığı (XSS) hem de test edilemez çıktılar doğurur. Tabula bunun yerine **katalog tabanlı karar mimarisi** uygular:

```mermaid
flowchart LR
    U["Kullanıcı Niyeti<br/>(Metin / Web Speech API)"] --> E["Karar Motoru<br/>(Gemini / OpenRouter / Proxy / Yerel)<br/>temperature = 0"]
    E --> V{"Zod Şema & XSS<br/>Doğrulayıcı"}
    V -- "Geçersiz JSON / XSS / Bilinmeyen Tip" --> ERR["Güvenli Hata Mesajı (Z9)<br/>Sayfa Çökmez"]
    V -- "Geçerli Widget JSON" --> P["Önizleme Kartı<br/>'Saklayayım mı?' (Z4)"]
    P -- "Hayır" --> DIS["Kaydedilmeden Kaldır"]
    P -- "Evet, Sabitle" --> G["12-Sütunlu Uzamsal Grid Motoru<br/>(Sürükle, Boyutlandır, Çakışmasız İtme)"]
    G --> S["Kullanıcıya İzole Kalıcılık<br/>(localStorage + JSON Yedek)"]
```

### Katalog Bileşenleri (9 Güvenli Widget)

| Tip | Açıklama | Öne Çıkan Özellikler |
|---|---|---|
| `countdown` | Geri Sayım | Canlı gün/saat/dk/sn, iyileştirilebilir ilerleme çubuğu (`showProgress`) |
| `todo` | Yapılacaklar | İşaretleme, anlık yeni görev ekleme/silme, tamamlanma çubuğu |
| `weather` | Hava Durumu | Anahtarsız gerçek **Open-Meteo** API + çevrimdışı güvenli önbellek + 3 günlük tahmin |
| `clock` | Dünya Saati | IANA zaman dilimi doğrulamalı canlı dijital & analog saat |
| `note` | Not / Alıntı | Doğrudan düzenlenebilir kağıt / vurgulu / editoryal alıntı kartı |
| `link` | Hızlı Bağlantılar | Yalnızca `http://` ve `https://` izinli (XSS `javascript:` korumalı) yer imleri |
| `chart` | Veri Grafiği | Etkileşimli saf SVG sütun (`bar`), çizgi (`line`) ve alan (`area`) grafikleri |
| `pomodoro` | Odaklanma Sayacı | Çalışan odak/mola zamanlayıcısı, dairesel SVG ilerleme halkası |
| `habit` | Alışkanlık Takibi | Günlük hedef sayacı (su, kitap sayfası, adım) ve seri göstergesi |

---

## Zorunlu Özellikler Kontrol Listesi (Z1–Z9)

| # | Özellik | Uygulama | Durum |
|---|---|---|---|
| **Z1** | Giriş (Login) | Web Crypto SHA-256 parola özetli çok kullanıcılı yerel oturum; her kullanıcı yalnızca kendi izole tuvalini görür | ✅ |
| **Z2** | Boş tuval | Yeni kullanıcı ilk girişte **0 kutu** ile başlar | ✅ |
| **Z3** | Niyetten kutu | Türkçe & İngilizce yazılı niyet + **Web Speech API** sesli giriş | ✅ |
| **Z4** | Onay: "Saklayayım mı?" | Kesikli önizleme kartı; *Evet, Sabitle* kaydeder, *Hayır, Vazgeç* kaldırır | ✅ |
| **Z5** | Pin, taşı, boyutlandır | 12 sütunluk serbest tuvalde sürükle-bırak, köşeden boyutlandırma, çakışmasız komşu itme ve konum kilidi | ✅ |
| **Z6** | Düzenle ve sil | Doğal dille (`"geri sayıma ilerleme çubuğu ekle"`) veya kart içi kıvılcım düğmesiyle v2 iyileştirme + geri almalı silme | ✅ |
| **Z7** | Kalıcılık | Konum, boyut, sürüm ve kutu içi durumlar kullanıcıya özel `localStorage`’da saklanır + JSON dışa/içe aktarım | ✅ |
| **Z8** | Canlı yayın | GitHub Pages (`base: './'` + `.github/workflows/deploy.yml`) ve Vercel (`vercel.json` + `/api/intent`) hazır | ✅ |
| **Z9** | Güvenli hata yönetimi | App + kart bazlı `ErrorBoundary`, `AbortController` zaman aşımı, Zod şema/XSS reddi ve canlı Hata Simülatörü | ✅ |

---

## LLM Seçenekleri, Güvenlik ve Sorgu Başına Maliyet

Bu repoda **hiçbir API anahtarı bulunmaz** (`.env` ve `.env.local` dosyaları `.gitignore` içindedir). Tabula 3 katmanlı güvenli çalışma modu sunar:

1. **Vercel Serverless Proxy (`/api/intent`):** `GEMINI_API_KEY` veya `OPENROUTER_API_KEY` yalnızca Vercel sunucu ortam değişkeninde saklanır; tarayıcıya hiç gönderilmez.
2. **İstemci BYOK (Arayüzden Anahtar Girişi):** Kullanıcı isterse *AI Motoru* menüsünden kendi ücretsiz Gemini Flash veya OpenRouter anahtarını girebilir; anahtar **yalnızca tarayıcının `localStorage` alanında** tutulur.
3. **Sıfır Anahtarlı Deterministik Yerel Motor:** Canlı link açıldığında hiçbir anahtar girilmeden anında çalışır ve aynı Zod şema boru hattından geçer.

| Motor / Model | Sıcaklık | Sorgu Başına Yaklaşık Maliyet (~450 giriş + ~180 çıkış token) |
|---|---|---|
| **Deterministik Yerel Motor** | `temp = 0` | **$0.00** (çevrimdışı, <2 ms) |
| **Google Gemini 2.5 Flash / 2.0 Flash** | `temp = 0` | **Free Tier: $0.00** (Ücretli katman: ~$0.00004 – $0.00018 / sorgu) |
| **OpenRouter (`:free` Llama 3.3 / Qwen 3)** | `temp = 0` | **$0.00** (ücretsiz katman kotası dahilinde) |

---

## İsteğe Bağlı İş Modeli: Sponsorlu Kare Ekonomisi

*The Million Dollar Homepage* (Alex Tew, 2005) ve Shayla Wolfe’un reklam duvarından esinlenen isteğe bağlı iş modeli, uygulamanın üst çubuğundaki **İş Modeli** penceresinde etkileşimli gelir simülatörüyle sunulur:

- **Kişisel Tuval (Ücretsiz):** Her zaman reklamsız ve sınırsız yerel kullanım.
- **Tabula Pro ($4/ay):** Çoklu cihaz bulut senkronizasyonu, özel alan adı ve yönetilen LLM kotası.
- **Vitrin Pazarı (%15 Komisyon):** Tuvalini herkese açık portföy / link-in-bio olarak paylaşan içerik üreticileri, 12×6 tuvaldeki boş karelerden dilediklerini şeffaf *"Sponsorlu Kare"* olarak kiralayabilir (gelirin %85’i üreticiye, %15’i platforma).

---

## Test Sonuçları ("İçerik Kodsa Test Edilir")

18 Aralık dersindeki **deterministik test** prensipleri doğrudan projeye uygulanmıştır:

- **Determinizm:** Tüm LLM ve yerel çağrılar `temperature: 0`, sabit sistem istemi (`tabula-v1.0.0`) ve katı Zod JSON şemasıyla çalışır.
- **Golden Set (`tests/golden.json`):** 9 farklı widget türünü kapsayan **12 örnek niyet** için şema geçerliliği, `type` doğruluğu, semantik alanlar ve tekrarlanabilirlik (byte-for-byte determinizm) doğrulanır.
- **Görsel Snapshot & E2E (`tests/e2e/canvas.spec.ts`):** Sabitlenmiş saat (`page.clock`) ve mock Open-Meteo yanıtıyla Playwright üzerinde Z1–Z9 yaşam döngüsü, sıfır-çakışma geometrisi ve `toHaveScreenshot` görsel regresyon testi çalıştırılır.

### Otomatik Test Özeti

| Test Paketi | Komut | Sonuç |
|---|---|---|
| Golden Set (12/12) + Determinizm + Z6 İyileştirme + Z9 XSS/JSON Reddi + Grid Motoru | `npm test` (Vitest) | **25 / 25 PASS (100%)** |
| Uçtan Uca Z1–Z9 Akışı + Sıfır Çakışma + Görsel Snapshot (`toHaveScreenshot`) | `npm run test:e2e` (Playwright) | **PASS (1/1 · 0 piksel sapma)** |
| Canlı Gemini Flash Golden Benchmark (isteğe bağlı) | `GEMINI_API_KEY=... npm run test:golden:live` | Hazır |

---

## Kullanılan Teknolojiler

- **Arayüz:** React 19, TypeScript 5.8, Tailwind CSS v4, Lucide Icons
- **Şema & Doğrulama:** Zod 3 (discriminated union + XSS/URL koruması)
- **Derleme & Test:** Vite 6, Vitest 3, Playwright 1.52
- **Canlı Veri & Ses:** Open-Meteo API (anahtarsız), Web Speech API, Web Crypto API
- **AI & Sunucusuz Proxy:** Google Gemini REST API, OpenRouter API, Vercel Serverless Function (`/api/intent`)

---

## Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. Geliştirme sunucusunu başlat
npm run dev

# 3. Deterministik golden & birim testlerini çalıştır
npm test

# 4. Üretim derlemesini al
npm run build

# 5. Playwright uçtan uca ve görsel snapshot testini çalıştır
npm run test:e2e
```

### Canlı Yayın (Deploy)

#### Seçenek A — Vercel (Önerilen · `/api/intent` proxy destekli)
1. Bu repoyu GitHub’a yükle.
2. [vercel.com/new](https://vercel.com/new) üzerinden repoyu içe aktar (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. *(İsteğe bağlı)* Vercel **Environment Variables** bölümüne `GEMINI_API_KEY` ekleyerek sunucu proxy’sini aktifleştir.

#### Seçenek B — GitHub Pages (Ücretsiz · Otomatik Actions)
1. Repoyu GitHub’a `main` dalına push et.
2. Repo **Settings → Pages → Source** seçeneğini **GitHub Actions** yap.
3. `.github/workflows/deploy.yml` testleri çalıştırıp `dist/` çıktısını otomatik yayınlar.
