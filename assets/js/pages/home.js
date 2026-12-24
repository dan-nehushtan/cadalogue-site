(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('home');

  // marquee (duplicated for a seamless loop)
  const items = C.SOURCES.map(s => `<a class="marquee-item" href="${s.url}" target="_blank" rel="noopener">${U.srcMono(s)}${U.esc(s.name)}</a>`).join('');
  U.qs('#marquee').innerHTML = items + items;

  U.qs('#stat-models').dataset.count = C.MODELS.length;

  // categories
  U.qs('#cat-grid').innerHTML = C.CATEGORIES.map((c, i) => {
    const n = C.MODELS.filter(m => m.cat === c.id).length;
    return `<a class="cat-tile reveal" href="explore.html?cat=${c.id}" style="--h:${c.hue};--d:${i * 0.04}s">
      <span class="ic">${U.ICONS[c.icon]}</span><div><h3>${U.esc(c.name)}</h3><span>${n} picks + live results</span></div></a>`;
  }).join('');

  // trending rail
  const trending = C.MODELS.slice().sort((a, b) => b.trend - a.trend).slice(0, 12);
  U.qs('#trending').innerHTML = trending.map(U.cardHTML).join('');
  const rail = U.qs('#trending');
  U.qs('#rail-prev').addEventListener('click', () => rail.scrollBy({ left: -rail.clientWidth * 0.8, behavior: 'smooth' }));
  U.qs('#rail-next').addEventListener('click', () => rail.scrollBy({ left: rail.clientWidth * 0.8, behavior: 'smooth' }));

  // how-it-works visuals
  U.qs('#viz-merge').innerHTML = C.SOURCES.slice(0, 5).map(s => U.srcMono(s, 'lg')).join('');
  U.qs('#viz-layers').innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="width:${70 - Math.abs(4 - i) * 6}px;animation-delay:${i * 0.28}s"></i>`).join('');

  // collections
  U.qs('#coll-grid').innerHTML = C.COLLECTIONS.slice(0, 4).map((c, i) => U.collCardHTML(c, i === 0, i)).join('');

  // fresh
  U.qs('#fresh').innerHTML = C.MODELS.slice().sort((a, b) => b.created.localeCompare(a.created)).slice(0, 8).map(U.cardHTML).join('');

  U.hydrate();

  // hero 3D
  const stage = U.qs('#hero-stage');
  const heroIds = ['planetary-gearbox', 'twisted-spiral-vase', 'articulated-dragon', 'lattice-sphere', 'model-rocket', 'voronoi-lamp', 'trefoil-sculpture'].concat(U.LITE ? [] : ['herringbone-gear-set']); // the gear set is heavy to build
  const noStage = () => document.documentElement.classList.add('no-webgl');
  const startStage = () => U.load3D().then(D => {
    if (!D) return noStage();
    D.hero(stage, heroIds.map(C.model), m => {
      const el = U.qs('#hero-model');
      el.style.opacity = 0;
      setTimeout(() => { el.innerHTML = `<a href="model.html?id=${m.id}">${U.esc(m.title)}</a> <span class="muted">· ${U.esc(C.source(m.source).name)}</span>`; el.style.transition = 'opacity .4s'; el.style.opacity = 1; }, 150);
    });
  }).catch(e => { console.error(e); noStage(); });
  // let the page and its search box appear first, then bring in the 3D
  if (document.readyState === 'complete') startStage(); else addEventListener('load', startStage, { once: true });

  // typewriter placeholder
  const input = U.qs('#hero-q');
  const phrases = ['herringbone gears…', 'a phone stand…', 'articulated dragon…', 'Raspberry Pi 5 case…', 'cable clips…', 'low-poly planter…'];
  let pi = 0, ci = 0, del = false;
  if (U.LITE) { // phones: swap whole phrases instead of typing letter by letter
    const swap = () => { if (document.activeElement !== input) input.placeholder = phrases[pi = (pi + 1) % phrases.length]; };
    input.placeholder = phrases[0]; setInterval(swap, 3000);
  } else (function type() {
    const p = phrases[pi];
    if (document.activeElement !== input && !input.value) input.placeholder = 'Search ' + p.slice(0, ci);
    if (!del && ci < p.length) ci++; else if (!del) { del = true; return setTimeout(type, 1600); }
    else if (ci > 0) ci--; else { del = false; pi = (pi + 1) % phrases.length; }
    setTimeout(type, del ? 28 : 65);
  })();

  // live suggestions
  const box = U.qs('#hero-suggest');
  let hlIdx = -1;
  function suggest() {
    const q = input.value.trim();
    if (!q) { box.classList.remove('open'); return; }
    const res = U.search(q, 5); hlIdx = -1;
    box.innerHTML = res.map(m => `<a href="model.html?id=${m.id}"><img data-thumb="${m.id}" alt=""><div><div class="s-title">${U.esc(m.title)}</div><div class="s-meta">${U.esc(C.category(m.cat).name)} · ${U.esc(C.source(m.source).name)} · ${m.price ? '£' + m.price.toFixed(2) : 'Free'}</div></div></a>`).join('')
      + `<a class="s-all" href="explore.html?q=${encodeURIComponent(q)}">Search all 8 libraries for “${U.esc(q)}” →</a>`;
    U.qsa('img[data-thumb]', box).forEach(U.loadThumb);
    box.classList.add('open');
  }
  input.addEventListener('input', suggest);
  input.addEventListener('focus', suggest);
  input.addEventListener('keydown', e => {
    const links = U.qsa('a', box); if (!links.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); hlIdx = (hlIdx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links.forEach((l, i) => l.classList.toggle('hl', i === hlIdx));
    } else if (e.key === 'Enter' && hlIdx >= 0) { e.preventDefault(); links[hlIdx].click(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.hero-search')) box.classList.remove('open'); });
  U.qs('#hero-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim(), to = 'explore.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    if (U.LITE) { location.href = to; return; }
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = to; }, 200);
  });
})();
