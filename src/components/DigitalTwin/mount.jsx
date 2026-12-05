/* No top-level React import on purpose: this file is the eagerly-loaded
   entry (referenced directly from index.html), so anything imported
   here statically ships in the initial page load regardless of whether
   the visitor ever scrolls to the Digital Twin section. React, R3F,
   drei, three and gsap are all pulled in transitively by
   GltfTwinScene.jsx — deferring that import until the section is
   actually about to enter the viewport keeps that whole (large) graph
   out of the critical path for visitors who never reach it.

   Points at GltfTwinScene.jsx (loads the real facility GLB at
   iona-tesis-3d.draco.glb, see modelAssets.js) rather than the older
   DigitalTwinScene.jsx (hand-built procedural stations, no GLB) — the
   latter is left in the repo unwired, same as before.

   #iona-digital-twin-root is an always-visible box on every viewport
   size (Phase 97: a borderless `absolute inset-0` layer spanning the
   whole hero section, not a grid column — see index.html), not
   `hidden md:block`, so this same IntersectionObserver mounts the twin
   for both mobile and desktop — no separate mobile mount path needed. */
import { remoteModelOrigin } from '../../lib/modelAssets.js';

/* modelAssets.js dışında bu dosyanın statik importu yok ve olmamalı — o da
   birkaç satırlık, bağımlılıksız bir env okuyucu. */
/* Yavaş bağlantı / veri tasarrufu modu (2026-12-05).

   3D sahnenin toplam yükü 3 MB'ın üzerinde (three + R3F + drei paketi,
   Draco çözücü, GLB, HDR, dokular). Veri tasarrufu açık, bağlantısı yavaş ya
   da belleği çok düşük bir cihazda bu, sayfanın geri kalanıyla yarışıp onu
   yavaşlatıyor. Böyle ziyaretçilere önce aynı sahnenin sabit bir görüntüsü
   (public/images/hero/twin-poster-*.webp, ~60 KB) ve "3D modeli yükle"
   düğmesi gösterilir; isteyen tek tıkla gerçek modeli açar.

   navigator.connection yalnızca Chromium tabanlı tarayıcılarda var. Safari /
   Firefox bu bilgiyi vermez — orada 3D her zaman eskisi gibi yüklenir.

   Posterler headless Chrome'da gerçek sahneden alındı. Model ya da kamera
   kadrajı belirgin değişirse yeniden üretilmeli; aksi halde poster ile model
   birbirini tutmaz. */
function prefersLiteHero() {
  try {
    if (new URLSearchParams(window.location.search).has('lite3d')) return true;
    const c = navigator.connection;
    if (c?.saveData) return true;
    if (c && ['slow-2g', '2g', '3g'].includes(c.effectiveType)) return true;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
    if (window.matchMedia?.('(prefers-reduced-data: reduce)').matches) return true;
  } catch (e) {
    /* bilgi yoksa tam deneyim */
  }
  return false;
}

const LITE_LABELS = {
  tr: { button: '3D modeli yükle', alt: 'IONA biyogaz tesisinin 3B modeli' },
  en: { button: 'Load 3D model', alt: '3D model of an IONA biogas plant' },
  de: { button: '3D-Modell laden', alt: '3D-Modell einer IONA-Biogasanlage' },
  es: { button: 'Cargar modelo 3D', alt: 'Modelo 3D de una planta de biogás IONA' },
  fr: { button: 'Charger le modèle 3D', alt: 'Modèle 3D d’une unité de biogaz IONA' },
  ru: { button: 'Загрузить 3D-модель', alt: '3D-модель биогазовой установки IONA' },
  hi: { button: '3D मॉडल लोड करें', alt: 'IONA बायोगैस प्लांट का 3D मॉडल' }
};

function renderLitePoster(container, onLoad3d) {
  const lang = (document.documentElement.lang || 'tr').slice(0, 2);
  const t = LITE_LABELS[lang] || LITE_LABELS.tr;
  const wrap = document.createElement('div');
  wrap.className = 'twin-viewport twin-lite';
  wrap.innerHTML = `
    <picture>
      <source media="(max-width: 767px)" srcset="/images/hero/twin-poster-mobile.webp">
      <img src="/images/hero/twin-poster-desktop.webp" alt="" decoding="async">
    </picture>
    <button type="button" class="twin-lite-button">
      <span class="material-symbols-outlined" aria-hidden="true">view_in_ar</span>
      <span></span>
    </button>`;
  wrap.querySelector('img').alt = t.alt;
  wrap.querySelector('.twin-lite-button span:last-child').textContent = t.button;
  wrap.querySelector('button').addEventListener('click', () => {
    wrap.remove();
    onLoad3d();
  });
  container.appendChild(wrap);
}

const container = document.getElementById('iona-digital-twin-root');

if (container) {
  let mounted = false;

  const mount = () => {
    if (mounted) return;
    mounted = true;
    Promise.all([import('react'), import('react-dom/client'), import('./GltfTwinScene.jsx')]).then(
      ([React, { createRoot }, { default: GltfTwinScene }]) => {
        createRoot(container).render(
          React.createElement(React.StrictMode, null, React.createElement(GltfTwinScene))
        );
      }
    );
  };

  if (prefersLiteHero()) {
    renderLitePoster(container, mount);
  } else {
    /* GLB Supabase Storage'dan geliyorsa ayrı bir origin demektir: DNS + TLS
       el sıkışması, model gerçekten istenene kadar (IntersectionObserver
       tetiklenene kadar) beklerse o maliyet doğrudan modelin görünme süresine
       eklenir. preconnect'i şimdi kurup el sıkışmayı kullanıcının scroll'uyla
       paralel hale getiriyoruz. crossorigin şart: GLB'yi fetch eden three
       CORS modunda istiyor, bağlantı havuzları ayrı — crossorigin'siz
       preconnect bu isteğe hiç yaramaz. Hafif modda model istenmeyebilir,
       o yüzden yalnızca burada. */
    const modelCdnOrigin = remoteModelOrigin();
    if (modelCdnOrigin) {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = modelCdnOrigin;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        mount();
      },
      { rootMargin: '200px 0px', threshold: 0 }
    );
    observer.observe(container);
  }
}
