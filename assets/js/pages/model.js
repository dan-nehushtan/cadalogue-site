(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('explore');

  const id = new URLSearchParams(location.search).get('id');
  const m = C.model(id) || C.MODELS[0];
  document.title = `${m.title} · 3D viewer demo · CADalogue`;
  U.qs('#crumbs').innerHTML = `<a href="index.html">Home</a><span>/</span><span>3D viewer</span><span>/</span><span>${U.esc(m.title)}</span>`;

  /* ---------- info column ---------- */
  const findUrl = 'explore.html?q=' + encodeURIComponent(m.find);
  U.qs('#info').innerHTML = `
    <div class="reveal"><span class="tag">Demo shape</span></div>
    <h1 class="reveal" style="--d:.05s">${U.esc(m.title)}</h1>
    <p class="desc reveal" style="--d:.1s">A simple shape we drew so you can try the viewer. It isn’t a file to download: the real, printable ones are below.</p>
    <div class="actions reveal" style="--d:.15s">
      <a class="btn btn-primary" href="${findUrl}">Find real ones to print</a>
      <button class="btn btn-ghost" id="share" style="flex:0 0 auto" aria-label="Share">${U.ICONS.share}</button>
    </div>
    <div class="get-panel reveal" style="--d:.2s"><h3>Things to try</h3>
      <ul class="try-list"><li><b>Your printer:</b> pick it under the model to see the shape inside it, to scale.</li><li><b>Print it:</b> drag the slider to any layer to see the print half done.</li><li><b>Layers, Wire, Spin</b> and the filament colours change the view.</li></ul></div>
    <table class="spec-table reveal" style="--d:.25s">
      <tr><td>Size</td><td id="bbox"></td></tr>
      <tr><td>Layers at ${m.layer} mm</td><td id="layer-count"></td></tr>
      <tr><td>Fits your printer</td><td id="fit-cell">Pick a printer</td></tr>
    </table>`;
  U.qs('#share').addEventListener('click', async () => {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); U.toast('Link copied', 'check'); }
    } catch (e) { /* user cancelled */ }
  });

  /* ---------- viewer ---------- */
  const FILAMENTS = [m.color, '#e9ecef', '#2b2d42', '#ff6b35', '#2ec4b6', '#7b61ff', '#f72585', '#ffb703'].filter((c, i, a) => a.indexOf(c) === i).slice(0, 7);
  const sw = U.qs('#swatches');
  sw.innerHTML = FILAMENTS.map((c, i) => `<button class="swatch ${i ? '' : 'on'}" style="--c:${c}" data-c="${c}" aria-label="Filament ${c}"></button>`).join('');
  if (U.TOUCH) U.qs('#viewer-hint').lastChild.textContent = 'Swipe to spin · pinch to zoom';
  function startViewer(D) {
  let v = null;
  const hooks = {};
  if (D) {
    try {
      v = D.viewer(U.qs('#viewer'), m, { onClip: k => hooks.clip && hooks.clip(k), onPlayEnd: () => hooks.end && hooks.end() });
    } catch (e) { console.error(e); }
  }
  if (!v) {
    U.qs('#viewer').insertAdjacentHTML('beforeend', `<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">3D preview needs WebGL.</div>`);
    U.qs('.viewer-toolbar').hidden = true;
    U.qs('#printer-row').hidden = true;
  } else {
    sw.addEventListener('click', e => { const b = e.target.closest('.swatch'); if (!b) return; U.qsa('.swatch', sw).forEach(x => x.classList.toggle('on', x === b)); v.setColor(b.dataset.c); });
    const toggle = (btnId, fn) => { const b = U.qs(btnId); b.addEventListener('click', () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); fn(on); }); };
    toggle('#vt-layers', on => v.setLayers(on));
    toggle('#vt-wire', on => v.setWire(on));
    toggle('#vt-plate', on => v.setPlate(on));
    toggle('#vt-auto', on => v.setAuto(on));
    U.qs('#vt-reset').addEventListener('click', () => v.reset());
    /* ---------- print it: drag through the layers ---------- */
    const lp = U.qs('#layer-panel'), range = U.qs('#lp-range'), playBtn = U.qs('#lp-play');
    const layerMm = parseFloat(m.layer) || 0.2;
    const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 4.5v15l12-7.5Z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    let layers = 1;
    function showClip(k) {
      const n = Math.round(k * layers);
      range.value = n;
      range.style.setProperty('--p', (k * 100) + '%');
      U.qs('#lp-layer').textContent = n;
      U.qs('#lp-pct').textContent = Math.round(k * 100) + '%';
      U.qs('#lp-time').textContent = '';
    }
    function setPlaying(on) { playBtn.innerHTML = on ? ICON_PAUSE : ICON_PLAY; playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
    function openPrint() {
      layers = Math.max(1, Math.round(v.sizeMm().z / layerMm));
      range.max = layers; U.qs('#lp-of').textContent = 'of ' + layers;
      lp.hidden = false; U.qs('#vt-sim').classList.add('on');
      v.play(8); setPlaying(true); U.track('print_sim', { model: m.id });
    }
    function closePrint() { v.setClip(null); lp.hidden = true; U.qs('#vt-sim').classList.remove('on'); setPlaying(false); }
    hooks.clip = showClip; hooks.end = () => setPlaying(false);
    U.qs('#vt-sim').addEventListener('click', () => (lp.hidden ? openPrint() : closePrint()));
    U.qs('#lp-close').addEventListener('click', closePrint);
    playBtn.addEventListener('click', () => { if (v.playing()) { v.pause(); setPlaying(false); } else { v.play(8); setPlaying(true); } });
    range.addEventListener('input', () => { const k = range.value / layers; v.setClip(k); showClip(k); setPlaying(false); });
    range.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); playBtn.click(); } });

    /* ---------- your printer: the model inside its build volume, to scale ---------- */
    const sel = U.qs('#printer-sel'), chip = U.qs('#fit-chip'), cs = U.qs('#custom-size');
    const brands = [...new Set(C.PRINTERS.map(p => p.brand))];
    sel.innerHTML = `<option value="">No printer (plain plate)</option>` +
      brands.map(b => `<optgroup label="${U.esc(b)}">${C.PRINTERS.filter(p => p.brand === b).map(p => `<option value="${p.id}">${U.esc(p.brand + ' ' + p.name)} · ${p.w}×${p.d}×${p.h}</option>`).join('')}</optgroup>`).join('') +
      `<option value="custom">Custom size…</option>`;
    const sz = v.sizeMm();
    U.qs('#layer-count').textContent = Math.max(1, Math.round(sz.z / layerMm));
    U.qs('#bbox').textContent = `${sz.x} × ${sz.y} × ${sz.z} mm`;
    const store = { get() { try { return JSON.parse(localStorage.getItem('cadalogue.printer') || 'null'); } catch (e) { return null; } },
                    set(x) { try { x ? localStorage.setItem('cadalogue.printer', JSON.stringify(x)) : localStorage.removeItem('cadalogue.printer'); } catch (e) {} } };
    function currentPrinter() {
      if (sel.value === 'custom') {
        const n = id => Math.min(1000, Math.max(50, parseInt(U.qs(id).value, 10) || 0));
        return { id: 'custom', brand: '', name: 'Custom', w: n('#cs-w'), d: n('#cs-d'), h: n('#cs-h'), kind: 'box' };
      }
      return C.printer(sel.value) || null;
    }
    function applyPrinter(save) {
      const p = currentPrinter();
      cs.hidden = sel.value !== 'custom';
      const fits = v.setPrinter(p);
      const label = p ? (p.id === 'custom' ? `your ${p.w}×${p.d}×${p.h} mm printer` : `the ${p.brand} ${p.name}`) : '';
      chip.className = 'fit-chip ' + (p ? (fits ? 'ok' : 'bad') : '');
      chip.innerHTML = !p ? `${sz.x} × ${sz.y} × ${sz.z} mm` : fits
        ? `${U.ICONS.check || '✓'} Fits ${U.esc(label)}`
        : `Too big for ${U.esc(label)}`;
      U.qs('#fit-cell').textContent = !p ? 'Pick a printer' : fits ? 'Yes' : 'No, too big';
      if (save) { store.set(p ? (p.id === 'custom' ? p : { id: p.id }) : null); U.track('printer', { printer: p ? p.id : 'none' }); }
    }
    const saved = store.get();
    if (saved && saved.id === 'custom') { sel.value = 'custom'; U.qs('#cs-w').value = saved.w; U.qs('#cs-d').value = saved.d; U.qs('#cs-h').value = saved.h; }
    else if (saved && C.printer(saved.id)) sel.value = saved.id;
    else { U.qs('#cs-w').value = 256; U.qs('#cs-d').value = 256; U.qs('#cs-h').value = 256; }
    if (!U.qs('#cs-w').value) { U.qs('#cs-w').value = 256; U.qs('#cs-d').value = 256; U.qs('#cs-h').value = 256; }
    sel.addEventListener('change', () => applyPrinter(true));
    ['#cs-w', '#cs-d', '#cs-h'].forEach(id => U.qs(id).addEventListener('change', () => applyPrinter(true)));
    requestAnimationFrame(() => applyPrinter(false));
    addEventListener('themechange', e => v.setTheme(e.detail !== 'light'));
    U.qs('#viewer').addEventListener('pointerdown', () => { U.qs('#viewer-hint').style.opacity = 0; }, { once: true });
  }
  }

  /* ---------- the real thing, live from the libraries ---------- */
  U.qs('#real-title').textContent = `Real “${m.find}” models`;
  U.qs('#real-more').href = findUrl;
  const real = U.qs('#real');
  real.innerHTML = U.skeletons(4);
  U.api.search(m.find, 1).then(d => {
    const items = (d.results || []).filter(x => x.thumb).slice(0, 8);
    if (!items.length) throw new Error('empty');
    real.innerHTML = items.map((x, i) => U.liveCard(x, i, 'viewer')).join(''); U.hydrate(real);
  }).catch(() => { U.qs('#real-section').hidden = true; });

  /* ---------- other demo shapes ---------- */
  U.qs('#related').innerHTML = C.MODELS.filter(x => x.id !== m.id).map(x => [x, x.cat === m.cat ? 0 : 1]).sort((a, b) => a[1] - b[1]).slice(0, 10).map((x, i) => U.demoCard(x[0], i)).join('');
  U.hydrate();
  U.load3D().then(startViewer);
})();
