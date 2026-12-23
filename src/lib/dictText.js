/* JS ile üretilen metinler (teklif penceresi, form durumları, hesaplayıcı
   birimleri) data-i18n taşıyamadığı için sözlüğü buradan okur. Sözlük
   initI18n() tarafından window'a konur; anahtar yoksa verilen Türkçe metin
   kullanılır. */
export function t(key, fallback) {
  return window.__ionaDict?.[key] || fallback;
}

export function activeLang() {
  return window.__ionaLang || document.documentElement.lang || 'tr';
}
