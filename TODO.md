# TODO.md — unfinished work

## Panelden yapılacaklar — kod tarafı bitti, erişim gerekiyor (2026-09-19)

Aşağıdakiler bu depodan yapılamaz: Cloudflare kural yazma ayrı yetki ister ve
bu makinede Cloudflare token'ı yok, arama motoru araçları ise tarayıcıdan giriş
ister. Kodun beklediği her şey hazır — `sitemap.xml`, `robots.txt`, canonical ve
hreflang canlıda çalışıyor.

- [x] (2026-11-28 yapıldı, sitemap artık 63 adres) **Google Search Console** — search.google.com/search-console → Add property
      → **Domain** türü (URL prefix değil; apex, www ve `/en/`, `/de/` … alt
      yollarını tek mülkte toplar) → `ionaengineering.com`. Verdiği TXT kaydını
      Cloudflare DNS'e ekle. **Mevcut `_railway-verify` TXT kayıtlarını silme** —
      Railway sertifika yenilemesi onlara bakıyor. Doğrulama geçince Sitemaps →
      `sitemap.xml` gönder (43 adres: 7 Türkçe + 36 dil sayfası).
- [x] (2026-11-28 yapıldı) **Bing Webmaster Tools** — bing.com/webmasters → Import from Google Search
      Console. Ayrı doğrulama istemez. ChatGPT ve Copilot aramaları Bing
      indeksini kullanıyor, atlanmamalı.
- [x] (2026-11-28 yapıldı) **Google Business Profile** — Türkiye'de harita sonuçlarına girmenin tek
      yolu. Adres, telefon, kategori (mühendislik / yenilenebilir enerji).
- [x] (2026-12-23 yapıldı, kural adı `www to root`) **Cloudflare: www → apex 301** — Rules → Redirect Rules → Create rule.
      Eşleşme: Hostname equals `www.ionaengineering.com`. Hedef: Dynamic,
      `concat("https://ionaengineering.com", http.request.uri.path)`, durum
      **301**, query string Preserve. Şu an www da apex de aynı içeriği doğrudan
      sunuyor; canonical zaten apex'i gösterdiği için bu acil değil, 301 sadece
      daha temiz sinyal verir.
- [x] (2026-12-05: kural gerekmedi, origin cache-control yeterli; HTML kenarda tutulmuyor) **Cloudflare: statik varlık önbelleği** — Caching → Cache Rules. Eşleşmeyi
      `/assets/*`, `/images/*`, `/videos/*`, `/models/*` yollarıyla SINIRLA,
      "All incoming requests" yapma. Gerekçe: artık origin doğru `cache-control`
      gönderiyor (assets 1 yıl immutable, görseller 7 gün, HTML `max-age=0,
      must-revalidate`). HTML'i kenarda 4 saat tutmak her içerik güncellemesinden
      sonra Purge Everything gerektirir — admin panelinden metin değiştiren biri
      için kötü takas. Varlıklar hash'li isim taşıdığı için onlarda purge hiç
      gerekmez.

- [x] (2026-12-23: branch `main`, start command `npm start`, region `ams`) Confirm in the Railway dashboard (Settings → Source) which branch the service actually deploys from, and confirm Settings → Deploy → Start Command isn't manually overridden to something other than `npm start`.
- [x] (2026-12-23: Railway'de tanımlı, canlı site DB'yi okuyor) Set real `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in Railway's environment variables — and locally in `.env` if the admin editor needs testing against the real DB instead of the `localStorage` fallback.
- [x] (2026-12-23: `home` ve `hakkimizda` var; `teknoloji`/`etki`/`iletisim` satırsız ve bu doğru — metin koddan geliyor, ilk kaydetmede satır açılır) Verify the live Supabase `site_content` table actually has rows for `teknoloji` / `hakkimizda` / `etki` / `iletisim`, not just a leftover `home` row from before per-page storage existed.
- [x] `ionaflux.html` added to `src/lib/pages.js` on 2026-09-19, so the admin page selector reaches it and its content overrides apply. No `site_content` row exists yet; one is created on first save.
- [x] (2026-12-05: srcset eklendi) `teknoloji.html` is now the heaviest page (2.55 MB of images) — its `field/*.webp` are already optimised at 1800×1350, but the three stage cards display them in ~400×240 boxes. Proper `srcset`/downscaled variants would cut roughly 0.7 MB. Left undone deliberately: several of those files are shared across pages at different display sizes, so picking one wrong size makes an image blurry somewhere.
- [x] (2026-12-05: ziyaretçi sayfaları `supabaseLite.js` kullanıyor) Every page ships ~390 kB of JS: ~167 kB is `@supabase/supabase-js` (pulled in by `quoteModal` → `supabaseClient`) and ~221 kB is the shared gsap/lenis/common/i18n chunk. The Supabase cost is currently hidden behind the 1.5 s preloader, so it is not perceptible — only worth attacking if the preloader ever goes away.
- [x] (artık geçersiz: 3D sahne yalnız ana sayfada, dinamik import ile iniyor) Build warns that `dist/assets/scene-utils-*.js` is ~737 kB minified — consider dynamic `import()` / manual chunking for the Three.js scene code per Vite's own suggestion.
- [x] (artık geçersiz: yayın GitHub `main` push'undan otomatik) Deploys must run from the WSL-native copy `~/.iona-web-deploy`, never `railway up` straight from `/mnt/c` — it uploads NUL-filled files and the build dies on a bogus syntax error (see LESSONS.md, 2026-09-19). Worth scripting as `npm run deploy` so nobody rediscovers it.
- [x] `railway.json` (Config as Code) removed on 2026-12-20; the same settings now live on the Railway service.
- [x] (2026-12-23 karar: açık kalıyor; yazma artık yalnız yöneticilerde) Decide whether the admin panel's Supabase content overrides should stay on in production. They are on (`VITE_SUPABASE_URL`/`ANON_KEY` are set) and `site_content` has `home` + `hakkimizda` rows dated 2026-09-09/09-11 from an older working copy — so the live homepage text may not match what's in `index.html` here. `teknoloji` has no row, so the new Hizmetler copy is served straight from the markup.
- [x] Hotspots retargeted on 2026-09-19 from the removed teknoloji.html showcase to the homepage's Digital Twin hero — the one 3D scene the site still has (`HOTSPOT_PAGE` in `src/i18n.js`).

## Güvenlik ve içerik (2026-12-23)

- [x] Panel gerçek hesapla açılıyor (Supabase Auth); yetki `public.site_admins`
      tablosundan. Ziyaretçi yalnız form gönderebilir. Bkz. `supabase/schema.sql`.
- [x] **Yönetici hesabı eklendi** (2026-12-23); eski `admin@iona.tr` silindi — hesabı olan ama `site_admins`'te olmayan kimse
      panele giremez. Dashboard > Authentication > Users > Add user, sonra
      `site_admins`'e satır.
- [x] (2026-12-23 yapıldı) **Supabase Auth: herkese açık kayıt** kapatılmalı (Sign In / Providers >
      "Allow new users to sign up"). Açık kalsa da yetki vermez, gereksiz yüzey.
- [x] (2026-12-23 yapıldı: `field/gas-dome-iona.webp`) **Hakkımızda'nın üst fotoğrafı** (1,5 MB ham JPEG, depoda
      `library/1787669125887-img-6009.jpeg`) panelden, bilgisayardan yeniden
      yüklenmeli; panel yüklerken küçültüyor. (`img-6556.jpeg` kaydı bu sayfada
      artık kullanılmıyor, ziyaretçiye inmiyor.)
- [x] `/hizmetler/` altındaki 10 hizmet sayfası 2026-12-23'te de/es/fr/ru/hi
      dillerine çevrildi (sitemap 63 → 113 adres). Ana dili o dil olan birinin
      gözden geçirmesi iyi olur.

## Tasarım sistemi

- [x] **Ana sayfadaki çevrilmemiş metinler** — kalan hesaplayıcı birimleri ve sayı biçimi
      2026-12-23'te 7 dile bağlandı. Aynı gün teklif penceresinin ve form
      mesajlarının da her dilde Türkçe olduğu görüldü; onlar da çevrildi
      (`quote.*`, `form.*`; JS metinleri `src/lib/dictText.js` ile okunur).
- [x] **Teklif penceresi ve onay kartı** 2026-12-23'te sitenin tema değişkenlerine
      (`--surface`, `--text`, `--brand` …) ve punto rampasına taşındı.
