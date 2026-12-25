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

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  scene.classList.add('is-live');
  const $ = (s) => scene.querySelectorAll(s);
  const intro = scene.querySelector('.scene-intro');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: scene, start: 'top top', end: 'bottom bottom', scrub: 0.4,
      onUpdate: ({ progress }) => { intro.inert = progress > 0.1; }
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
