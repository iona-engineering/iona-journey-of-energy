import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Ana sayfanın kaydırmayla ilerleyen açılışı:
 *  gündüz → başlık ufkun arkasına iner → gece → kubbeden içeri → çürütücü içi. */
export function initOpeningScene() {
  const scene = document.getElementById('scene');
  if (!scene) return;

  /* Gece ve iç görseller ilk boyamayı geciktirmesin diye sayfa yüklendikten
     sonra istenir. Yetişmezse altta gündüz katmanı görünmeye devam eder. */
  const loadRest = () => scene.querySelectorAll('[data-scene-src]').forEach((img) => {
    img.srcset = img.dataset.sceneSrcset;
    img.src = img.dataset.sceneSrc;
  });
  if (document.readyState === 'complete') loadRest();
  else window.addEventListener('load', loadRest, { once: true });

  initNavOverScene(scene);
  initPins(scene);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  scene.classList.add('is-live');
  const $ = (s) => scene.querySelectorAll(s);
  const intro = scene.querySelector('.scene-intro');
  const inside = scene.querySelector('.scene-inside');
  inside.inert = true;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: scene, start: 'top top', end: 'bottom bottom', scrub: 0.4,
      onUpdate: ({ progress }) => { intro.inert = progress > 0.1; inside.inert = progress < 0.74; }
    }
  });
  tl.to($('.scene-intro, .scene-note, .scene-scroll'), { autoAlpha: 0, duration: 8 }, 2)
    .to($('.scene-heading'), { y: () => innerHeight * 0.52, duration: 26, ease: 'power1.in' }, 0)
    .set($('.scene-heading'), { autoAlpha: 0 }, 27)
    .to($('.scene-sky'), { scale: 1.03, duration: 56 }, 0)
    .to($('.scene-plain'), { scale: 1.07, duration: 56 }, 0)
    .to($('.scene-plant'), { scale: 1.2, duration: 56 }, 0)
    .to($('.scene-night'), { opacity: 1, duration: 20 }, 16)
    .fromTo($('.scene-dusk'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 8 }, 32)
    .to($('.scene-dusk'), { autoAlpha: 0, y: -30, duration: 6 }, 52)
    .to($('.scene-plant'), { scale: 2.6, duration: 20, ease: 'power2.in' }, 56)
    .to($('.scene-plain'), { scale: 1.5, duration: 20, ease: 'power2.in' }, 56)
    .to($('.scene-sky'), { scale: 1.2, duration: 20, ease: 'power2.in' }, 56)
    .set($('.scene-inside'), { visibility: 'visible' }, 58)
    .fromTo($('.scene-inside'), { '--r': 0 }, { '--r': 150, duration: 18, ease: 'power2.in' }, 58)
    .fromTo($('.scene-inside-photo'), { scale: 1.25 }, { scale: 1, duration: 34, ease: 'power1.out' }, 58)
    .from($('.scene-inside h2'), { autoAlpha: 0, y: 40, duration: 5 }, 76)
    .from($('.scene-pin'), { autoAlpha: 0, y: 16, duration: 4, stagger: 4 }, 80)
    .to({}, { duration: 6 }, 94);
}

/** Üst şerit sahnenin üstündeyken saydamdır; gökyüzü kararınca yazılar beyaza
 *  döner, sahne bitince normal zeminine kavuşur. */
function initNavOverScene(scene) {
  const nav = document.getElementById('mobile-nav');
  const { classList } = document.body;
  const update = () => {
    const { top, bottom, height } = scene.getBoundingClientRect();
    const live = scene.classList.contains('is-live');
    const progress = live ? -top / (height - innerHeight) : -top / height;
    /* Durağan düzende yazılar şeridin altından geçer; orada zemin hemen geri gelir. */
    classList.toggle('over-scene', bottom > nav.offsetHeight && (live || progress < 0.03));
    classList.toggle('scene-dark', live && progress > 0.26);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update, { passive: true });
  requestAnimationFrame(update);
}

/** Çürütücü içindeki noktalar: metin tesis turundaki aynı ekipmandan gelir. */
function initPins(scene) {
  const card = scene.querySelector('.scene-card');
  const pins = [...scene.querySelectorAll('[data-equip-ref]')];
  let active = null;
  const show = (pin) => {
    active = pin;
    pins.forEach((p) => p.setAttribute('aria-expanded', String(p === pin)));
    card.hidden = !pin;
    if (!pin) return;
    const source = document.querySelector(`[data-equip="${pin.dataset.equipRef}"]`);
    const [desc, spec] = source.querySelectorAll('p');
    card.querySelector('h3').textContent = source.querySelector('summary').textContent.trim();
    card.querySelector('.scene-card-desc').textContent = desc.textContent;
    card.querySelector('.scene-card-spec').textContent = spec.textContent;
  };
  const close = () => { const pin = active; show(null); pin?.focus({ preventScroll: true }); };
  pins.forEach((pin) => pin.addEventListener('click', () => show(pin === active ? null : pin)));
  card.querySelector('.scene-card-close').addEventListener('click', close);
  scene.addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) close(); });
}
