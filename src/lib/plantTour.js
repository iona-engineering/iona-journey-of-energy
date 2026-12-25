/** Tesis turu: beş ünite sekmesi; açılan ekipman kendi fotoğrafını gösterir. */
export function initPlantTour() {
  const root = document.getElementById('tesis-turu');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  root.classList.add('is-live');

  const select = (index, focus) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
    const row = tabs[0].parentElement;
    row.scrollTo({ left: tabs[index].offsetLeft - row.offsetLeft - 20, behavior: 'smooth' });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select((next + tabs.length) % tabs.length, true);
    });
  });
  panels.forEach((panel, i) => { panel.hidden = i !== 0; });

  panels.forEach((panel) => {
    const img = panel.querySelector('.tour-photo img');
    const items = [...panel.querySelectorAll('details')];
    /* Ünitenin kendi fotoğrafı açılışta okunur: panelden (admin) değiştirilmiş olabilir. */
    let unit = null;
    items.forEach((item) => item.addEventListener('toggle', () => {
      unit ??= { src: img.getAttribute('src'), srcset: img.getAttribute('srcset') || '', alt: img.alt };
      const open = items.find((d) => d.open);
      if (open) items.forEach((d) => { if (d !== item && item.open) d.open = false; });
      const shown = item.open ? item : open;
      const next = shown
        ? { src: shown.dataset.photo, srcset: shown.dataset.srcset || '', alt: shown.querySelector('summary').textContent.trim() }
        : unit;
      if (img.getAttribute('src') === next.src) return;
      if (next.srcset) img.srcset = next.srcset; else img.removeAttribute('srcset');
      img.src = next.src;
      img.alt = next.alt;
    }));
  });
}
