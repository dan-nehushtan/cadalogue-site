(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('collections');

  const c = C.collection(new URLSearchParams(location.search).get('c'));
  const head = U.qs('#coll-head'), body = U.qs('#coll-body');

  if (c) {
    const models = c.models.map(C.model).filter(Boolean);
    const free = models.filter(m => !m.price).length;
    const hours = models.reduce((a, m) => a + m.hours, 0);
    document.title = `${c.title} · CADalogue`;
    head.innerHTML = `
      <div class="crumbs reveal"><a href="index.html">Home</a><span>/</span><a href="collections.html">Collections</a><span>/</span><span>${U.esc(c.title)}</span></div>
      <h1 class="reveal" style="background:linear-gradient(120deg,hsl(${c.hues[0]} 90% 62%),hsl(${c.hues[1]} 85% 66%));-webkit-background-clip:text;background-clip:text;color:transparent">${U.esc(c.title)}</h1>
      <p class="lead reveal">${U.esc(c.blurb)}</p>
      <div class="reveal" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px">
        <span class="chip">${models.length} models</span><span class="chip">${free} free</span><span class="chip">${Math.round(hours)} h total print time</span>
      </div>`;
    body.innerHTML = `<div class="grid">${models.map(U.cardHTML).join('')}</div>
      <div class="section-head" style="margin-top:90px"><div><span class="eyebrow reveal">Keep going</span><h2 class="reveal">Other collections</h2></div></div>
      <div class="coll-grid">${C.COLLECTIONS.filter(x => x.id !== c.id).slice(0, 3).map((x, i) => U.collCardHTML(x, false, i)).join('')}</div>`;
  } else {
    head.innerHTML = `
      <div class="crumbs reveal"><a href="index.html">Home</a><span>/</span><span>Collections</span></div>
      <h1 class="reveal">Collections, <span class="grad-text">hand-picked.</span></h1>
      <p class="lead reveal">Shortlists for the jobs makers actually do: dialling in a new printer, tidying a desk, building a game night.</p>`;
    body.innerHTML = `<div class="coll-grid">${C.COLLECTIONS.map((x, i) => U.collCardHTML(x, i === 0 || i === 4, i)).join('')}</div>`;
  }
  U.hydrate();
})();
