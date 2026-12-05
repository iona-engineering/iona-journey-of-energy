/* 3D hero'nun hafif mod posterlerini (public/images/hero/twin-poster-*.webp)
   gerçek sahneden üretir. Model ya da kamera kadrajı belirgin değiştiğinde
   yeniden çalıştırın; yoksa poster ile 3D birbirini tutmaz.

   Gereken: Chrome/Chromium, geçici olarak puppeteer-core ve Pillow.
     npm run build && npx serve dist -l 4599 &
     npm i --no-save puppeteer-core@23
     node scripts/render-twin-poster.mjs 1440 900 /tmp/twin-desktop.png
     node scripts/render-twin-poster.mjs 390 844 /tmp/twin-mobile.png mobile
     python3 -c "from PIL import Image; Image.open('/tmp/twin-desktop.png').save('public/images/hero/twin-poster-desktop.webp','WEBP',quality=82,method=6); Image.open('/tmp/twin-mobile.png').save('public/images/hero/twin-poster-mobile.webp','WEBP',quality=82,method=6)"

   Adres 127.0.0.2: localhost'ta sitenin örnek duyuru penceresi açılıp sahneyi
   kapatıyor (bkz. i18n.js localPreview). Arka plan şeffaf alınır; poster
   sayfanın kendi zemininin üstüne oturur. Poster adı değişirse mount.jsx'teki
   yolu da güncelleyin (aynı adres = aynı bayt kuralı). */
import puppeteer from 'puppeteer-core';

const [, , w, h, out, mobile] = process.argv;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h, deviceScaleFactor: mobile ? 2 : 1, isMobile: !!mobile, hasTouch: !!mobile });
await page.goto('http://127.0.0.2:4599/', { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForSelector('#iona-digital-twin-root canvas', { timeout: 120000 });
await new Promise((r) => setTimeout(r, 20000));
await page.addStyleTag({
  content: `
  html, body, #hero, #hero * { background: transparent !important; background-color: transparent !important; box-shadow: none !important; }
  body * { visibility: hidden !important; }
  #iona-digital-twin-root canvas { visibility: visible !important; }`
});
await new Promise((r) => setTimeout(r, 1500));
const el = (await page.$('#iona-digital-twin-root .twin-viewport')) || (await page.$('#iona-digital-twin-root'));
await el.screenshot({ path: out, omitBackground: true });
await browser.close();
console.log('yazıldı', out);
