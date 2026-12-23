/* Form gönderimi sonrası onay kartı — TEK kaynak.
 *
 * İki yerde kullanılıyor: teklif modalı (src/lib/quoteModal.js, sitedeki her
 * "Teklif Alın" düğmesi ve ana sayfadaki enerji hesaplayıcı buraya çıkıyor) ve
 * iletişim sayfasının kendi formu (src/pages/main-iletisim.js).
 *
 * Neden ortak: 2026-09-19'a kadar ikisi ayrı ayrı yazılmıştı ve tamamen farklı
 * görünüyorlardı — teklif akışı krem zeminli, yumuşak köşeli, editoryal bir
 * kart; iletişim formu ise koyu cam bir panel, turuncu düğme ve radial parlama
 * efektleriyle bambaşka bir dünya. Aynı işi yapan iki ekranın aynı görünmemesi
 * için bir sebep yok; ikisi de artık buradan geliyor, biri değişince öbürü de
 * değişiyor.
 *
 * Kart, kaplamanın (overlay) TAMAMINI devralır: küçük bir kartın içindeki
 * içeriği değiştirmek yerine kaplamaya baştan yazar, böylece "fikir değiştiren
 * bir form" gibi değil, kendi başına bir onay ekranı gibi okunur.
 */

import { t } from './dictText.js';

/* Sitenin tema değişkenleri (src/styles/base.css): açık/koyu tema ve panelden
   yapılan renk değişikliği bu karta da işler. Teklif modalı aynı değişkenleri
   kullanır — buraya sabit renk yazmayın. */
const SURFACE = 'var(--surface)';
const INK = 'var(--text)';
const INK_MUTED = 'var(--text-muted)';
const ACTION = 'var(--brand)';

/**
 * @param {HTMLElement} overlay  tam ekran kaplama; içeriği tamamen değiştirilir
 * @param {object} opts
 *   title        başlık
 *   body         açıklama
 *   meta         isteğe bağlı küçük satır (referans no, zaman damgası)
 *   primaryLabel ana düğmenin metni
 *   onPrimary    ana düğmeye basılınca (verilmezse close çağrılır)
 *   onClose      kapatma: × düğmesi, Esc ve kaplamaya tıklama
 */
export function renderSuccessCard(overlay, { title, body, meta, primaryLabel, onPrimary, onClose }) {
  overlay.style.background = 'rgba(5,7,6,0.7)';
  overlay.style.padding = '24px';
  overlay.innerHTML = `
    <div style="position:relative;max-width:540px;width:100%;text-align:center;background:${SURFACE};border-radius:28px;padding:40px 28px;">
      <button type="button" data-success-close aria-label="${t('form.close', 'Kapat')}" style="position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;background:transparent;border:1px solid var(--border-green);color:${INK};font-size:16px;line-height:1;cursor:pointer;">×</button>
      <div style="width:88px;height:88px;border-radius:50%;background:color-mix(in srgb, var(--brand) 12%, transparent);border:1px solid var(--border-green);display:flex;align-items:center;justify-content:center;margin:0 auto 28px;animation:iona-success-pop 450ms ease;">
        <svg style="color:var(--brand)" width="42" height="42" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 12.5L9.5 18L20 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="30" stroke-dashoffset="30" style="animation:iona-success-draw 550ms ease 200ms forwards;"/>
        </svg>
      </div>
      <h3 style="color:${INK};font-weight:600;font-size:32px;line-height:1.25;margin:0 0 16px;">${title}</h3>
      <p style="color:${INK_MUTED};font-size:16px;line-height:1.6;margin:0 0 ${meta ? '24px' : '32px'};">${body}</p>
      ${meta ? `<p style="color:${INK_MUTED};font-size:12px;letter-spacing:0.04em;margin:0 0 32px;">${meta}</p>` : ''}
      <button type="button" data-success-primary style="background:${ACTION};color:#fff;font-weight:600;font-size:14px;padding:14px 32px;border-radius:999px;border:0;cursor:pointer;">${primaryLabel}</button>
    </div>
    <style>
      @keyframes iona-success-pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
      @keyframes iona-success-draw { to { stroke-dashoffset: 0; } }
      /* Hareketi azalt tercihinde işaret yerinde ve çizili durur — onayın
         kendisi kaybolmaz, yalnızca animasyonu kalkar. */
      @media (prefers-reduced-motion: reduce) {
        [style*="iona-success-pop"], [style*="iona-success-draw"] { animation: none !important; }
        svg path[stroke-dasharray] { stroke-dashoffset: 0 !important; }
      }
    </style>
  `;

  const primary = overlay.querySelector('[data-success-primary]');
  primary.addEventListener('click', () => (onPrimary ? onPrimary() : onClose()));
  overlay.querySelector('[data-success-close]').addEventListener('click', onClose);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) onClose(); });
  primary.focus();
}
