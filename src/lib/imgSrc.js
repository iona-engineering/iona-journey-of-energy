/* Bir <img>'nin görselini değiştirmenin TEK doğru yolu.

   2026-12-05'ten beri sitedeki fotoğrafların çoğu srcset + sizes taşıyor
   (mobil 800w / 1200w varyantlarını indirsin diye). srcset olan bir img'de
   tarayıcı `src`'yi yalnızca yedek olarak kullanır — yani admin panelinden
   yalnızca `el.src = yeniUrl` yazmak ekranda HİÇBİR şeyi değiştirmez, eski
   fotoğrafın varyantları gösterilmeye devam eder. Önce srcset/sizes
   kaldırılmalı. */
export function setImgSrc(el, url) {
  el.removeAttribute('srcset');
  el.removeAttribute('sizes');
  el.src = url;
}

/* Görselin "asıl" adresi: srcset varken currentSrc o an seçilmiş küçük
   varyantı (…-800w.webp) gösterir; kaydedilecek/geri yüklenecek adres her
   zaman tam boy olan src olmalı. */
export function canonicalImgSrc(el) {
  return el.hasAttribute('srcset') ? el.src : (el.currentSrc || el.src);
}
