(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('collections');

  const c = C.collection(new URLSearchParams(location.search).get('c'));
  const head = U.qs('#coll-head'), body = U.qs('#coll-body');

  if (c) {
    const topics = c.topics.map(C.topic).filter(Boolean);
    document.title = `${c.title} · CADalogue`;
    head.innerHTML = `
      <div class="crumbs reveal"><a href="index.html">Home</a><span>/</span><a href="collections.html">Collections</a><span>/</span><span>${U.esc(c.title)}</span></div>
      <h1 class="reveal" style="background:linear-gradient(120deg,hsl(${c.hues[0]} 90% 62%),hsl(${c.hues[1]} 85% 66%));-webkit-background-clip:text;background-clip:text;color:transparent">${U.esc(c.title)}</h1>
      <p class="lead reveal">${U.esc(c.blurb)}</p>
      <div class="topic-chips reveal" style="margin-top:22px">${topics.map(t => `<a class="chip" href="#${t.slug}">${U.esc(t.name)}</a>`).join('')}</div>`;
    body.innerHTML = topics.map(t => `<section class="coll-topic" id="${t.slug}"><div class="topic-bar"><h2>${U.esc(t.name)}</h2><a class="link-arrow" href="/s/${t.slug}">All of them, and a print tip ${U.ICONS.arrow}</a></div>
      <div class="grid" data-q="${U.esc(t.q)}">${U.skeletons(4)}</div></section>`).join('') + `
      <div class="section-head" style="margin-top:90px"><div><span class="eyebrow reveal">Keep going</span><h2 class="reveal">Other collections</h2></div></div>
      <div class="coll-grid">${C.COLLECTIONS.filter(x => x.id !== c.id).slice(0, 3).map((x, i) => U.collCardHTML(x, false, i)).join('')}</div>`;
  } else {
    head.innerHTML = `
      <div class="crumbs reveal"><a href="index.html">Home</a><span>/</span><span>Collections</span></div>
      <h1 class="reveal">Collections, <span class="grad-text">by project.</span></h1>
      <p class="lead reveal">Shortlists for the jobs makers actually do: dialling in a new printer, tidying a desk, building a game night.</p>`;
    body.innerHTML = `<div class="coll-grid">${C.COLLECTIONS.map((x, i) => U.collCardHTML(x, i === 0 || i === 4, i)).join('')}</div>`;
  }
  U.hydrate();

  // each topic loads its real models as you scroll to it
  const load = async box => {
    try {
      const d = await U.api.search(box.dataset.q, 1), items = (d.results || []).filter(m => m.thumb).slice(0, 4);
      if (!items.length) throw new Error('empty');
      box.innerHTML = items.map((m, i) => U.liveCard(m, i, 'collection')).join(''); U.hydrate(box);
    } catch (e) { box.innerHTML = '<p class="muted" style="grid-column:1/-1">These couldn’t load just now. The link above still works.</p>'; }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }), { rootMargin: '400px' });
  U.qsa('[data-q]', body).forEach(b => io.observe(b));
})();
