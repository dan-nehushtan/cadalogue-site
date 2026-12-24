/* CADalogue HQ: one page for the website, traffic, media, launch tasks,
 * updates, community, domain and revenue.
 * Live data: GitHub's public API (the cadalogue-site repo) + a ping of the site.
 * Plans and lists: data.json (edited in the repo; pushing updates this page).
 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    chart: svg('<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>'),
    play: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    git: svg('<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="9" r="2.5"/><path d="M6 8.5v7M18 11.5c0 4-6 3-10 5"/>'),
    chat: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    coin: svg('<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-2.8 1-2.8 2.2 0 2.8 5.6 1.6 5.6 4.6 0 1.2-1.2 2.2-2.8 2.2-1.2 0-2.3-.6-2.8-1.6M12 6.5V8m0 8v1.5"/>')
  };
  document.querySelectorAll('[data-i]').forEach(i => { i.innerHTML = ICON[i.dataset.i] || ''; });

  /* ---------- don't count the owner's own visits ----------
     Umami skips any browser with this flag. Opening the dashboard sets it; the button turns it off
     (remembered, so the next dashboard visit doesn't switch it back on). */
  (function ownVisits() {
    const FLAG = 'umami.disabled', KEEP = 'cadalogue.countMe';
    try {
      if (!localStorage.getItem(KEEP)) localStorage.setItem(FLAG, '1');
      const paint = () => {
        const off = !!localStorage.getItem(FLAG);
        $('#own-text').textContent = off ? 'Your visits from this browser are not counted.' : 'Your visits from this browser are being counted.';
        $('#own-btn').textContent = off ? 'Count me' : 'Stop counting me';
      };
      $('#own-btn').addEventListener('click', () => {
        if (localStorage.getItem(FLAG)) { localStorage.removeItem(FLAG); localStorage.setItem(KEEP, '1'); }
        else { localStorage.setItem(FLAG, '1'); localStorage.removeItem(KEEP); }
        paint();
      });
      paint();
    } catch (e) { $('#own-text').textContent = 'This browser blocks storage, so your visits are counted.'; $('#own-btn').hidden = true; }
  })();

  const ago = iso => {
    const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  function toast(msg) {
    const box = $('.toasts'); const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2400);
  }

  const h = new Date().getHours();
  $('#greet').textContent = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  $('.hq-top h1').innerHTML = `Good ${$('#greet').textContent}.`;

  let DATA = null, REPO = '', API = '';
  const state = { lastRunId: null, lastRunActive: false, rateLimited: false };

  // GitHub API with browser revalidation: repeat polls come back as 304s, which don't count against the rate limit.
  async function gh(path) {
    const r = await fetch(API + path, { cache: 'no-cache', headers: { Accept: 'application/vnd.github+json' } });
    if (r.status === 403 || r.status === 429) { state.rateLimited = true; throw new Error('rate'); }
    if (!r.ok) throw new Error(r.status);
    state.rateLimited = false;
    return r.json();
  }
  const errRow = e => `<li class="empty-row">${e && e.message === 'rate' ? 'GitHub is rate-limiting this connection. This data returns within the hour.' : 'Could not load right now.'}</li>`;

  /* ---------- site status ---------- */
  async function siteStatus() {
    const pill = $('#status-pill'), txt = $('#status-text');
    const t0 = performance.now();
    try {
      const r = await fetch('../', { method: 'HEAD', cache: 'no-store' });
      const ms = Math.round(performance.now() - t0);
      pill.className = 'status-pill ' + (r.ok ? 'ok' : 'bad');
      txt.textContent = r.ok ? `Website online · ${ms} ms` : `Website error ${r.status}`;
      kpi('site', { label: 'Website', value: r.ok ? 'Online' : 'Down', sub: r.ok ? `Responded in ${ms} ms` : `HTTP ${r.status}`, href: '../' });
    } catch (e) {
      pill.className = 'status-pill bad'; txt.textContent = 'Website unreachable';
      kpi('site', { label: 'Website', value: 'Unreachable', sub: 'Check your connection', href: '../' });
    }
  }

  /* ---------- KPI tiles ---------- */
  const KPI_ORDER = ['site', 'visitors', 'stars', 'updated', 'launch'];
  function kpi(id, o) {
    let el = document.getElementById('kpi-' + id);
    const html = `<span class="k-label">${esc(o.label)}</span><span class="k-value">${o.value}</span><span class="k-sub">${o.sub || ''}</span>`;
    if (!el) {
      el = document.createElement(o.href ? 'a' : 'div'); el.id = 'kpi-' + id;
      const grid = $('#kpis'); const idx = KPI_ORDER.indexOf(id);
      const after = [...grid.children].find(c => KPI_ORDER.indexOf(c.id.slice(4)) > idx);
      grid.insertBefore(el, after || null);
    }
    el.className = 'kpi-tile' + (o.cta ? ' cta' : '');
    if (o.href) { el.href = o.href; if (/^https?:|^\.\.\//.test(o.href)) { el.target = '_blank'; el.rel = 'noopener'; } }
    el.innerHTML = html;
  }
  function placeholderKpis() {
    KPI_ORDER.forEach(id => kpi(id, { label: { site: 'Website', visitors: 'Visitors (7 days)', stars: 'GitHub stars', updated: 'Last update', launch: 'Launch' }[id], value: '<span class="skel skeleton"></span>' }));
  }

  /* ---------- data.json sections ---------- */
  function renderData() {
    const d = DATA;
    $('#data-updated').textContent = 'Plans updated ' + new Date(d.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    $('#open-site').href = d.site.url;
    $('#gh-link').href = 'https://github.com/' + REPO;
    $('#actions-link').href = `https://github.com/${REPO}/actions`;
    $('#commits-link').href = `https://github.com/${REPO}/commits/main`;
    $('#issues-link').href = `https://github.com/${REPO}/issues`;
    $('#page-links').innerHTML = [['Home', ''], ['Explore', 'explore.html'], ['Collections', 'collections.html'], ['Sources', 'sources.html'], ['About', 'about.html'], ['Privacy', 'privacy.html'], ['Sitemap', 'sitemap.xml']]
      .map(p => `<a class="chip" href="../${p[1]}" target="_blank" rel="noopener">${p[0]}</a>`).join('');

    // launch progress
    const all = d.checklist.flatMap(g => g.items.map(i => Object.assign({ g: g.group }, i)));
    const done = all.filter(i => i.done).length, pct = Math.round(done / all.length * 100);
    const C = 2 * Math.PI * 50;
    $('#progress').innerHTML = `
      <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${pct}% of launch tasks done"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b35"/><stop offset="1" stop-color="#7b61ff"/></linearGradient></defs>
        <circle cx="60" cy="60" r="50" fill="none" stroke="var(--surface-3)" stroke-width="10"/>
        <circle cx="60" cy="60" r="50" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * pct / 100} ${C}" transform="rotate(-90 60 60)"/>
        <text x="60" y="66" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="26" fill="var(--text)">${pct}%</text></svg>
      <div class="group-bars">${d.checklist.map(g => { const n = g.items.filter(i => i.done).length; return `<div class="gbar"><span>${esc(g.group)}</span><span class="track"><span class="fill" style="width:${n / g.items.length * 100}%"></span></span><span class="n">${n}/${g.items.length}</span></div>`; }).join('')}</div>`;
    $('#next-list').innerHTML = all.filter(i => !i.done).slice(0, 5).map(i => `<li><span class="g">${esc(i.g)}</span><span>${esc(i.t)}</span></li>`).join('');
    kpi('launch', { label: 'Launch', value: `${done}/${all.length}`, sub: `${pct}% of tasks done`, href: '#launch' });

    // checklist
    $('#check-grid').innerHTML = d.checklist.map(g => `<div class="panel check-card"><h3>${esc(g.group)}<span>${g.items.filter(i => i.done).length}/${g.items.length}</span></h3>
      ${g.items.map(i => `<div class="citem ${i.done ? 'done' : ''}"><span class="cb"></span><span class="t">${esc(i.t)}</span></div>`).join('')}</div>`).join('');

    // traffic
    const a = d.analytics;
    if (a.shareUrl) {
      $('#traffic-body').innerHTML = `<iframe class="traffic-frame" src="${esc(a.shareUrl)}" title="Website analytics" loading="lazy"></iframe>`;
      kpi('visitors', { label: 'Visitors (7 days)', value: 'View', sub: 'Live in the Traffic section', href: '#traffic' });
    } else if (a.websiteId) {
      $('#traffic-body').innerHTML = `<div class="panel"><div class="panel-head"><h2>Analytics connected</h2><span class="soon" style="color:#22c55e">● Collecting</span></div>
        <p class="muted" style="margin:0">The site is sending visits and events (searches, clicks to libraries, saves, print previews, contact messages) to ${esc(a.provider)}. Your own dashboard visits aren't counted. One step left to show the numbers here:</p>
        <div class="setup">
          <div class="step-c"><b>✓</b>Umami account created.</div>
          <div class="step-c"><b>✓</b>Website ID added to the site.</div>
          <div class="step-c"><b>3</b>In <a href="https://cloud.umami.is" target="_blank" rel="noopener">Umami</a>: Websites → CADalogue → Edit → <em>Share URL</em> → turn on, copy the link.</div>
          <div class="step-c"><b>4</b>Paste it into Claude Code. Live charts appear here after the next push.</div>
        </div>
        <a class="btn btn-ghost btn-sm" href="https://cloud.umami.is" target="_blank" rel="noopener" style="margin-top:14px">Open Umami ↗</a></div>`;
      kpi('visitors', { label: 'Visitors', value: 'Open Umami ↗', sub: 'Collecting · add share link to show here', href: 'https://cloud.umami.is', cta: true });
    } else {
      $('#traffic-body').innerHTML = `<div class="panel"><div class="panel-head"><h2>Connect analytics (5 minutes, free)</h2><span class="soon">Not connected</span></div>
        <p class="muted" style="margin:0">The site already sends page views and events (searches, clicks to libraries, saves, print previews). It just needs an analytics account to send them to. ${esc(a.provider)} is free up to 100k events a month, uses no cookies (so no cookie banner), and shows how many people are on the site right now.</p>
        <div class="setup">
          <div class="step-c"><b>1</b>Sign up free at <a href="https://cloud.umami.is/signup" target="_blank" rel="noopener">cloud.umami.is</a>.</div>
          <div class="step-c"><b>2</b>Add a website: name <em>CADalogue</em>, domain <em>${esc(new URL(d.site.url).host)}</em>.</div>
          <div class="step-c"><b>3</b>Copy its <em>Website ID</em>. In the site's settings, turn on <em>Share URL</em> and copy that too.</div>
          <div class="step-c"><b>4</b>Paste both into Claude Code. They appear here automatically after the next push.</div>
        </div></div>`;
      kpi('visitors', { label: 'Visitors (7 days)', value: 'Connect analytics →', sub: '5-minute setup', href: '#traffic', cta: true });
    }

    // media
    $('#media-grid').innerHTML = d.media.map(m => {
      const media = m.type === 'video'
        ? `<video controls playsinline preload="metadata" poster="${esc(m.poster || '')}" src="${esc(m.src)}"></video>`
        : `<a href="${esc(m.src)}" target="_blank" rel="noopener"><img src="${esc(m.src)}" alt="${esc(m.title)}" loading="lazy"></a>`;
      const posted = m.posted ? `<div class="posted">${Object.entries(m.posted).map(([k, v]) => `<span class="${v ? 'yes' : ''}">${v ? '✓' : '○'} ${esc(k)}</span>`).join('')}</div>` : '';
      const cap = m.caption ? `<div class="caption-box">${esc(m.caption)}</div>` : '';
      const file = m.src.split('/').pop();
      return `<article class="media-card ${m.type}"><div class="m-media">${media}</div><div class="m-body">
        <span class="badge-s ${/ready|live/i.test(m.status) ? 'ready' : ''}">● ${esc(m.status || '')}</span>
        <h3>${esc(m.title)}</h3><span class="m-meta">${esc(m.format || '')}</span>${posted}${cap}
        <div class="m-actions">${m.caption ? `<button class="btn btn-ghost btn-sm" data-copy="${esc(m.caption)}">Copy caption</button>` : ''}<a class="btn btn-ghost btn-sm" href="${esc(m.src)}" download="${esc(file)}">Download</a></div>
      </div></article>`;
    }).join('');
    $('#cap-grid').innerHTML = (d.captions || []).map(c => `<div class="panel cap-card"><div class="cap-head"><span class="cap-post">${esc(c.post)}</span><span class="badge-s">${esc(c.platform)}</span></div>
      <div class="caption-box cap-text">${esc(c.text)}</div><button class="btn btn-ghost btn-sm" data-copy="${esc(c.text)}">Copy</button></div>`).join('');
    document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); toast('Caption copied'); } catch (e) { toast('Copy failed. Select the text instead.'); }
    }));

    // socials
    $('#socials').innerHTML = d.socials.map(s => `<li><span class="f-ic">${esc(s.name[0])}</span><span class="f-main">${s.url ? `<a class="f-title" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a><span class="f-sub">${esc(s.url)}</span>` : `<span class="f-title">${esc(s.name)}</span><span class="f-sub">Not set up yet</span>`}</span></li>`).join('');

    // domain
    const dm = d.domain;
    $('#domain-sub').textContent = dm.chosen ? `Live on ${dm.chosen}.` : `Not bought yet. Availability checked ${new Date(dm.checked).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. Buy from a registrar such as Cloudflare, Porkbun or Namecheap, then tell Claude the domain to connect it.`;
    const rec = dm.candidates.find(c => c.status === 'available');
    $('#domain-grid').innerHTML = dm.candidates.map(c => `<div class="dom-card ${c === rec && !dm.chosen ? 'rec' : ''}">
      <span class="badge-s ${c.status === 'available' ? 'ready' : ''}">${c.name === dm.chosen ? '★ Yours' : c === rec ? '★ Recommended' : c.status === 'available' ? '● Available' : '✕ Taken'}</span>
      <h3>${esc(c.name)}</h3><span class="price">${esc(c.price)}</span><p>${esc(c.note)}</p></div>`).join('');

    // revenue
    $('#rev-grid').innerHTML = d.revenue.streams.map(s => `<div class="rev-card"><h3>${esc(s.name)}</h3><p>${esc(s.note)}</p></div>`).join('');
  }

  /* ---------- GitHub sections ---------- */
  async function repoInfo() {
    try {
      const r = await gh('');
      kpi('stars', { label: 'GitHub stars', value: String(r.stargazers_count), sub: `${r.subscribers_count || 0} watching · ${r.forks_count} forks`, href: `https://github.com/${REPO}/stargazers` });
    } catch (e) { kpi('stars', { label: 'GitHub stars', value: '—', sub: 'Unavailable right now' }); }
  }

  async function commits() {
    const since = new Date(Date.now() - 29 * 86400000); since.setHours(0, 0, 0, 0);
    try {
      const list = await gh(`/commits?per_page=100&since=${since.toISOString()}`);
      const recent = list.length ? list : await gh('/commits?per_page=8');
      $('#commits').innerHTML = recent.slice(0, 8).map(c => {
        const msg = c.commit.message.split('\n')[0];
        return `<li><span class="f-ic">✎</span><span class="f-main"><a class="f-title" href="${c.html_url}" target="_blank" rel="noopener">${esc(msg)}</a><span class="f-sub">${ago(c.commit.author.date)} · ${c.sha.slice(0, 7)}</span></span></li>`;
      }).join('') || '<li class="empty-row">No changes yet.</li>';
      if (recent[0]) kpi('updated', { label: 'Last update', value: ago(recent[0].commit.author.date), sub: esc(recent[0].commit.message.split('\n')[0]).slice(0, 60), href: '#activity' });
      drawChart(list, since);
    } catch (e) {
      $('#commits').innerHTML = errRow(e);
      kpi('updated', { label: 'Last update', value: '—', sub: 'Unavailable right now' });
      $('#commit-chart').innerHTML = `<p class="muted">${e.message === 'rate' ? 'Rate-limited. The chart returns shortly.' : 'Could not load the chart.'}</p>`;
    }
  }

  function drawChart(list, since) {
    const days = [];
    for (let i = 0; i < 30; i++) { const d = new Date(since.getTime() + i * 86400000); days.push({ d, key: d.toDateString(), n: 0 }); }
    list.forEach(c => { const k = new Date(c.commit.author.date).toDateString(); const day = days.find(x => x.key === k); if (day) day.n++; });
    const total = days.reduce((a, b) => a + b.n, 0);
    $('#commit-total').textContent = `${total} in the last 30 days`;
    const el = $('#commit-chart'), W = Math.max(280, el.clientWidth), H = 200, padL = 26, padB = 24, padT = 12;
    const max = Math.max(1, ...days.map(x => x.n)), step = (W - padL) / days.length, bw = Math.max(2, step - 2);
    const y = v => padT + (H - padT - padB) * (1 - v / max);
    const fmt = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const bars = days.map((x, i) => {
      const x0 = padL + i * step + 1, top = x.n ? y(x.n) : H - padB - 2, r = Math.min(4, bw / 2, H - padB - top);
      const path = `M${x0},${H - padB} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + bw - r} Q${x0 + bw},${top} ${x0 + bw},${top + r} V${H - padB} Z`;
      return `<rect class="hit" x="${padL + i * step}" y="${padT}" width="${step}" height="${H - padT - padB}" data-i="${i}"/><path class="bar ${x.n ? '' : 'zero'}" d="${path}"/>`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Changes per day over the last 30 days, ${total} in total">
      <line class="gridline" x1="${padL}" x2="${W}" y1="${y(max)}" y2="${y(max)}"/><line class="gridline" x1="${padL}" x2="${W}" y1="${H - padB}" y2="${H - padB}"/>
      <text class="axis" x="${padL - 6}" y="${y(max) + 4}" text-anchor="end">${max}</text><text class="axis" x="${padL - 6}" y="${H - padB + 4}" text-anchor="end">0</text>
      ${bars}
      <text class="axis" x="${padL}" y="${H - 6}">${fmt(days[0].d)}</text><text class="axis" x="${padL + (W - padL) / 2}" y="${H - 6}" text-anchor="middle">${fmt(days[15].d)}</text><text class="axis" x="${W}" y="${H - 6}" text-anchor="end">Today</text>
    </svg>
    <table class="sr-only"><caption>Changes per day</caption><tr><th>Date</th><th>Changes</th></tr>${days.map(x => `<tr><td>${fmt(x.d)}</td><td>${x.n}</td></tr>`).join('')}</table>`;
    const tip = $('#chart-tip');
    el.querySelectorAll('.hit').forEach(hit => {
      const i = +hit.dataset.i, bar = hit.nextElementSibling;
      hit.addEventListener('mousemove', e => {
        const x = days[i];
        tip.textContent = `${x.d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${x.n} change${x.n === 1 ? '' : 's'}`;
        tip.hidden = false; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY - 36 + 'px';
        bar.classList.add('hl');
      });
      hit.addEventListener('mouseleave', () => { tip.hidden = true; bar.classList.remove('hl'); });
    });
    el._data = [list, since];
  }

  async function deploys() {
    try {
      const r = await gh('/actions/runs?per_page=8');
      const runs = r.workflow_runs || [];
      $('#deploys').innerHTML = runs.map(w => {
        const st = w.status !== 'completed' ? ['run-t', '◌', 'Publishing…'] : w.conclusion === 'success' ? ['ok-t', '✓', 'Live'] : w.conclusion === 'cancelled' ? ['', '–', 'Replaced by a newer change'] : ['bad-t', '✕', 'Failed'];
        return `<li><span class="f-ic ${st[0]}">${st[1]}</span><span class="f-main"><a class="f-title" href="${w.html_url}" target="_blank" rel="noopener">${esc(w.display_title || w.name)}</a><span class="f-sub"><span class="${st[0]}">${st[2]}</span> · ${ago(w.created_at)}</span></span></li>`;
      }).join('') || '<li class="empty-row">No deploys yet.</li>';
      const latest = runs[0];
      const active = latest && latest.status !== 'completed';
      $('#deploy-banner').hidden = !active;
      if (active) $('#deploy-text').textContent = `Publishing your latest change: “${latest.display_title || 'update'}” (started ${ago(latest.created_at)})`;
      if (state.lastRunActive && !active && latest && latest.conclusion === 'success') {
        toast('Website updated ✓');
        const f = document.querySelector('.site-frame iframe'); if (f) f.src = f.src;
        commits(); loadData();
      }
      state.lastRunActive = active;
    } catch (e) { $('#deploys').innerHTML = errRow(e); }
  }

  async function issues() {
    try {
      const list = (await gh('/issues?state=open&per_page=10')).filter(i => !i.pull_request);
      $('#issues').innerHTML = list.slice(0, 6).map(i => `<li><span class="f-ic">#</span><span class="f-main"><a class="f-title" href="${i.html_url}" target="_blank" rel="noopener">${esc(i.title)}</a><span class="f-sub">${i.labels.map(l => esc(l.name)).join(', ') || 'request'} · opened ${ago(i.created_at)}</span></span></li>`).join('')
        || `<li class="empty-row">No open requests. Feedback and creator requests will show up here.</li>`;
    } catch (e) { $('#issues').innerHTML = errRow(e); }
  }

  async function loadData() {
    const r = await fetch('data.json', { cache: 'no-store' });
    DATA = await r.json();
    REPO = DATA.site.repo; API = 'https://api.github.com/repos/' + REPO;
    renderData();
  }

  async function refreshAll() {
    siteStatus();
    await Promise.all([repoInfo(), commits(), deploys(), issues()]);
  }

  /* ---------- nav highlight ---------- */
  const links = [...document.querySelectorAll('.hq-nav a')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.hq-section').forEach(s => io.observe(s));

  $('#refresh').addEventListener('click', async () => { await loadData(); await refreshAll(); toast('Refreshed'); });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const el = $('#commit-chart'); if (el._data) drawChart(...el._data); }, 200); });

  placeholderKpis();
  loadData().then(refreshAll).catch(e => { console.error(e); toast('Could not load dashboard data'); });
  // poll: site status + deploys every minute (304s are free), everything else every 5 minutes
  setInterval(() => { if (!document.hidden) { siteStatus(); deploys(); } }, 60000);
  setInterval(() => { if (!document.hidden) { repoInfo(); commits(); issues(); } }, 300000);
})();
