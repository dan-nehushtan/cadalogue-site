/* CADalogue shared UI: shell (header/footer), theme, saved models, cards,
 * command palette, reveal animations and page transitions. Exposes window.UI.
 */
(function () {
  'use strict';
  const C = window.CATALOG;

  /* ---------- site config ---------- */
  const CONFIG = {
    // Web3Forms access key (free, from web3forms.com). Messages go to the CADalogue inbox; the address never appears on the site.
    formKey: '8480f51b-a343-4d0b-bc2c-36c628db44cf',
    instagram: 'https://www.instagram.com/cadalogue3d/',
    tiktok: 'https://www.tiktok.com/@cadalogue',
    // Cookieless analytics (Umami Cloud). Paste the Website ID from cloud.umami.is to switch it on.
    umamiWebsiteId: '59e14e26-829e-46c8-9ca5-0bad2254e75f',
    umamiSrc: 'https://cloud.umami.is/script.js'
  };
  /* Count people, not bots: a visit is only sent after a real touch, click, key, wheel or mouse move.
     Scanners load the page and leave without any of those. Once someone has done it, their other pages
     in the same tab count straight away. Not in local previews or frames. */
  let human = false;
  const HUMAN = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'];
  if (CONFIG.umamiWebsiteId && !navigator.webdriver && window.self === window.top && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.protocol !== 'file:') {
    let ready = false, counted = false;
    const send = () => {
      if (!ready || !human || counted) return;
      counted = true;
      try { window.umami.track(); } catch (e) { /* blocked */ }
      pending.splice(0).forEach(e => track(e[0], e[1]));
    };
    const onHuman = e => {
      if (e && !e.isTrusted) return;
      human = true;
      HUMAN.forEach(t => removeEventListener(t, onHuman, true));
      try { sessionStorage.setItem('cad-human', '1'); } catch (err) { /* storage unavailable */ }
      send();
    };
    try { human = sessionStorage.getItem('cad-human') === '1'; } catch (e) { /* storage unavailable */ }
    if (!human) HUMAN.forEach(t => addEventListener(t, onHuman, { capture: true, passive: true }));
    const sc = document.createElement('script');
    sc.defer = true; sc.src = CONFIG.umamiSrc; sc.dataset.websiteId = CONFIG.umamiWebsiteId; sc.dataset.autoTrack = 'false';
    sc.onload = () => { ready = !!window.umami; send(); };
    document.head.appendChild(sc);
  }
  const pending = [];
  /** Send a custom analytics event (no-op until analytics is configured). */
  function track(name, data) {
    try { if (window.umami && human) window.umami.track(name, data); else if (CONFIG.umamiWebsiteId) pending.push([name, data]); } catch (e) { /* ignore */ }
  }

  const s = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${d}</svg>`;
  const ICONS = {
    search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    heart: s('<path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z"/>'),
    download: s('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>'),
    star: s('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'),
    arrow: s('<path d="M5 12h14m-6-6 6 6-6 6"/>'),
    out: s('<path d="M7 17 17 7M8 7h9v9"/>'),
    sun: s('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: s('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>'),
    menu: s('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    x: s('<path d="M6 6l12 12M18 6 6 18"/>'),
    grid: s('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    list: s('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
    filter: s('<path d="M4 5h16l-6 8v5l-4 2v-7Z"/>'),
    cube: s('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
    layers: s('<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>'),
    play: s('<path d="M7 4.5v15l12-7.5Z"/>'),
    rotate: s('<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>'),
    sparkle: s('<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6"/>'),
    home: s('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4Z"/>'),
    wrench: s('<path d="M14.7 6.3a4 4 0 0 0 5 5L14 17l-4 4-3-3 4-4 5.7-5.7a4 4 0 0 0-5-5l2.3 2.3-1.4 1.4Z"/>'),
    desk: s('<path d="M3 8h18M5 8v11m14-11v11M9 8v5h6V8"/>'),
    gear: s('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M2 12h3m14 0h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'),
    printer: s('<path d="M5 3h14v18H5zM5 8h14M9 13h6l-3 4Z"/>'),
    dice: s('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/>'),
    rocket: s('<path d="M12 2c3 2.5 4.5 6 4.5 10l-2 4h-5l-2-4C7.5 8 9 4.5 12 2Z"/><path d="M9.5 16 7 19l1 2 2.5-2M14.5 16 17 19l-1 2-2.5-2"/><circle cx="12" cy="10" r="1.6"/>'),
    leaf: s('<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Zm0 0 7-7"/>'),
    chip: s('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>'),
    clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    command: s('<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z"/>'),
    share: s('<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>'),
    hand: s('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L3.8 15a1.5 1.5 0 0 1 2.4-1.8L8 15"/>'),
    bookmark: s('<path d="M6 3h12v18l-6-4-6 4Z"/>'),
    trash: s('<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    compass: s('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>'),
    globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>')
  };

  const esc = str => String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
  const qs = (sel, root) => (root || document).querySelector(sel);
  const qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const b = qs('#theme-btn'); if (b) b.innerHTML = t === 'light' ? ICONS.moon : ICONS.sun;
    window.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }
  const initialTheme = store.get('cad-theme', null) || 'dark';
  document.documentElement.dataset.theme = initialTheme;
  function toggleTheme() { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; store.set('cad-theme', t); applyTheme(t); }

  /* ---------- saved: real models, kept only in this browser ---------- */
  let saved = store.get('cad-shelf', []).filter(x => x && /^https:\/\//.test(x.url));
  const isSaved = url => saved.some(x => x.url === url);
  /** The model shown on a live card, read back from the page. */
  function cardItem(btn) {
    const card = btn.closest('.card'), link = qs('.card-link', card), img = qs('.card-media img', card), price = qs('.price-pill:not(.free)', card);
    return { url: link.href, name: qs('h3', card).textContent, source: link.dataset.source, thumb: img ? img.src : '', price: price ? price.textContent : '' };
  }
  function toggleSave(url, item) {
    const on = !isSaved(url);
    if (on && !item) return false;
    track(on ? 'save' : 'unsave', { source: (item || saved.find(x => x.url === url)).source });
    saved = on ? [item].concat(saved).slice(0, 200) : saved.filter(x => x.url !== url);
    store.set('cad-shelf', saved);
    updateBadge(true);
    toast(on ? 'Saved to your shelf' : 'Removed from your shelf', on ? 'heart' : 'x');
    qsa('[data-save]').forEach(b => { if (b.dataset.save === url) b.classList.toggle('on', on); });
    renderDrawer();
    return on;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); toggleSave(b.dataset.save, cardItem(b));
  });
  function updateBadge(pop) {
    const b = qs('#saved-badge'); if (!b) return;
    b.textContent = saved.length; b.classList.toggle('on', saved.length > 0);
    if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }

  /* ---------- toasts ---------- */
  function toast(msg, icon) {
    const box = qs('.toasts'); if (!box) return;
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = (ICONS[icon] || ICONS.check) + esc(msg);
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2200);
  }

  /* ---------- suggestions: topics and categories that match what's typed ---------- */
  function topics(q, limit) {
    const terms = (q || '').toLowerCase().replace(/organizer/g, 'organiser').split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return C.TOPICS.filter(t => { const n = t.name.toLowerCase(); return terms.every(w => n.split(/\s+/).some(x => x.startsWith(w) || (w.length > 3 && w.startsWith(x)))); }).slice(0, limit || 6);
  }

  /* ---------- live models from the libraries ----------
     /api/... is the Cloudflare Worker. Where there isn't one (local preview, static copy) fall back
     to Sketchfab's open API, which gives results in the same shape. */
  const api = {
    worker: true,
    async get(path, signal) {
      if (!api.worker) return null;
      try {
        const r = await fetch(path, { signal }), isJson = (r.headers.get('content-type') || '').includes('json');
        if (r.ok && isJson) return await r.json();
        if (!isJson) api.worker = false;
      } catch (e) { if (e.name === 'AbortError') throw e; }
      return null;
    },
    async search(q, page, signal) {
      return await api.get(`/api/search?q=${encodeURIComponent(q)}&page=${page || 1}`, signal) || api.sketchfab(q, page || 1, signal);
    },
    /** Today's picks: { topic, topicItems, picks } */
    async featured() {
      const d = await api.get('/api/featured');
      if (d && d.picks && d.picks.length) return d;
      const t = C.topic('planter'), r = (await api.search(t.q, 1)).results;
      return { topic: t, topicItems: r.slice(0, 8), picks: r.slice(8, 20) };
    },
    async sketchfab(q, page, signal) {
      const r = await fetch(`https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=12&cursor=${(page - 1) * 12}&q=${encodeURIComponent(q)}`, { signal });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      const results = (d.results || []).map(m => {
        const imgs = (m.thumbnails && m.thumbnails.images || []).slice().sort((a, b) => a.width - b.width);
        const img = imgs.find(x => x.width >= 640) || imgs[imgs.length - 1];
        return { source: 'sketchfab', name: m.name, url: m.viewerUrl, thumb: img ? img.url : '', creator: m.user && (m.user.displayName || m.user.username) || '', likes: m.likeCount || 0, license: m.license && m.license.label || '', price: null };
      });
      return { more: !!d.next, sources: { sketchfab: { ok: true } }, results };
    }
  };
  const money = p => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: p.currency || 'GBP', maximumFractionDigits: 2 }).format(p.amount); } catch (e) { return 'Paid'; } };
  /** A real model: links to its page on the library it came from. from = where it was shown (analytics). */
  function liveCard(m, i, from) {
    const src = C.source(m.source) || { name: m.source, hue: 200, mono: '?' };
    return `<article class="card live-card reveal" style="--c:hsl(${src.hue} 80% 60%);--d:${Math.min(i || 0, 8) * 0.04}s">
      <div class="card-media">${m.thumb ? `<img src="${esc(m.thumb)}" alt="${esc(m.name)}" loading="lazy" decoding="async" class="loaded" referrerpolicy="no-referrer">` : ''}</div>
      <div class="card-top">${m.price ? `<span class="price-pill">${esc(money(m.price))}</span>` : '<span class="price-pill free">FREE</span>'}
        <button class="save-btn ${isSaved(m.url) ? 'on' : ''}" data-save="${esc(m.url)}" aria-label="Save ${esc(m.name)}">${ICONS.heart}</button></div>
      <div class="card-body">
        <div class="card-meta"><span class="src-badge">${srcMono(src)}${esc(src.name)}</span>${m.license ? `<span class="lic">${esc(m.license)}</span>` : ''}</div>
        <h3>${esc(m.name)}</h3>
        <div class="card-meta"><span>${m.creator ? '@' + esc(m.creator) : ''}</span><span class="stats-inline"><span>${ICONS.heart}${fmt(m.likes || 0)}</span><span class="out-hint">Open ${ICONS.out}</span></span></div>
      </div>
      <a class="card-link" href="${esc(m.url)}" target="_blank" rel="noopener" data-source="${esc(m.source)}" data-from="${esc(from || '')}" aria-label="${esc(m.name)} on ${esc(src.name)} (opens in a new tab)"></a>
    </article>`;
  }
  const skeletons = n => '<div class="card live-skel"><div class="card-media"><div class="skeleton"></div></div><div class="card-body"><div class="skeleton" style="height:14px;border-radius:6px"></div></div></div>'.repeat(n);

  /* ---------- cards ---------- */
  function srcMono(src, cls) { return `<span class="src-mono ${cls || ''}" style="--h:${src.hue}" title="${esc(src.name)}">${src.mono}</span>`; }
  /** A demo shape for the 3D viewer: clearly labelled, no creator or stats. */
  function demoCard(m, i) {
    return `<article class="card demo-card reveal" style="--c:${m.color};--d:${Math.min(i || 0, 8) * 0.05}s">
      <div class="card-media"><div class="skeleton"></div><img alt="Demo shape: ${esc(m.title)}" data-thumb="${m.id}"></div>
      <div class="card-top"><span class="price-pill">DEMO</span></div>
      <div class="card-body"><h3>${esc(m.title)}</h3></div>
      <a class="card-link" href="model.html?id=${m.id}" aria-label="Try ${esc(m.title)} in the 3D viewer"></a>
    </article>`;
  }
  function collCardHTML(c, big, i) {
    return `<a class="coll-card reveal ${big ? 'big' : ''}" href="collections.html?c=${c.id}" style="--h1:${c.hues[0]};--h2:${c.hues[1]};--d:${(i || 0) * 0.08}s">
      <div class="bg"></div>
      <div class="thumbs">${c.art.map(id => `<img data-thumb="${id}" alt="">`).join('')}</div>
      <span class="count">${c.topics.length} topics</span>
      <h3>${esc(c.title)}</h3><p>${esc(c.blurb)}</p>
    </a>`;
  }
  const thumbIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { thumbIO.unobserve(e.target); loadThumb(e.target); } });
  }, { rootMargin: '300px' }) : null;
  function loadThumb(img) {
    const m = C.model(img.dataset.thumb); if (!m) return;
    const done = () => { img.classList.add('loaded'); const sk = img.parentNode.querySelector('.skeleton'); if (sk) sk.remove(); };
    // ready-made pictures (tools/make_thumbs.py), so cards don't need the 3D engine
    img.onload = done;
    img.onerror = () => { const sk = img.parentNode && img.parentNode.querySelector('.skeleton'); if (sk) sk.remove(); img.replaceWith(fallbackArt(m)); };
    img.decoding = 'async'; img.src = `assets/thumbs/${m.id}.webp`;
  }

  /* ---------- phones and small tablets: lighter effects ---------- */
  const TOUCH = matchMedia('(hover: none), (pointer: coarse)').matches;
  const LITE = TOUCH || matchMedia('(max-width: 960px)').matches;

  /* ---------- 3D engine, loaded only by pages that show a live model ---------- */
  let engine = null;
  function script(src) {
    return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(el); });
  }
  /** Resolves to window.CAD3D, or null if 3D isn't available. */
  function load3D() {
    if (!engine) engine = script('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js').then(() => script('assets/js/shapes.js')).then(() => window.CAD3D || null).catch(e => { console.error(e); return null; });
    return engine;
  }
  function fallbackArt(m) {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;inset:0;display:grid;place-items:center;color:${m.color}`;
    d.innerHTML = ICONS[C.category(m.cat).icon].replace('<svg', '<svg width="64" height="64"');
    return d;
  }
  function hydrate(root) {
    root = root || document;
    qsa('img[data-thumb]:not([data-hyd])', root).forEach(img => { img.dataset.hyd = 1; thumbIO ? thumbIO.observe(img) : loadThumb(img); });
    qsa('.card:not([data-hyd])', root).forEach(card => {
      card.dataset.hyd = 1;
      const save = qs('.save-btn', card); if (save) save.classList.toggle('on', isSaved(save.dataset.save));
      if (matchMedia('(hover: hover)').matches) {
        card.addEventListener('pointermove', e => {
          const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
          card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 8}deg) translateY(-4px)`;
        });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
      }
    });
    if (!TOUCH) qsa('.cat-tile:not([data-hyd]), .src-card:not([data-hyd])', root).forEach(t => {
      t.dataset.hyd = 1;
      t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); t.style.setProperty('--mx', e.clientX - r.left + 'px'); t.style.setProperty('--my', e.clientY - r.top + 'px'); });
    });
    reveal(root);
  }

  /* ---------- reveal + counters ---------- */
  const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      revealIO.unobserve(e.target); e.target.classList.add('in');
      if (e.target.dataset.count !== undefined) countUp(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  function reveal(root) {
    qsa('.reveal:not(.in), .reveal-scale:not(.in), [data-count], .meter', root || document).forEach(el => {
      if (el.dataset.rev) return; el.dataset.rev = 1;
      revealIO ? revealIO.observe(el) : el.classList.add('in');
    });
  }
  function countUp(el) {
    const end = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', dur = 1600, t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), v = end * (1 - Math.pow(1 - k, 4));
      el.textContent = (end >= 1000 ? fmt(Math.round(v)) : Math.round(v)) + suffix;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- shell ---------- */
  const PAGES = [
    { href: 'index.html', label: 'Home', id: 'home', icon: 'home' },
    { href: 'explore.html', label: 'Explore', id: 'explore', icon: 'compass' },
    { href: 'collections.html', label: 'Collections', id: 'collections', icon: 'bookmark' },
    { href: 'viewer.html', label: 'STL viewer', id: 'viewer', icon: 'cube' },
    { href: 'sources.html', label: 'Sources', id: 'sources', icon: 'globe' },
    { href: 'about.html', label: 'About', id: 'about', icon: 'sparkle' }
  ];
  const LOGO = `<svg viewBox="0 0 32 32"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b35"/><stop offset=".5" stop-color="#ff3d7f"/><stop offset="1" stop-color="#7b61ff"/></linearGradient></defs><path d="M16 2 28 9v14L16 30 4 23V9Z" fill="none" stroke="url(#lg)" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 9.5 22 13v6.5L16 23l-6-3.5V13Z" fill="url(#lg)" opacity=".9"/></svg>`;

  function shell(active) {
    const body = document.body;
    body.insertAdjacentHTML('afterbegin', `
      <div class="ambient" aria-hidden="true"><div class="grid-bg"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="grain"></div></div>
      <div class="curtain" aria-hidden="true"></div>
      <div class="scroll-progress" aria-hidden="true"></div>
      <a href="#main" class="sr-only">Skip to content</a>
      <header class="site-header"><div class="wrap">
        <a class="logo" href="index.html" aria-label="CADalogue home"><span class="logo-mark">${LOGO}</span><span>CAD<b>alogue</b></span></a>
        <nav class="nav" id="nav">${PAGES.slice(1).map(p => `<a href="${p.href}" class="${p.id === active ? 'active' : ''}">${p.label}</a>`).join('')}</nav>
        <div class="header-actions">
          <button class="kbd-search" id="open-palette" aria-label="Search">${ICONS.search}<span>Search 8 libraries…</span><kbd>Ctrl K</kbd></button>
          <button class="icon-btn" id="theme-btn" aria-label="Toggle theme"></button>
          <button class="icon-btn" id="saved-btn" aria-label="Saved models">${ICONS.heart}<span class="badge" id="saved-badge">0</span></button>
          <button class="icon-btn menu-btn" id="menu-btn" aria-label="Menu">${ICONS.menu}</button>
        </div>
      </div></header>`);
    body.insertAdjacentHTML('beforeend', `
      <footer class="site-footer"><div class="wrap">
        <div class="footer-grid">
          <div><a class="logo" href="index.html"><span class="logo-mark">${LOGO}</span><span>CAD<b>alogue</b></span></a>
            <p style="max-width:320px;margin-top:14px">One place to search the big 3D model libraries. Made for people who print.</p>
            <div class="social-row"><a href="${CONFIG.instagram}" target="_blank" rel="noopener" aria-label="CADalogue on Instagram" data-social="instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg></a><a href="${CONFIG.tiktok}" target="_blank" rel="noopener" aria-label="CADalogue on TikTok" data-social="tiktok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/></svg></a><a href="about.html#contact" aria-label="Contact CADalogue" data-social="contact"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg></a></div></div>
          <div><h4>Browse</h4><a href="explore.html">Explore models</a><a href="s/">Popular topics</a><a href="collections.html">Collections</a><a href="viewer.html">STL viewer</a></div>
          <div><h4>Categories</h4>${C.CATEGORIES.slice(0, 5).map(c => `<a href="explore.html?cat=${c.id}">${c.name}</a>`).join('')}</div>
          <div><h4>CADalogue</h4><a href="sources.html">Sources</a><a href="about.html">About &amp; roadmap</a><a href="about.html#contact">Contact</a><a href="about.html#creators">For creators</a><a href="privacy.html">Privacy</a></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} CADalogue. Models belong to their creators and stay on their original platforms.</span>
          <span class="demo-note">Live results from Sketchfab, Thingiverse and MyMiniFactory</span></div>
      </div></footer>
      <div class="palette" id="palette" role="dialog" aria-modal="true" aria-label="Search">
        <div class="palette-box">
          <div class="palette-input">${ICONS.search}<input id="palette-input" placeholder="Search models and topics…" autocomplete="off"><button class="palette-x" id="palette-x" aria-label="Close search"><kbd>${TOUCH ? 'Close' : 'Esc'}</kbd></button></div>
          <div class="palette-list" id="palette-list"></div>
          <div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
        </div>
      </div>
      <aside class="drawer" id="drawer" aria-label="Saved models">
        <div class="drawer-head"><h3>Your shelf</h3><button class="icon-btn" id="drawer-close" aria-label="Close">${ICONS.x}</button></div>
        <div class="drawer-body" id="drawer-body"></div>
      </aside>
      <div class="scrim" id="scrim"></div>
      <div class="toasts" aria-live="polite"></div>`);

    applyTheme(document.documentElement.dataset.theme);
    qs('#theme-btn').addEventListener('click', toggleTheme);
    qs('#menu-btn').addEventListener('click', () => { const n = qs('#nav'); n.classList.toggle('open'); qs('#menu-btn').innerHTML = n.classList.contains('open') ? ICONS.x : ICONS.menu; });
    qs('#saved-btn').addEventListener('click', openDrawer);
    qs('#drawer-close').addEventListener('click', closeOverlays);
    qs('#scrim').addEventListener('click', closeOverlays);
    qs('#palette-x').addEventListener('click', closeOverlays);
    qs('#open-palette').addEventListener('click', () => openPalette());
    updateBadge(false);
    renderDrawer();

    // header + progress
    const header = qs('.site-header'), bar = qs('.scroll-progress');
    const onScroll = () => {
      header.classList.toggle('scrolled', scrollY > 8);
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // keyboard
    addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openPalette(); }
      else if (e.key === 'Escape') closeOverlays();
    });

    // page transitions
    document.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a || e.defaultPrevented) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      if (/^https?:/.test(href) && a.host !== location.host) {
        const src = a.dataset.source || (C.SOURCES.find(x => a.host.endsWith(new URL(x.url).host.replace(/^www\./, ''))) || {}).id;
        track(src ? 'outbound_source' : 'outbound', { host: a.host, source: src, from: a.dataset.from || document.body.dataset.page });
        return;
      }
      if (a.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      if (LITE) return; // phones: open straight away, no fade
      e.preventDefault(); document.body.classList.add('leaving');
      setTimeout(() => { location.href = a.href; }, 220);
    });
    addEventListener('pageshow', () => document.body.classList.remove('leaving'));
    // looping animations only run while they are on screen
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('offscreen', !e.isIntersecting)));
      qsa('.viz, .marquee, .cta-band, .hero-stage, .hero-copy, .site-footer').forEach(el => io.observe(el));
    }
    requestAnimationFrame(() => requestAnimationFrame(() => { document.body.classList.add('ready'); reveal(); }));
  }

  /* ---------- drawer ---------- */
  function openDrawer() { qs('#drawer').classList.add('open'); qs('#scrim').classList.add('on'); renderDrawer(); }
  function closeOverlays() {
    const d = qs('#drawer'); if (d) d.classList.remove('open');
    const p = qs('#palette'); if (p) p.classList.remove('open');
    const f = qs('.filters'); if (f) f.classList.remove('open');
    const sc = qs('#scrim'); if (sc) sc.classList.remove('on');
  }
  function renderDrawer() {
    const body = qs('#drawer-body'); if (!body) return;
    if (!saved.length) {
      body.innerHTML = `<div class="drawer-empty">${ICONS.heart}<p>Nothing saved yet.<br>Tap the heart on any model to keep it here.</p><a class="btn btn-ghost btn-sm" href="explore.html">Explore models</a></div>`;
      return;
    }
    body.innerHTML = saved.map((x, i) => `<a class="drawer-item" href="${esc(x.url)}" target="_blank" rel="noopener" style="animation-delay:${Math.min(i, 10) * 0.04}s">
      ${/^https:/.test(x.thumb) ? `<img src="${esc(x.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div><div class="t">${esc(x.name)}</div><div class="s">${esc((C.source(x.source) || { name: '' }).name)} · ${esc(x.price || 'Free')}</div></div>
      <button data-unsave="${esc(x.url)}" aria-label="Remove">${ICONS.trash}</button></a>`).join('');
    qsa('[data-unsave]', body).forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleSave(b.dataset.unsave); }));
  }

  /* ---------- command palette ---------- */
  let palItems = [], palIdx = 0;
  function openPalette(q) {
    const p = qs('#palette'), input = qs('#palette-input');
    p.classList.add('open'); input.value = q || ''; renderPalette(input.value); setTimeout(() => input.focus(), 20);
    if (!input.dataset.bound) {
      input.dataset.bound = 1;
      input.addEventListener('input', () => renderPalette(input.value));
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); palIdx = (palIdx + 1) % palItems.length; hl(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); palIdx = (palIdx - 1 + palItems.length) % palItems.length; hl(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (palItems[palIdx]) palItems[palIdx].run(); }
      });
      p.addEventListener('click', e => { if (e.target === p) closeOverlays(); });
    }
  }
  function go(href) { closeOverlays(); if (LITE) { location.href = href; return; } document.body.classList.add('leaving'); setTimeout(() => { location.href = href; }, 200); }
  function renderPalette(q) {
    q = q.trim(); const sections = [];
    if (q) {
      const ql = q.toLowerCase();
      sections.push(['Search', [{ icon: 'search', t: `Real models for “${q}”`, s: 'Live from the libraries', k: 'Enter', run: () => go('explore.html?q=' + encodeURIComponent(q)) }]]);
      const ts = topics(q, 5);
      if (ts.length) sections.push(['Topics', ts.map(t => ({ icon: 'cube', t: t.name, s: 'Models and a print tip', run: () => go('/s/' + t.slug) }))]);
      const cats = C.CATEGORIES.filter(c => c.name.toLowerCase().includes(ql));
      const cols = C.COLLECTIONS.filter(c => c.title.toLowerCase().includes(ql));
      const more = cats.map(c => ({ icon: c.icon, t: c.name, s: 'Category', run: () => go('explore.html?cat=' + c.id) }))
        .concat(cols.map(c => ({ icon: 'bookmark', t: c.title, s: 'Collection', run: () => go('collections.html?c=' + c.id) })));
      if (more.length) sections.push(['Browse', more]);
      sections.push(['Search on their site', C.SOURCES.slice(0, 4).map(src => ({ mono: src, t: `Search ${src.name}`, s: 'Opens in a new tab', run: () => { window.open(C.searchUrl(src, q), '_blank', 'noopener'); closeOverlays(); } }))]);
    } else {
      sections.push(['Jump to', PAGES.map(p => ({ icon: p.icon, t: p.label, s: '', run: () => go(p.href) }))]);
      sections.push(['Popular topics', ['articulated-animals', 'desk-organiser', 'gears', 'planter'].map(C.topic).map(t => ({ icon: 'cube', t: t.name, s: 'Models and a print tip', run: () => go('/s/' + t.slug) }))]);
      sections.push(['Actions', [{ icon: document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun', t: 'Toggle light / dark', s: '', run: () => { toggleTheme(); renderPalette(''); } },
        { icon: 'heart', t: 'Open your shelf', s: saved.length + ' saved', run: () => { closeOverlays(); openDrawer(); } }]]);
    }
    palItems = []; palIdx = 0;
    const list = qs('#palette-list');
    list.innerHTML = sections.map(([name, items]) => `<div class="palette-section">${esc(name)}</div>` + items.map(it => {
      const i = palItems.push(it) - 1;
      const lead = it.thumb ? `<img data-thumb="${it.thumb}" alt="">` : it.mono ? `<span class="pi-ic">${srcMono(it.mono)}</span>` : `<span class="pi-ic">${ICONS[it.icon] || ''}</span>`;
      return `<div class="palette-item" data-i="${i}">${lead}<div><div class="t">${esc(it.t)}</div>${it.s ? `<div class="s">${esc(it.s)}</div>` : ''}</div>${it.k ? `<kbd class="k">${it.k}</kbd>` : ''}</div>`;
    }).join('')).join('');
    qsa('.palette-item', list).forEach(el => {
      el.addEventListener('click', () => palItems[+el.dataset.i].run());
      el.addEventListener('mousemove', () => { if (palIdx !== +el.dataset.i) { palIdx = +el.dataset.i; hl(); } });
    });
    qsa('img[data-thumb]', list).forEach(loadThumb);
    hl();
  }
  function hl() { qsa('.palette-item').forEach(el => el.classList.toggle('hl', +el.dataset.i === palIdx)); const h = qs('.palette-item.hl'); if (h) h.scrollIntoView({ block: 'nearest' }); }

  window.UI = { CONFIG, track, ICONS, esc, fmt, qs, qsa, store, shell, api, liveCard, demoCard, skeletons, topics, collCardHTML, hydrate, reveal, toast, srcMono, openPalette, closeOverlays, loadThumb, load3D, LITE, TOUCH };
})();
