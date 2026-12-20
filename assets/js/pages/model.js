(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('explore');

  const id = new URLSearchParams(location.search).get('id');
  const m = C.model(id) || C.MODELS[0];
  const src = C.source(m.source), cat = C.category(m.cat);
  document.title = `${m.title} · CADalogue`;

  U.qs('#crumbs').innerHTML = `<a href="index.html">Home</a><span>/</span><a href="explore.html">Explore</a><span>/</span><a href="explore.html?cat=${cat.id}">${U.esc(cat.name)}</a><span>/</span><span>${U.esc(m.title)}</span>`;

  /* ---------- info column ---------- */
  const getUrl = C.searchUrl(src, m.title);
  const allSources = [m.source].concat(m.alsoOn);
  const created = new Date(m.created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const hue = C.hash(m.creator) % 360;
  U.qs('#info').innerHTML = `
    <div class="reveal" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <span class="src-badge">${U.srcMono(src)}${U.esc(src.name)}</span><span class="muted">·</span>
      <a class="tag" href="explore.html?cat=${cat.id}">${U.esc(cat.name)}</a>
      <span class="tag" style="color:${m.price ? 'var(--text)' : '#39d98a'}">${m.price ? '£' + m.price.toFixed(2) : 'Free'}</span>
    </div>
    <h1 class="reveal" style="--d:.05s">${U.esc(m.title)}</h1>
    <div class="byline reveal" style="--d:.1s"><span class="avatar" style="--h:${hue}">${U.esc(m.creator[0].toUpperCase())}</span>
      <div><b>@${U.esc(m.creator)}</b><span>Uploaded ${created} on ${U.esc(src.name)}</span></div></div>
    <p class="desc reveal" style="--d:.12s">${U.esc(m.desc)}</p>
    <div class="kpis reveal" style="--d:.15s">
      <div class="kpi"><strong data-count="${m.downloads}">0</strong><span>Downloads</span></div>
      <div class="kpi"><strong data-count="${m.likes}">0</strong><span>Likes</span></div>
      <div class="kpi"><strong data-count="${m.makes}">0</strong><span>Makes</span></div>
      <div class="kpi"><strong>${m.rating.toFixed(1)}★</strong><span>Rating</span></div>
    </div>
    <div class="actions reveal" style="--d:.2s">
      <a class="btn btn-primary" href="${getUrl}" target="_blank" rel="noopener">Get it on ${U.esc(src.name)} ${U.ICONS.out}</a>
      <button class="btn btn-ghost ${U.isSaved(m.id) ? 'on' : ''}" id="save-model" data-save="${m.id}" style="flex:0 0 auto">${U.ICONS.heart}<span>${U.isSaved(m.id) ? 'Saved' : 'Save'}</span></button>
      <button class="btn btn-ghost" id="share" style="flex:0 0 auto" aria-label="Share">${U.ICONS.share}</button>
    </div>
    <div class="get-panel reveal" style="--d:.25s">
      <h3>Available on <span>${allSources.length} librar${allSources.length > 1 ? 'ies' : 'y'}</span></h3>
      ${allSources.map((sid, i) => { const s = C.source(sid); return `<a class="get-row ${i === 0 ? 'primary-row' : ''}" href="${C.searchUrl(s, m.title)}" target="_blank" rel="noopener">
        ${U.srcMono(s)}<div><div class="name">${U.esc(s.name)}${i === 0 ? ' · original' : ''}</div><div class="sub">${s.formats.join(' · ')}</div></div>
        <span class="go">Open ${U.ICONS.out}</span></a>`; }).join('')}
    </div>
    <table class="spec-table reveal" style="--d:.3s">
      <tr><td>Licence</td><td>${U.esc(m.license)}</td></tr>
      <tr><td>Formats</td><td>${m.formats.join(', ')}</td></tr>
      <tr><td>Bounding box</td><td>${m.size.join(' × ')} mm</td></tr>
      <tr><td>Recommended material</td><td>${U.esc(m.material)}</td></tr>
    </table>`;

  const saveBtn = U.qs('#save-model');
  saveBtn.addEventListener('click', () => { const on = U.toggleSave(m.id); saveBtn.querySelector('span').textContent = on ? 'Saved' : 'Save'; });
  U.qs('#share').addEventListener('click', async () => {
    const data = { title: m.title, text: `${m.title} on CADalogue`, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); U.toast('Link copied', 'check'); }
    } catch (e) { /* user cancelled */ }
  });

  /* ---------- viewer ---------- */
  const FILAMENTS = [m.color, '#e9ecef', '#2b2d42', '#ff6b35', '#2ec4b6', '#7b61ff', '#f72585', '#ffb703'].filter((c, i, a) => a.indexOf(c) === i).slice(0, 7);
  const sw = U.qs('#swatches');
  sw.innerHTML = FILAMENTS.map((c, i) => `<button class="swatch ${i ? '' : 'on'}" style="--c:${c}" data-c="${c}" aria-label="Filament ${c}"></button>`).join('');
  let v = null;
  if (window.CAD3D) {
    try {
      v = window.CAD3D.viewer(U.qs('#viewer'), m, { onSimEnd: () => { U.qs('#sim-overlay').classList.remove('on'); U.qs('#vt-sim').classList.remove('on'); } });
    } catch (e) { console.error(e); }
  }
  if (!v) {
    U.qs('#viewer').insertAdjacentHTML('beforeend', `<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">3D preview needs WebGL.</div>`);
    U.qs('.viewer-toolbar').hidden = true;
  } else {
    sw.addEventListener('click', e => { const b = e.target.closest('.swatch'); if (!b) return; U.qsa('.swatch', sw).forEach(x => x.classList.toggle('on', x === b)); v.setColor(b.dataset.c); });
    const toggle = (btnId, fn) => { const b = U.qs(btnId); b.addEventListener('click', () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); fn(on); }); };
    toggle('#vt-layers', on => v.setLayers(on));
    toggle('#vt-wire', on => v.setWire(on));
    toggle('#vt-plate', on => v.setPlate(on));
    toggle('#vt-auto', on => v.setAuto(on));
    U.qs('#vt-reset').addEventListener('click', () => v.reset());
    U.qs('#vt-sim').addEventListener('click', () => {
      const dur = 6; v.simulate(dur); U.track('print_sim', { model: m.id }); U.qs('#vt-sim').classList.add('on');
      const ov = U.qs('#sim-overlay'), pct = U.qs('#sim-pct'); ov.classList.add('on');
      const t0 = performance.now();
      (function step(t) { const k = Math.min(1, (t - t0) / (dur * 1000)); pct.textContent = Math.round(k * 100) + '%'; if (k < 1) requestAnimationFrame(step); })(t0);
    });
    addEventListener('themechange', e => v.setTheme(e.detail !== 'light'));
    U.qs('#viewer').addEventListener('pointerdown', () => { U.qs('#viewer-hint').style.opacity = 0; }, { once: true });
  }

  /* ---------- tabs ---------- */
  const h = Math.floor(m.hours), min = Math.round((m.hours - h) * 60);
  const diffV = { Easy: 0.33, Medium: 0.66, Advanced: 1 }[m.difficulty];
  U.qs('#tab-print').innerHTML = `<div class="print-grid">
    <div class="print-cell reveal"><span>Print time</span><strong>${h ? h + 'h ' : ''}${min}m</strong><div class="meter"><i style="--v:${Math.min(1, m.hours / 14)}"></i></div></div>
    <div class="print-cell reveal" style="--d:.05s"><span>Filament</span><strong>${m.grams} g</strong><div class="meter"><i style="--v:${Math.min(1, m.grams / 250)}"></i></div></div>
    <div class="print-cell reveal" style="--d:.1s"><span>Difficulty</span><strong>${m.difficulty}</strong><div class="meter"><i style="--v:${diffV}"></i></div></div>
    <div class="print-cell reveal" style="--d:.15s"><span>Layer height</span><strong>${m.layer} mm</strong></div>
    <div class="print-cell reveal" style="--d:.2s"><span>Infill</span><strong>${m.infill}%</strong><div class="meter"><i style="--v:${m.infill / 100}"></i></div></div>
    <div class="print-cell reveal" style="--d:.25s"><span>Supports</span><strong>${m.supports ? 'Needed' : 'None'}</strong></div>
    <div class="print-cell reveal" style="--d:.3s"><span>Material</span><strong>${U.esc(m.material)}</strong></div>
    <div class="print-cell reveal" style="--d:.35s"><span>Est. filament cost</span><strong>£${(m.grams * 0.022).toFixed(2)}</strong></div>
    <div class="print-cell reveal" style="--d:.4s"><span>Fits a 256 mm bed</span><strong>${Math.max.apply(null, m.size) <= 256 ? 'Yes' : 'Split needed'}</strong></div>
  </div><p class="muted" style="font-size:13px;margin-top:16px">Settings shown are CADalogue's suggested starting point. Check the creator's notes on ${U.esc(src.name)} before printing.</p>`;

  U.qs('#tab-details').innerHTML = `<div class="about-grid" style="align-items:start;gap:40px">
    <div><h3 style="font-size:22px;margin-bottom:12px">About this model</h3><p class="muted" style="font-size:16px;color:var(--text-2)">${U.esc(m.desc)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:18px">${m.tags.map(t => `<a class="tag" href="explore.html?q=${encodeURIComponent(t)}">#${U.esc(t)}</a>`).join('')}</div></div>
    <div><h3 style="font-size:22px;margin-bottom:12px">Licence: ${U.esc(m.license)}</h3><p style="color:var(--text-2)">${licenceText(m.license)}</p>
      <p class="muted" style="font-size:13px">The file stays on ${U.esc(src.name)}. CADalogue links to it and never re-hosts it, so the creator keeps the credit and the downloads.</p></div>
  </div>`;

  const kw = m.tags[0];
  U.qs('#tab-sources').innerHTML = `<div class="everywhere" style="margin:0"><div class="everywhere-head"><div><h3>Search “${U.esc(kw)}” on every library</h3><p>Not quite right? Each library has its own take on this.</p></div></div>
    <div class="src-links">${C.SOURCES.map(s => `<a class="src-link" style="--h:${s.hue}" href="${C.searchUrl(s, kw)}" target="_blank" rel="noopener">${U.srcMono(s)}${U.esc(s.name)}${U.ICONS.out}</a>`).join('')}</div></div>`;

  const tabs = U.qs('#tabs'), ink = U.qs('.ink', tabs);
  function moveInk(b) { ink.style.left = b.offsetLeft + 'px'; ink.style.width = b.offsetWidth + 'px'; }
  U.qsa('button', tabs).forEach(b => b.addEventListener('click', () => {
    U.qsa('button', tabs).forEach(x => x.classList.toggle('on', x === b));
    U.qsa('.tab-panel').forEach(p => p.classList.toggle('on', p.id === 'tab-' + b.dataset.tab));
    moveInk(b); U.reveal();
  }));
  requestAnimationFrame(() => moveInk(U.qs('button.on', tabs)));
  addEventListener('resize', () => moveInk(U.qs('button.on', tabs)));

  /* ---------- related ---------- */
  const related = C.MODELS.filter(x => x.id !== m.id)
    .map(x => [x, (x.cat === m.cat ? 3 : 0) + x.tags.filter(t => m.tags.includes(t)).length * 2 + (x.shape === m.shape ? 1 : 0)])
    .sort((a, b) => b[1] - a[1] || b[0].trend - a[0].trend).slice(0, 10).map(x => x[0]);
  U.qs('#related').innerHTML = related.map(U.cardHTML).join('');
  U.qs('#related-title').textContent = `More ${cat.name.toLowerCase()}`;

  U.hydrate();

  function licenceText(l) {
    if (l.startsWith('CC BY-NC')) return 'Free to print, share and remix with credit, but not for commercial use.';
    if (l.startsWith('CC BY-SA')) return 'Free to print, sell and remix with credit. Remixes must use the same licence.';
    if (l.startsWith('CC BY')) return 'Free to print, sell and remix as long as you credit the creator.';
    if (l === 'CC0') return 'Public domain: do anything you like, no credit required.';
    if (l.startsWith('GPL')) return 'Open source: share modifications under the same licence.';
    return 'A paid file for personal printing. Check the creator\'s terms before selling prints.';
  }
})();
