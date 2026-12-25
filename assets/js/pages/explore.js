/* Explore: real models from the libraries, live through /api/search (see U.api in ui.js).
 * Library, price and sort work on the results loaded so far; "More results" loads the next page. */
(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('explore');

  const LIVE = C.SOURCES.filter(s => s.live);
  const P = new URLSearchParams(location.search);
  const S = {
    q: (P.get('q') || '').trim(), cat: C.category((P.get('cat') || '').split(',')[0]) ? P.get('cat').split(',')[0] : '',
    src: (P.get('src') || '').split(',').filter(id => LIVE.some(s => s.id === id)),
    price: ['free', 'paid'].includes(P.get('price')) ? P.get('price') : 'all',
    sort: P.get('sort') === 'likes' ? 'likes' : 'best', view: U.store.get('cad-view', 'grid')
  };
  if (S.q) S.cat = '';
  const R = { key: null, items: [], page: 1, more: false, names: [], state: 'loading', ctrl: null, cache: new Map() };
  const grid = U.qs('#results'), head = U.qs('#live-head'), more = U.qs('#more'), qIn = U.qs('#ex-q');
  const query = () => S.q || (S.cat ? C.category(S.cat).q : '');

  /* ---------- filters ---------- */
  const option = (type, name, v, label, on) => `<label class="check"><input type="${type}" name="${name}" value="${v}" ${on ? 'checked' : ''}><span>${U.esc(label)}</span></label>`;
  function buildFilters() {
    U.qs('#f-cat').innerHTML = option('radio', 'cat', '', S.q ? 'Your search' : 'Today’s picks', !S.cat) + C.CATEGORIES.map(c => option('radio', 'cat', c.id, c.name, S.cat === c.id)).join('');
    U.qs('#f-src').innerHTML = LIVE.map(s => option('checkbox', 'src', s.id, s.name, S.src.includes(s.id))).join('');
    U.qs('#f-price').innerHTML = [['all', 'Any price'], ['free', 'Free'], ['paid', 'Paid']].map(([v, l]) => option('radio', 'price', v, l, S.price === v)).join('');
  }
  U.qs('#filters').addEventListener('change', e => {
    const n = e.target.name;
    if (n === 'cat') { S.cat = e.target.value; if (S.cat) { S.q = ''; qIn.value = ''; } buildFilters(); return load(); }
    if (n === 'src') S.src = U.qsa('#filters input[name=src]:checked').map(i => i.value);
    if (n === 'price') S.price = e.target.value;
    paint();
  });

  /* ---------- results ---------- */
  function shown() {
    const r = R.items.filter(m => (!S.src.length || S.src.includes(m.source)) && (S.price === 'all' || (S.price === 'free') === !m.price));
    return S.sort === 'likes' ? r.slice().sort((a, b) => b.likes - a.likes) : r;
  }
  function paint() {
    const q = query(), r = shown(), cat = S.cat && C.category(S.cat);
    const title = cat ? cat.name : S.q ? `“${S.q}”` : 'Today’s picks';
    grid.classList.toggle('list', S.view === 'list');
    U.qs('#view-grid').classList.toggle('on', S.view === 'grid');
    U.qs('#view-list').classList.toggle('on', S.view === 'list');
    U.qs('#explore-title').innerHTML = cat ? `<span class="grad-text">${U.esc(cat.name)}</span>` : S.q ? `Results for <span class="grad-text">“${U.esc(S.q)}”</span>` : 'Explore <span class="grad-text">real models</span>';
    document.title = (q ? title : 'Explore models') + ' · CADalogue';
    const names = R.names.join(', ').replace(/, ([^,]*)$/, ' and $1');
    head.innerHTML = R.state === 'ok' && r.length ? `<h3>${r.length} model${r.length === 1 ? '' : 's'}${R.more ? ' so far' : ''}</h3><p><span class="live-dot"></span>${q ? 'Live' : 'Chosen fresh today'} from ${U.esc(names)}</p>` : '';
    if (R.state === 'loading') grid.innerHTML = U.skeletons(8);
    else if (r.length) { grid.innerHTML = r.map((m, i) => U.liveCard(m, i, S.q ? 'search' : cat ? 'category' : 'explore')).join(''); U.hydrate(grid); }
    else grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big grad-text">${R.state === 'error' ? 'Hmm' : '0 matches'}</div><p>${R.state === 'error' ? 'Live results couldn’t load just now. Please try again in a minute.' : R.items.length ? 'None of the models loaded so far match those filters.' : 'Nothing found. Try a simpler word, or one of the libraries below.'}</p>${R.items.length ? '<button class="btn btn-ghost" id="empty-clear">Clear filters</button>' : ''}</div>`;
    const ec = U.qs('#empty-clear'); if (ec) ec.addEventListener('click', () => { S.src = []; S.price = 'all'; buildFilters(); paint(); });
    more.hidden = R.state !== 'ok' || !R.more; more.disabled = false; more.textContent = 'More results';
    U.qs('#filters-done').textContent = R.state === 'ok' ? `Show ${r.length} result${r.length === 1 ? '' : 's'}` : 'Show results';
    chips(); everywhere(q); syncURL();
  }
  function chips() {
    const list = [];
    if (S.q) list.push(['q', '', `“${S.q}”`]);
    if (S.cat) list.push(['cat', '', C.category(S.cat).name]);
    S.src.forEach(v => list.push(['src', v, C.source(v).name]));
    if (S.price !== 'all') list.push(['price', '', S.price === 'free' ? 'Free' : 'Paid']);
    const box = U.qs('#active-filters');
    box.innerHTML = list.map(c => `<button class="chip" data-k="${c[0]}" data-v="${c[1]}">${U.esc(c[2])}${U.ICONS.x}</button>`).join('');
    U.qsa('.chip', box).forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'src') S.src = S.src.filter(x => x !== b.dataset.v); else if (k === 'price') S.price = 'all'; else { S[k] = ''; if (k === 'q') qIn.value = ''; }
      buildFilters(); k === 'q' || k === 'cat' ? load() : paint();
    }));
  }
  function everywhere(q) {
    const el = U.qs('#everywhere'); el.hidden = !q; if (!q) return;
    el.innerHTML = `<div class="everywhere-head"><div><h3>Search “${U.esc(q)}” on every library</h3><p>Opens that site's own results in a new tab.</p></div></div>
      <div class="src-links">${C.SOURCES.map(s => `<a class="src-link" style="--h:${s.hue}" href="${C.searchUrl(s, q)}" target="_blank" rel="noopener" data-from="everywhere">${U.srcMono(s)}${U.esc(s.name)}${U.ICONS.out}</a>`).join('')}</div>`;
  }
  function syncURL() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q); if (S.cat) p.set('cat', S.cat); if (S.src.length) p.set('src', S.src.join(','));
    if (S.price !== 'all') p.set('price', S.price); if (S.sort !== 'best') p.set('sort', S.sort);
    const qs = p.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) { /* file:// in some browsers */ }
  }
  async function load(page) {
    const q = query(), key = q.toLowerCase(), first = !page;
    page = page || 1;
    if (R.ctrl) R.ctrl.abort();
    const ctrl = R.ctrl = new AbortController();
    if (first) { Object.assign(R, { key, items: [], more: false, names: [], state: 'loading' }); paint(); }
    try {
      let d = R.cache.get(key + '|' + page);
      if (!d) {
        if (q) d = await U.api.search(q, page, ctrl.signal);
        else { const f = await U.api.featured(); d = { results: f.picks.concat(f.topicItems), more: false }; }
        R.cache.set(key + '|' + page, d);
      }
      if (ctrl !== R.ctrl) return;
      const seen = new Set(R.items.map(m => m.url));
      R.items = R.items.concat((d.results || []).filter(m => !seen.has(m.url) && seen.add(m.url)));
      R.names = [...new Set(R.items.map(m => (C.source(m.source) || { name: m.source }).name))];
      Object.assign(R, { page, more: !!d.more, state: 'ok' });
    } catch (e) { if (e.name === 'AbortError' || ctrl !== R.ctrl) return; if (first) R.state = 'error'; else U.toast('Couldn’t load more just now', 'x'); }
    paint();
    if (first && S.q) trackSearch();
  }
  let tt;
  function trackSearch() { clearTimeout(tt); const q = S.q.toLowerCase().slice(0, 60), n = R.items.length; tt = setTimeout(() => U.track('search', { q, results: n }), 1200); }

  /* ---------- wire up ---------- */
  qIn.value = S.q;
  let t;
  const typed = () => { const q = qIn.value.trim(); if (q === S.q) return; S.q = q; if (q) S.cat = ''; buildFilters(); load(); };
  qIn.addEventListener('input', () => { clearTimeout(t); t = setTimeout(typed, 450); });
  U.qs('#ex-form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(t); typed(); qIn.blur(); });
  const sort = U.qs('#ex-sort'); sort.value = S.sort;
  sort.addEventListener('change', () => { S.sort = sort.value; paint(); });
  ['grid', 'list'].forEach(v => U.qs('#view-' + v).addEventListener('click', () => { S.view = v; U.store.set('cad-view', v); paint(); }));
  more.addEventListener('click', () => { more.disabled = true; more.textContent = 'Loading…'; load(R.page + 1); });
  U.qs('#clear-filters').addEventListener('click', () => { Object.assign(S, { q: '', cat: '', src: [], price: 'all' }); qIn.value = ''; buildFilters(); load(); });
  U.qs('#filters-toggle').addEventListener('click', () => { U.qs('#filters').classList.add('open'); U.qs('#scrim').classList.add('on'); });
  U.qs('#filters-done').addEventListener('click', () => U.closeOverlays());

  buildFilters();
  load();
})();
