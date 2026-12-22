(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('explore');

  const P = new URLSearchParams(location.search);
  const list = k => (P.get(k) || '').split(',').filter(Boolean);
  const S = {
    q: P.get('q') || '', cat: list('cat'), src: list('src'), diff: list('diff'), fmt: list('fmt'),
    price: P.get('price') || 'all', sup: P.get('sup') || 'any', sort: P.get('sort') || 'trend',
    view: U.store.get('cad-view', 'grid'), shown: 24
  };
  const FORMATS = ['STL', '3MF', 'STEP', 'OBJ', 'F3D'];
  const DIFFS = ['Easy', 'Medium', 'Advanced'];

  /* ---------- filter UI ---------- */
  const count = fn => C.MODELS.filter(fn).length;
  function checks(el, key, opts) {
    U.qs(el).innerHTML = opts.map(o => `<label class="check">${o.pre || ''}<input type="checkbox" data-k="${key}" value="${o.v}" ${S[key].includes(o.v) ? 'checked' : ''}><span>${U.esc(o.label)}</span><span class="n">${o.n}</span></label>`).join('');
  }
  function radios(el, key, opts) {
    U.qs(el).innerHTML = opts.map(o => `<label class="check"><input type="radio" name="${key}" data-k="${key}" value="${o.v}" ${S[key] === o.v ? 'checked' : ''}><span>${U.esc(o.label)}</span><span class="n">${o.n}</span></label>`).join('');
  }
  function buildFilters() {
    checks('#f-cat', 'cat', C.CATEGORIES.map(c => ({ v: c.id, label: c.name, n: count(m => m.cat === c.id) })));
    checks('#f-src', 'src', C.SOURCES.map(s => ({ v: s.id, label: s.name, n: count(m => m.source === s.id || m.alsoOn.includes(s.id)) })));
    radios('#f-price', 'price', [{ v: 'all', label: 'Any price', n: C.MODELS.length }, { v: 'free', label: 'Free', n: count(m => !m.price) }, { v: 'paid', label: 'Premium', n: count(m => m.price) }]);
    checks('#f-diff', 'diff', DIFFS.map(d => ({ v: d, label: d, n: count(m => m.difficulty === d) })));
    radios('#f-sup', 'sup', [{ v: 'any', label: 'Any', n: C.MODELS.length }, { v: 'none', label: 'No supports needed', n: count(m => !m.supports) }, { v: 'quick', label: 'Prints in under 2 h', n: count(m => m.hours < 2) }]);
    checks('#f-fmt', 'fmt', FORMATS.map(f => ({ v: f, label: f, n: count(m => m.formats.includes(f)) })));
    U.qsa('#filters input').forEach(inp => inp.addEventListener('change', () => {
      const k = inp.dataset.k;
      if (inp.type === 'radio') S[k] = inp.value;
      else S[k] = U.qsa(`#filters input[data-k="${k}"]:checked`).map(i => i.value);
      S.shown = 24; render();
    }));
  }

  /* ---------- filtering ---------- */
  function results() {
    let r = C.MODELS.filter(m =>
      (!S.cat.length || S.cat.includes(m.cat)) &&
      (!S.src.length || S.src.includes(m.source) || m.alsoOn.some(x => S.src.includes(x))) &&
      (S.price === 'all' || (S.price === 'free' ? !m.price : m.price > 0)) &&
      (!S.diff.length || S.diff.includes(m.difficulty)) &&
      (S.sup === 'any' || (S.sup === 'none' ? !m.supports : m.hours < 2)) &&
      (!S.fmt.length || S.fmt.some(f => m.formats.includes(f))));
    const scored = r.map(m => [m, U.score(m, S.q)]).filter(x => x[1] > 0);
    const key = {
      trend: m => -m.trend, new: m => -Date.parse(m.created), downloads: m => -m.downloads, likes: m => -m.likes,
      rating: m => -m.rating, quick: m => m.hours
    }[S.sort] || (m => -m.trend);
    scored.sort((a, b) => S.q && S.sort === 'trend' ? b[1] - a[1] : key(a[0]) - key(b[0]));
    return scored.map(x => x[0]);
  }

  /* ---------- render ---------- */
  const grid = U.qs('#results');
  function render() {
    const r = results();
    grid.classList.toggle('list', S.view === 'list');
    U.qs('#view-grid').classList.toggle('on', S.view === 'grid');
    U.qs('#view-list').classList.toggle('on', S.view === 'list');
    grid.innerHTML = r.length ? r.slice(0, S.shown).map(U.cardHTML).join('')
      : `<div class="empty" style="grid-column:1/-1"><div class="big grad-text">0 matches</div><p>Nothing in the preview catalogue matches. Try fewer filters, or search the source libraries above.</p><button class="btn btn-ghost" id="empty-clear">Clear filters</button></div>`;
    const ec = U.qs('#empty-clear'); if (ec) ec.addEventListener('click', clearAll);
    U.qs('#more').hidden = r.length <= S.shown;
    U.qs('#result-count').innerHTML = `<b>${r.length}</b> pick${r.length === 1 ? '' : 's'} from the preview catalogue${S.q ? ` for “${U.esc(S.q)}”` : ''}`;
    U.hydrate(grid);
    renderChips(); renderEverywhere(); renderLive(); syncURL();
    const single = S.cat.length === 1 ? C.category(S.cat[0]) : null;
    U.qs('#explore-title').innerHTML = single ? `<span class="grad-text">${U.esc(single.name)}</span>` : S.q ? `Results for <span class="grad-text">“${U.esc(S.q)}”</span>` : 'Explore the <span class="grad-text">catalogue</span>';
    document.title = (single ? single.name : S.q ? `“${S.q}”` : 'Explore models') + ' · CADalogue';
  }
  function renderChips() {
    const chips = [];
    if (S.q) chips.push(['q', S.q, `“${S.q}”`]);
    S.cat.forEach(v => chips.push(['cat', v, C.category(v).name]));
    S.src.forEach(v => chips.push(['src', v, C.source(v).name]));
    if (S.price !== 'all') chips.push(['price', S.price, S.price === 'free' ? 'Free' : 'Premium']);
    S.diff.forEach(v => chips.push(['diff', v, v]));
    if (S.sup !== 'any') chips.push(['sup', S.sup, S.sup === 'none' ? 'No supports' : 'Under 2 h']);
    S.fmt.forEach(v => chips.push(['fmt', v, v]));
    U.qs('#active-filters').innerHTML = chips.map(c => `<button class="chip" data-k="${c[0]}" data-v="${U.esc(c[1])}">${U.esc(c[2])}${U.ICONS.x}</button>`).join('');
    U.qsa('#active-filters .chip').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k, v = b.dataset.v;
      if (k === 'q') { S.q = ''; U.qs('#ex-q').value = ''; }
      else if (k === 'price') S.price = 'all'; else if (k === 'sup') S.sup = 'any';
      else S[k] = S[k].filter(x => x !== v);
      buildFilters(); render();
    }));
  }
  function renderEverywhere() {
    const el = U.qs('#everywhere');
    if (!S.q) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<div class="everywhere-head"><div><h3>Search “${U.esc(S.q)}” on every library</h3><p>Opens each site's own results in a new tab. Live links, no sign-up.</p></div></div>
      <div class="src-links">${C.SOURCES.map(s => `<a class="src-link" style="--h:${s.hue}" href="${C.searchUrl(s, S.q)}" target="_blank" rel="noopener">${U.srcMono(s)}${U.esc(s.name)}${U.ICONS.out}</a>`).join('')}</div>`;
  }
  function syncURL() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    ['cat', 'src', 'diff', 'fmt'].forEach(k => { if (S[k].length) p.set(k, S[k].join(',')); });
    if (S.price !== 'all') p.set('price', S.price);
    if (S.sup !== 'any') p.set('sup', S.sup);
    if (S.sort !== 'trend') p.set('sort', S.sort);
    const qs = p.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) { /* file:// in some browsers */ }
  }
  function clearAll() {
    Object.assign(S, { q: '', cat: [], src: [], diff: [], fmt: [], price: 'all', sup: 'any', shown: 24 });
    U.qs('#ex-q').value = ''; buildFilters(); render();
  }


  /* ---------- live results (Sketchfab's open search API: real models, click goes to the source) ---------- */
  const LIVE = { key: null, items: [], next: null, ctrl: null, cache: new Map(), timer: null };
  const liveEl = U.qs('#live');
  const sf = C.source('sketchfab');
  function liveQuery() {
    if (S.q) return S.q;
    return S.cat.length === 1 ? C.category(S.cat[0]).name : '';
  }
  function liveCard(m, i) {
    const imgs = (m.thumbnails && m.thumbnails.images || []).slice().sort((a, b) => a.width - b.width);
    const img = imgs.find(x => x.width >= 640) || imgs[imgs.length - 1];
    const by = m.user && (m.user.displayName || m.user.username) || 'unknown';
    const lic = m.license && m.license.label ? m.license.label : '';
    return `<article class="card live-card reveal in" style="--c:hsl(${sf.hue} 80% 60%);--d:${Math.min(i, 8) * 0.04}s">
      <div class="card-media">${img ? `<img src="${U.esc(img.url)}" alt="${U.esc(m.name)}" loading="lazy" class="loaded">` : ''}</div>
      <div class="card-top"><span class="price-pill free">FREE</span></div>
      <div class="card-body">
        <div class="card-meta"><span class="src-badge">${U.srcMono(sf)}Sketchfab</span>${lic ? `<span class="lic">${U.esc(lic)}</span>` : ''}</div>
        <h3>${U.esc(m.name)}</h3>
        <div class="card-meta"><span>@${U.esc(by)}</span><span class="stats-inline"><span>${U.ICONS.heart}${U.fmt(m.likeCount || 0)}</span><span class="out-hint">Open ${U.ICONS.out}</span></span></div>
      </div>
      <a class="card-link" href="${U.esc(m.viewerUrl)}" target="_blank" rel="noopener" data-live="1" aria-label="${U.esc(m.name)} on Sketchfab (opens in a new tab)"></a>
    </article>`;
  }
  function paintLive(state) {
    const q = LIVE.key;
    const head = `<div class="live-head"><div><span class="live-dot"></span><h3>Real models for “${U.esc(q)}”</h3>
      <p>Live from Sketchfab: downloadable models, straight from the source. Click one to open it there. More libraries are coming as they open access.</p></div></div>`;
    if (state === 'loading') { liveEl.innerHTML = head + `<div class="grid live-grid">${'<div class="card live-skel"><div class="card-media"><div class="skeleton"></div></div><div class="card-body"><div class="skeleton" style="height:14px;border-radius:6px"></div></div></div>'.repeat(4)}</div>`; return; }
    if (state === 'error') { liveEl.innerHTML = head + `<p class="muted live-msg">Live results couldn't load just now. The library links above still search everything.</p>`; return; }
    if (!LIVE.items.length) { liveEl.innerHTML = head + `<p class="muted live-msg">No downloadable Sketchfab models for this search. Try the library links above.</p>`; return; }
    liveEl.innerHTML = head + `<div class="grid live-grid">${LIVE.items.map(liveCard).join('')}</div>` +
      (LIVE.next ? `<div class="center" style="margin-top:18px"><button class="btn btn-ghost btn-sm" id="live-more">More from Sketchfab</button></div>` : '');
    U.hydrate(liveEl);
    const more = U.qs('#live-more'); if (more) more.addEventListener('click', () => loadLive(LIVE.next, true));
    U.qsa('#live a[data-live]').forEach(a => a.addEventListener('click', () => U.track('outbound_source', { source: 'sketchfab', from: 'live', q: q.toLowerCase().slice(0, 60) })));
  }
  async function loadLive(url, append) {
    if (LIVE.ctrl) LIVE.ctrl.abort();
    const ctrl = LIVE.ctrl = new AbortController();
    if (!append) paintLive('loading');
    try {
      let data = LIVE.cache.get(url);
      if (!data) {
        const r = await fetch(url, { signal: ctrl.signal });
        if (!r.ok) throw new Error(r.status);
        data = await r.json(); LIVE.cache.set(url, data);
      }
      if (ctrl !== LIVE.ctrl) return;
      LIVE.items = append ? LIVE.items.concat(data.results || []) : (data.results || []);
      LIVE.next = data.next || null;
      paintLive();
    } catch (e) { if (e.name !== 'AbortError') paintLive('error'); }
  }
  function renderLive() {
    const q = liveQuery();
    if (!q) { liveEl.hidden = true; LIVE.key = null; if (LIVE.ctrl) LIVE.ctrl.abort(); return; }
    liveEl.hidden = false;
    if (q === LIVE.key) return;
    LIVE.key = q; clearTimeout(LIVE.timer);
    paintLive('loading');
    LIVE.timer = setTimeout(() => loadLive('https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=12&q=' + encodeURIComponent(q)), 350);
  }

  /* ---------- wire up ---------- */
  const qIn = U.qs('#ex-q'); qIn.value = S.q;
  let t, tt;
  const trackSearch = from => { clearTimeout(tt); if (S.q) tt = setTimeout(() => U.track('search', { q: S.q.toLowerCase().slice(0, 60), results: results().length, from }), from === 'url' ? 0 : 1200); };
  qIn.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.q = qIn.value.trim(); S.shown = 24; render(); trackSearch('explore'); }, 140); });
  U.qs('#ex-form').addEventListener('submit', e => { e.preventDefault(); S.q = qIn.value.trim(); render(); });
  const sort = U.qs('#ex-sort'); sort.value = S.sort;
  sort.addEventListener('change', () => { S.sort = sort.value; render(); });
  U.qs('#view-grid').addEventListener('click', () => { S.view = 'grid'; U.store.set('cad-view', 'grid'); render(); });
  U.qs('#view-list').addEventListener('click', () => { S.view = 'list'; U.store.set('cad-view', 'list'); render(); });
  U.qs('#more').addEventListener('click', () => { S.shown += 24; render(); });
  U.qs('#clear-filters').addEventListener('click', clearAll);
  U.qs('#filters-toggle').addEventListener('click', () => { U.qs('#filters').classList.add('open'); U.qs('#scrim').classList.add('on'); });

  buildFilters();
  render();
  trackSearch('url');
})();
