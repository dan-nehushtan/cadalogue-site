(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('home');

  // marquee (duplicated for a seamless loop)
  const items = C.SOURCES.map(s => `<a class="marquee-item" href="${s.url}" target="_blank" rel="noopener">${U.srcMono(s)}${U.esc(s.name)}</a>`).join('');
  U.qs('#marquee').innerHTML = items + items;

  // categories
  U.qs('#cat-grid').innerHTML = C.CATEGORIES.map((c, i) => `<a class="cat-tile reveal" href="explore.html?cat=${c.id}" style="--h:${c.hue};--d:${i * 0.04}s">
      <span class="ic">${U.ICONS[c.icon]}</span><div><h3>${U.esc(c.name)}</h3><span>Live results</span></div></a>`).join('');

  // today's picks: real models, chosen fresh each day by the Worker (/api/featured)
  const rail = U.qs('#picks'), fresh = U.qs('#topic-day');
  rail.innerHTML = U.skeletons(5); fresh.innerHTML = U.skeletons(4);
  U.api.featured().then(d => {
    rail.innerHTML = d.picks.map((m, i) => U.liveCard(m, i, 'home-picks')).join('');
    fresh.innerHTML = d.topicItems.map((m, i) => U.liveCard(m, i, 'home-topic')).join('');
    U.qs('#topic-day-name').textContent = d.topic.name;
    const link = U.qs('#topic-day-link'); link.href = '/s/' + d.topic.slug; link.hidden = false;
    U.hydrate();
  }).catch(() => { U.qsa('.live-home').forEach(el => { el.hidden = true; }); });
  U.qs('#rail-prev').addEventListener('click', () => rail.scrollBy({ left: -rail.clientWidth * 0.8, behavior: 'smooth' }));
  U.qs('#rail-next').addEventListener('click', () => rail.scrollBy({ left: rail.clientWidth * 0.8, behavior: 'smooth' }));

  // how-it-works visuals
  U.qs('#viz-merge').innerHTML = C.SOURCES.slice(0, 5).map(s => U.srcMono(s, 'lg')).join('');
  U.qs('#viz-layers').innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="width:${70 - Math.abs(4 - i) * 6}px;animation-delay:${i * 0.28}s"></i>`).join('');

  // collections
  U.qs('#coll-grid').innerHTML = C.COLLECTIONS.slice(0, 4).map((c, i) => U.collCardHTML(c, i === 0, i)).join('');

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
      setTimeout(() => { el.innerHTML = `<a href="model.html?id=${m.id}">${U.esc(m.title)}</a> <span class="muted">· demo</span>`; el.style.transition = 'opacity .4s'; el.style.opacity = 1; }, 150);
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
    hlIdx = -1;
    box.innerHTML = `<a class="s-all" href="explore.html?q=${encodeURIComponent(q)}">Find real “${U.esc(q)}” models →</a>`
      + U.topics(q, 5).map(t => `<a href="/s/${t.slug}"><div><div class="s-title">${U.esc(t.name)}</div><div class="s-meta">Topic · models and a print tip</div></div></a>`).join('');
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
