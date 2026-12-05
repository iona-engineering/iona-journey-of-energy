#!/usr/bin/env python3
"""Fotoğraflar için mobil varyantlar (…-800w.webp, …-1200w.webp) üretir ve
sayfalardaki <img> etiketlerine srcset + sizes yazar.

Çalıştırma (depo kökünden):  python3 scripts/responsive_images.py
Gereken: Pillow.  Tekrar çalıştırmak güvenli: srcset'i olan etikete dokunmaz,
var olan varyantı yeniden üretmez.

Kurallar:
- Yalnızca HTML'de <img src="/images/….webp"> olarak geçen, 900 px'den geniş ve
  60 KB'tan büyük fotoğraflar. Daha küçüğünde kazanç yok.
- sizes: lazy görsellerde "auto, 100vw" (Chrome gerçek görüntülenen boyuta göre
  seçer, diğer tarayıcılar 100vw'ye düşer), lazy olmayanlarda "100vw". 100vw
  hiçbir zaman gereğinden küçük görsel seçtirmez; masaüstünde bugünkü tam boyu,
  telefonda 800w/1200w'yi indirir.
- Bir fotoğrafın içeriği değişirse varyantlarını silip betiği yeniden çalıştırın
  (aynı adres = aynı bayt kuralı varyantlar için de geçerli).
- Admin paneli görseli değiştirirken srcset'i kaldırmak zorunda: bkz.
  src/lib/imgSrc.js (setImgSrc). el.src'yi doğrudan yazan yeni kod eklemeyin.
"""
import glob
import os
import re

from PIL import Image

WIDTHS = (800, 1200)
MIN_WIDTH = 900
MIN_BYTES = 60_000

pages = sorted(glob.glob('*.html') + glob.glob('hizmetler/*.html'))
pages = [p for p in pages if p != 'admin.html']

SRC_RE = re.compile(r'\ssrc="(/images/[^"]+\.webp)"')


def variants_for(src):
    path = 'public' + src
    if not os.path.exists(path) or re.search(r'-\d+w\.webp$', src):
        return None
    im = Image.open(path)
    w, h = im.size
    if w <= MIN_WIDTH or os.path.getsize(path) < MIN_BYTES:
        return None
    entries = []
    for tw in WIDTHS:
        if w <= tw + 100:
            continue
        out = path[:-5] + f'-{tw}w.webp'
        if not os.path.exists(out):
            im.load()
            im.resize((tw, round(h * tw / w)), Image.LANCZOS).save(out, 'WEBP', quality=78, method=6)
            print('üretildi', out, os.path.getsize(out) // 1024, 'KB')
        entries.append((src[:-5] + f'-{tw}w.webp', tw))
    if not entries:
        return None
    entries.append((src, w))
    return entries


cache = {}
total = 0
for page in pages:
    html = open(page, encoding='utf8').read()
    count = 0

    def fix(m):
        global count
        tag = m.group(0)
        mm = SRC_RE.search(tag)
        if not mm or 'srcset=' in tag:
            return tag
        src = mm.group(1)
        if src not in cache:
            cache[src] = variants_for(src)
        entries = cache[src]
        if not entries:
            return tag
        srcset = ', '.join(f'{u} {w}w' for u, w in entries)
        sizes = 'auto, 100vw' if 'loading="lazy"' in tag else '100vw'
        count += 1
        return tag[:mm.end()] + f' srcset="{srcset}" sizes="{sizes}"' + tag[mm.end():]

    new = re.sub(r'<img\b[^>]*>', fix, html)
    if count:
        open(page, 'w', encoding='utf8').write(new)
        print(page, count, 'etiket')
        total += count

print('toplam', total, 'etiket güncellendi')
