/* The 3D viewer's box, toolbar, print slider and printer picker, shared by the demo shapes
 * (model.html) and the visitor's own files (viewer.html). Exposes window.ViewerUI.
 */
(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  const html = `
<div class="viewer reveal-scale" id="viewer">
  <div class="viewer-hint" id="viewer-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L3.8 15a1.5 1.5 0 0 1 2.4-1.8L8 15"/></svg>Drag to rotate · scroll to zoom</div>
  <div class="layer-panel" id="layer-panel" hidden>
    <div class="lp-read"><span class="lp-k">Layer</span><strong id="lp-layer">0</strong><span class="lp-of" id="lp-of">of 0</span></div>
    <input type="range" id="lp-range" min="0" max="100" value="0" step="1" aria-label="Print progress: drag to a layer">
    <div class="lp-read lp-small"><strong id="lp-pct">0%</strong><span id="lp-time"></span></div>
    <div class="lp-btns">
      <button class="vt-btn" id="lp-play" aria-label="Pause"></button>
      <button class="vt-btn" id="lp-close" aria-label="Show the finished model"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
  </div>
  <div class="viewer-toolbar">
    <div class="vt-group" id="vt-modes">
      <button class="vt-btn" id="vt-sim" title="Simulate the print"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 4.5v15l12-7.5Z"/></svg>Print it</button>
      <button class="vt-btn on" id="vt-layers" title="Show layer lines">Layers</button>
      <button class="vt-btn" id="vt-wire" title="Wireframe">Wire</button>
      <button class="vt-btn on" id="vt-plate" title="Build plate">Plate</button>
      <button class="vt-btn on" id="vt-auto" title="Auto-rotate">Spin</button>
      <button class="vt-btn" id="vt-reset" title="Reset view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg></button>
    </div>
    <div class="vt-group swatches" id="swatches" aria-label="Filament colour"></div>
  </div>
</div>
<div class="printer-row reveal" id="printer-row">
  <label for="printer-sel">Your printer</label>
  <select id="printer-sel"></select>
  <span class="custom-size" id="custom-size" hidden>
    <input type="number" id="cs-w" min="50" max="1000" step="1" aria-label="Width in mm"> ×
    <input type="number" id="cs-d" min="50" max="1000" step="1" aria-label="Depth in mm"> ×
    <input type="number" id="cs-h" min="50" max="1000" step="1" aria-label="Height in mm"> mm
  </span>
  <span class="fit-chip" id="fit-chip" role="status"></span>
</div>`;

  /* mm with one decimal only when it's a small part */
  U.mm3 = s => { const f = n => n < 100 ? Math.round(n * 10) / 10 : Math.round(n); return { x: f(s.x), y: f(s.y), z: f(s.z) }; };

  /** Start the viewer. D = CAD3D (or null), m = a demo shape or {}.
      o = { layerMm, color, id, onSize({x,y,z,layers}), onFit(printer, fits), mesh, longest } */
  function mount(D, m, o) {
    let v = null;
    const sw = U.qs('#swatches');
    const FILAMENTS = [o.color, '#e9ecef', '#2b2d42', '#ff6b35', '#2ec4b6', '#7b61ff', '#f72585', '#ffb703'].filter((c, i, a) => a.indexOf(c) === i).slice(0, 7);
    sw.innerHTML = FILAMENTS.map((c, i) => `<button class="swatch ${i ? '' : 'on'}" style="--c:${c}" data-c="${c}" aria-label="Filament ${c}"></button>`).join('');
    if (U.TOUCH) U.qs('#viewer-hint').lastChild.textContent = 'Swipe to spin · pinch to zoom';
    const hooks = {};
    if (D) {
      try {
        v = D.viewer(U.qs('#viewer'), m, { mesh: o.mesh, longest: o.longest, color: o.color, onClip: k => hooks.clip && hooks.clip(k), onPlayEnd: () => hooks.end && hooks.end() });
      } catch (e) { console.error(e); }
    }
    if (!v) {
      U.qs('#viewer').insertAdjacentHTML('beforeend', `<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">3D preview needs WebGL.</div>`);
      U.qs('.viewer-toolbar').hidden = true;
      U.qs('#printer-row').hidden = true;
      return null;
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
      let layerMm = o.layerMm;
      const layerCount = () => Math.max(1, Math.round(v.realMm().z / layerMm));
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
        layers = layerCount();
        range.max = layers; U.qs('#lp-of').textContent = 'of ' + layers;
        lp.hidden = false; U.qs('#vt-sim').classList.add('on');
        v.play(8); setPlaying(true); U.track('print_sim', { model: o.id });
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
      let sz;
      function sized() {
        sz = o.mesh ? U.mm3(v.realMm()) : v.sizeMm();
        if (o.onSize) o.onSize({ x: sz.x, y: sz.y, z: sz.z, layers: layerCount() });
      }
      sized();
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
        if (o.onFit) o.onFit(p, fits);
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
      return {
        viewer: v, printer: currentPrinter,
        /* after the model, its size or the layer height changed */
        refresh(layer) { if (layer) layerMm = layer; closePrint(); sized(); applyPrinter(false); },
        stopSpin() { const b = U.qs('#vt-auto'); if (b.classList.contains('on')) b.click(); }
      };
    }
  }

  window.ViewerUI = { html, mount };
})();
