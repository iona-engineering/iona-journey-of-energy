import { getSupabaseLite as getSupabase } from './supabaseLite.js';
import { localizePath } from './langPath.js';
import { renderSuccessCard } from './successCard.js';
import { t, activeLang } from './dictText.js';

const MODAL_ID = 'iona-quote-modal';

/* Every "Teklif Alın" button across the site (nav CTA, mobile nav CTA,
   etki.html's hero "Teklif İsteyin") carries data-quote-cta instead of
   navigating to iletisim.html or a mailto: link — clicking any of them
   opens this same modal in place, on whichever page the visitor is
   already on. */
export function initQuoteModal() {
  document.querySelectorAll('[data-quote-cta]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });
}

/* Lets a caller outside this module (the ROI calculator's CTA) open the
   same modal pre-filled with its own computed values, instead of
   duplicating the whole overlay/form/submit machinery for one extra
   entry point. `project`/`notes` map onto renderForm's existing fields
   — nothing else needed pre-filling. */
export function openQuoteModal(prefill = {}) {
  openModal(prefill);
}

function openModal(prefill = {}) {
  if (document.getElementById(MODAL_ID)) return;

  const overlay = document.createElement('div');
  overlay.id = MODAL_ID;
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.zIndex = '11000';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.background = 'rgba(5,7,6,0.7)';
  overlay.style.padding = '24px';

  const card = document.createElement('div');
  card.style.width = '100%';
  card.style.maxWidth = '620px';
  card.style.maxHeight = '85vh';
  card.style.overflowY = 'auto';
  card.style.background = 'var(--surface)';
  card.style.borderRadius = '28px';
  card.style.boxShadow = '0 40px 80px -20px rgba(0,0,0,0.5)';
  card.style.transform = 'translateZ(0)';
  card.style.backfaceVisibility = 'hidden';

  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', t('quote.title', 'Teklif Talebi'));
  overlay.setAttribute('data-lenis-prevent', '');
  const previousFocus = document.activeElement;
  const previousOverflow = document.body.style.overflow;
  const siblings = [...document.body.children].map(el => [el, el.inert]);
  siblings.forEach(([el]) => { el.inert = true; });
  document.body.style.overflow = 'hidden';
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  function close() {
    overlay.remove();
    siblings.forEach(([el, inert]) => { el.inert = inert; });
    document.body.style.overflow = previousOverflow;
    previousFocus?.focus({preventScroll: true});
    document.removeEventListener('keydown', onKeyDown, true);
  }
  function onKeyDown(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    if (e.key === 'Tab') {
      const nodes = [...overlay.querySelectorAll('button:not(:disabled),input,textarea,a[href]')].filter(el => el.getClientRects().length);
      const first = nodes[0], last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  }
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', onKeyDown, true);

  renderForm(card, overlay, close, prefill);
  card.querySelector('#iona-qm-close').focus();
}

function renderForm(card, overlay, close, prefill = {}) {
  card.innerHTML = `
    <div style="padding:28px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <h3 style="color:var(--text);font-weight:600;font-size:32px;line-height:1.2;margin:0;">${t('quote.title', 'Teklif Talebi')}</h3>
        <button type="button" id="iona-qm-close" aria-label="${t('form.close', 'Kapat')}" style="background:none;border:0;color:var(--text-muted);font-size:20px;line-height:1;cursor:pointer;">×</button>
      </div>
      <p style="color:var(--text-muted);font-size:14px;line-height:1.5;margin:0 0 24px;">${t('quote.lead', 'Bilgilerinizi bırakın, mühendislik ekibimiz size dönsün.')}</p>
      <form id="iona-qm-form" style="display:flex;flex-direction:column;gap:14px;">
        ${field('name', t('quote.name', 'Ad Soyad'), 'text', true)}
        ${field('email', t('quote.email', 'E-posta'), 'email', true)}
        ${field('phone', t('quote.phone', 'Telefon'), 'tel', false)}
        ${field('project', t('quote.project', 'Proje / Atık Türü veya Tesis Kapasitesi'), 'text', false, prefill.project)}
        ${textarea('notes', t('quote.notes', 'Ek Açıklama'), prefill.notes)}
        <p id="iona-qm-error" role="alert" style="color:color-mix(in srgb, #dc2626 80%, var(--text));font-size:12px;margin:0;display:none;"></p>
        <button type="submit" id="iona-qm-submit" style="display:flex;align-items:center;justify-content:center;gap:8px;background:var(--brand);color:#fff;font-weight:600;font-size:14px;padding:14px;border-radius:999px;border:0;cursor:pointer;">
          <span id="iona-qm-spinner" style="display:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,0.35);border-top-color:#fff;animation:iona-qm-spin 700ms linear infinite;"></span>
          <span id="iona-qm-submit-label">${t('quote.submit', 'Talebi Gönder')}</span>
        </button>
      </form>
    </div>
    <style>@keyframes iona-qm-spin { to { transform: rotate(360deg); } }</style>
  `;

  card.querySelector('#iona-qm-close').addEventListener('click', close);

  const form = card.querySelector('#iona-qm-form');
  form.addEventListener('submit', (e) => handleSubmit(e, card, overlay, close, prefill.teamNote));
}

function field(name, label, type, required, value) {
  const escapedValue = value ? escapeHtml(value) : '';
  return `
    <label style="display:flex;flex-direction:column;gap:5px;">
      <span style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:var(--text-muted);text-transform:uppercase;">${label}${required ? ' *' : ''}</span>
      <input name="${name}" type="${type}" ${required ? 'required' : ''} value="${escapedValue}" style="background:var(--surface);border:1px solid var(--border-green);border-radius:12px;padding:12px 16px;color:var(--text);font-size:16px;">
    </label>
  `;
}

function textarea(name, label, value) {
  const escapedValue = value ? escapeHtml(value) : '';
  return `
    <label style="display:flex;flex-direction:column;gap:5px;">
      <span style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:var(--text-muted);text-transform:uppercase;">${label}</span>
      <textarea name="${name}" rows="3" style="background:var(--surface);border:1px solid var(--border-green);border-radius:12px;padding:12px 16px;color:var(--text);font-size:16px;resize:none;">${escapedValue}</textarea>
    </label>
  `;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function handleSubmit(e, card, overlay, close, teamNote) {
  e.preventDefault();
  const form = e.target;
  const errorEl = card.querySelector('#iona-qm-error');
  const submitBtn = card.querySelector('#iona-qm-submit');
  const submitLabel = card.querySelector('#iona-qm-submit-label');
  const spinner = card.querySelector('#iona-qm-spinner');
  errorEl.style.display = 'none';

  const data = new FormData(form);
  const name = (data.get('name') || '').toString().trim();
  const email = (data.get('email') || '').toString().trim();
  const phone = (data.get('phone') || '').toString().trim();
  const project = (data.get('project') || '').toString().trim();
  const notes = (data.get('notes') || '').toString().trim();

  const supabase = getSupabase();
  if (!supabase) {
    errorEl.textContent = t('form.error', 'Bir hata oluştu, lütfen tekrar deneyin.');
    errorEl.style.display = 'block';
    return;
  }

  /* Panele düşen metin Türkçe etiketli kalır: okuyan IONA ekibi. Ziyaretçi
     başka dildeyse hesaplayıcı özeti Türkçe olarak da eklenir (teamNote). */
  const lang = activeLang();
  const fullDetails = [
    project ? `Proje / Atık Türü veya Tesis Kapasitesi: ${project}` : null,
    notes ? `Ek Açıklama: ${notes}` : null,
    lang !== 'tr' && teamNote ? `Hesaplayıcı özeti: ${teamNote}` : null,
    lang !== 'tr' ? `Sayfa dili: ${lang}` : null
  ].filter(Boolean).join('\n\n');

  submitBtn.disabled = true;
  submitBtn.style.opacity = '0.7';
  spinner.style.display = 'inline-block';
  submitLabel.textContent = t('form.sending', 'Gönderiliyor…');

  /* Kimlik burada üretilir: ziyaretçinin contact_submissions'ı OKUMA izni yok
     (2026-12-23), yani insert().select() reddedilir. Referans no bu id'den. */
  const id = crypto.randomUUID();
  const { error } = await supabase
    .from('contact_submissions')
    .insert([{ id, name, email, phone, message: fullDetails, page_source: 'teklif_talebi', is_read: false }]);

  submitBtn.disabled = false;
  submitBtn.style.opacity = '1';
  spinner.style.display = 'none';
  submitLabel.textContent = t('quote.submit', 'Talebi Gönder');

  if (error) {
    errorEl.textContent = t('form.error', 'Bir hata oluştu, lütfen tekrar deneyin.');
    errorEl.style.display = 'block';
    return;
  }

  renderSuccess(overlay, close, id);
}

/* Phase 36: success is a full-bleed takeover of the whole overlay (not
   just a swap inside the small 440px card) — the card is removed
   entirely and this renders straight into the fixed inset-0 overlay,
   so it reads as an immersive confirmation screen instead of "a form
   that changed its mind".

   2026-09-19: kartın kendisi src/lib/successCard.js'e taşındı. İletişim
   sayfasının formu da aynı onayı gösteriyordu ama tamamen farklı bir
   tasarımla; tek kaynağa indirildi. Buradaki fark yalnızca metinler ve ana
   düğmenin ne yaptığı. */
function renderSuccess(overlay, close, id) {
  const ref = id.slice(0, 8).toUpperCase();
  const timestamp = new Date().toLocaleString(activeLang());

  renderSuccessCard(overlay, {
    title: t('quote.success_title', 'Teklif Talebiniz Başarıyla Alındı!'),
    body: t('form.success_body', 'Uzman mühendislik ekibimiz bilgilerinizi inceleyip en kısa sürede sizinle iletişime geçecektir.'),
    meta: `${t('quote.reference', 'Referans No')}: #${ref} · ${timestamp}`,
    primaryLabel: t('quote.success_primary', 'Kapat / Anasayfaya Dön'),
    onPrimary: () => {
      close();
      /* Ana sayfa, ziyaretçinin bulunduğu dilin ana sayfası olmalı. */
      window.location.href = localizePath('/');
    },
    onClose: close
  });
}
