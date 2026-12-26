/* STL and 3MF viewer: the visitor's own file, inside their own printer. Everything happens in the browser;
 * the file, its name and its contents are never sent anywhere (analytics only says "a file was opened"). */
(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('viewer');

  const MAX_MB = U.TOUCH ? 100 : 250, COLOR = '#ff6b35', PLA = 1.24; // g per cm³
  const EXAMPLE = C.model('model-rocket');
  U.qs('#viewer-slot').innerHTML = window.ViewerUI.html;
  const box = U.qs('#viewer'), row = U.qs('#printer-row'), info = U.qs('#own-info');
  box.classList.add('waiting'); row.hidden = true;
  box.insertAdjacentHTML('beforeend', `
    <div class="drop" id="drop">
      <div class="drop-in" id="drop-in"></div>
    </div>
    <input type="file" id="file" class="sr-file" ${U.TOUCH ? '' : 'accept=".stl,.3mf"'} aria-label="STL or 3MF file" tabindex="-1">`);
  const drop = U.qs('#drop'), dropIn = U.qs('#drop-in'), input = U.qs('#file');

  /* ---------- what's open ---------- */
  let ui = null, mesh = null, name = '', example = false, unit = 1, scale = 100, layer = 0.2, job = 0, worker = null, fit = null;
  let mf = null, source = null; // a 3MF with several things in it: what's in it, and the worker that still holds it
  const longest = () => Math.max(mesh.size.x, mesh.size.y, mesh.size.z) * unit * scale / 100;
  const nf = new Intl.NumberFormat('en-GB');

  /* ---------- the drop area ---------- */
  function showStart(error) {
    drop.className = 'drop' + (error ? ' has-error' : '');
    dropIn.innerHTML = `<span class="drop-ic">${U.ICONS.cube}</span>
      ${error ? `<p class="drop-err" role="alert">${U.esc(error)}</p>` : `<h2>${U.TOUCH ? 'Open an STL or 3MF' : 'Drop an STL or 3MF here'}</h2>`}
      <div class="drop-btns"><button class="btn btn-primary" id="pick">Choose a file</button><button class="btn btn-ghost" id="example">Try an example</button>${mesh ? '<button class="btn btn-ghost" id="back">Back</button>' : ''}</div>
      <p class="drop-note">Never uploaded. It stays on your device.</p>`;
    drop.hidden = false;
  }
  function showBusy(text) { drop.className = 'drop busy'; dropIn.innerHTML = `<span class="drop-spin" aria-hidden="true"></span><p role="status">${U.esc(text)}</p>`; drop.hidden = false; }
  box.addEventListener('click', e => {
    const id = (e.target.closest('button') || {}).id;
    if (id === 'pick') input.click();
    else if (id === 'example') openExample();
    else if (id === 'back') drop.hidden = true;
  });
  input.addEventListener('change', () => { const f = input.files[0]; input.value = ''; if (f) openFile(f, 'button'); });

  // a file can be dropped anywhere on the page
  let over = 0, before = null;
  const hasFile = e => e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
  const endDrag = () => { over = 0; if (before) { drop.className = before.cls; drop.hidden = before.hidden; dropIn.innerHTML = before.html; before = null; } };
  addEventListener('dragenter', e => {
    if (!hasFile(e)) return; e.preventDefault();
    if (++over === 1) { before = { cls: drop.className, hidden: drop.hidden, html: dropIn.innerHTML }; drop.className = 'drop over'; dropIn.innerHTML = `<span class="drop-ic">${U.ICONS.cube}</span><h2>Let go to open it</h2>`; drop.hidden = false; }
  });
  addEventListener('dragover', e => { if (hasFile(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  addEventListener('dragleave', e => { if (hasFile(e) && --over <= 0) endDrag(); });
  addEventListener('drop', e => { if (!hasFile(e)) return; e.preventDefault(); endDrag(); const f = e.dataTransfer.files[0]; if (f) { box.scrollIntoView({ block: 'nearest' }); openFile(f, 'drop'); } });

  /* ---------- opening ---------- */
  function problem(f) {
    const ext = (/\.([a-z0-9]+)$/i.exec(f.name) || [])[1]; const e = (ext || '').toLowerCase();
    if (e === 'zip' || e === 'rar' || e === '7z') return 'That’s a compressed folder. Unzip it first, then open the STL or 3MF inside.';
    if (['step', 'stp', 'obj', 'f3d', 'iges', 'igs', 'scad', 'gcode'].includes(e)) return `This viewer reads STL and 3MF files, not ${e.toUpperCase()}. Open it in your slicer or CAD program and export one of those.`;
    if (!f.size) return 'That file is empty.';
    if (f.size > MAX_MB * 1048576) return `That file is ${nf.format(Math.round(f.size / 1048576))} MB. The most this viewer can open here is ${MAX_MB} MB.`;
    return '';
  }
  function openFile(f, from) {
    stop();
    const bad = problem(f);
    if (bad) { showStart(bad); return; }
    showBusy('Reading your file…');
    read({ file: f, touch: U.TOUCH }, { name: f.name, example: false, from });
  }
  async function openExample() {
    stop(); const my = job;
    showBusy('Loading the example…');
    const D = await U.load3D();
    if (my !== job) return;
    if (!D) { showStart('The 3D viewer couldn’t load. Check your connection and try again.'); return; }
    read({ raw: D.toMesh(EXAMPLE, 240) }, { name: 'Example: model rocket', example: true, from: 'example' });
  }
  function stop() { job++; if (worker) { worker.terminate(); worker = null; } const s = U.qs('#own-view'); if (s && mf) s.value = mf.view; }
  function read(msg, meta) {
    const my = job, w = worker = new Worker('assets/js/stl-worker.js'), engine = U.load3D();
    const failed = (kind, is3mf) => { if (my !== job) return; stop(); showStart(ERRORS[kind] || `That doesn’t look like a working ${is3mf || /\.3mf$/i.test(meta.name) ? '3MF' : 'STL'} file. Try exporting it again.`); };
    w.onerror = () => failed('unreadable');
    w.onmessage = async e => {
      if (my !== job) return;
      if (!e.data.ok) { failed(e.data.error, e.data.is3mf); return; }
      const D = await engine;
      if (my !== job) return;
      if (!D) { showStart('The 3D viewer couldn’t load. Check your connection and try again.'); return; }
      worker = null;
      if (source) { source.terminate(); source = null; }
      mesh = e.data; mf = mesh.mf || null; name = meta.name; example = meta.example; unit = 1; scale = 100;
      if (mf && mf.views.length > 1) source = w; else w.terminate();
      show(D);
      U.track('open_stl', { from: meta.from, type: mf ? '3mf' : 'stl' });
    };
    w.postMessage(msg, msg.raw ? [msg.raw.buffer] : []);
  }

  const ERRORS = {
    memory: 'That model is too detailed for this device’s memory.' + (U.TOUCH ? ' Try it on a computer.' : ''),
    sliced: 'This 3MF is already sliced: it holds instructions for one printer, not the model. Open the project it was made from instead.',
    empty: 'There’s no model in that file.',
    locked: 'That 3MF is protected with a password, so it can’t be read here.',
    browser: 'This browser is too old to open 3MF files. Update it, or export an STL instead.',
    offline: 'The 3MF reader couldn’t load. Check your connection and try again.'
  };
  /* another plate or part of the same 3MF */
  function openView(i) {
    stop(); const my = job, w = source;
    showBusy('Opening…');
    const failed = kind => { if (my !== job) return; stop(); showStart(ERRORS[kind] || 'That part couldn’t be read.'); };
    w.onerror = () => failed();
    w.onmessage = e => {
      if (my !== job) return;
      if (!e.data.ok) { failed(e.data.error === 'empty' ? 'nothing' : e.data.error); return; }
      const held = document.activeElement && document.activeElement.id === 'own-view';
      mesh = e.data; mf = mesh.mf; show(window.CAD3D);
      if (held) U.qs('#own-view').focus();
    };
    w.postMessage({ view: i });
  }

  /* ---------- showing it ---------- */
  function show(D) {
    drop.hidden = true; drop.className = 'drop'; box.classList.remove('waiting'); row.hidden = false;
    renderInfo();
    if (ui) { ui.viewer.setMesh(mesh, longest()); ui.refresh(); }
    else {
      ui = window.ViewerUI.mount(D, {}, { mesh, longest: longest(), color: COLOR, layerMm: layer, id: 'own', onSize, onFit });
      if (!ui) { mesh = null; info.innerHTML = ''; return; }
    }
    // very detailed files: don't keep a phone busy with a turning model
    if (mesh.tris > (U.TOUCH ? 200000 : 1500000)) ui.stopSpin();
  }
  function renderInfo() {
    info.innerHTML = `
      <h2 class="own-name"></h2>
      ${mf && mf.views.length > 1 ? '<label class="own-show">Show <select id="own-view"></select></label>' : ''}
      <div class="own-fit" id="own-fit" aria-live="polite"></div>
      <div class="own-tools">
        ${mf ? '' : `<label>File is in <select id="own-unit"><option value="1">millimetres</option><option value="10">centimetres</option><option value="25.4">inches</option><option value="1000">metres</option></select></label>`}
        <label>Scale <span class="own-pct"><input type="number" id="own-scale" min="1" max="10000" step="any" value="${scale}"> %</span></label>
        <label>Layer height <select id="own-layer">${[0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32].map(x => `<option value="${x}" ${x === layer ? 'selected' : ''}>${x.toFixed(2)} mm</option>`).join('')}</select></label>
        ${mf && mf.group ? '' : `<div class="own-tip"><button class="btn btn-ghost btn-sm" id="tip-f">${U.ICONS.rotate}Tip forward</button><button class="btn btn-ghost btn-sm" id="tip-s">${U.ICONS.rotate}Tip sideways</button></div>`}
      </div>
      <table class="spec-table">
        ${mf && mf.group ? `<tr><td>Parts</td><td>${nf.format(mf.count)}</td></tr>` : ''}
        <tr><td>${mf && mf.group ? 'Size together' : 'Size'}</td><td id="own-size"></td></tr>
        <tr><td>Layers</td><td id="own-layers"></td></tr>
        ${example ? '' : '<tr><td>Weight if solid, in PLA</td><td id="own-weight"></td></tr>'}
        <tr><td>Triangles</td><td>${nf.format(mesh.tris)}</td></tr>
      </table>
      ${mf && mf.cuts ? '<p class="own-hint">This file has cut-out shapes added in a slicer. They aren’t shown here.</p>' : ''}
      <div class="actions"><button class="btn btn-primary" id="own-open">Open another file</button><a class="btn btn-ghost" href="explore.html">Find models</a></div>`;
    U.qs('.own-name').textContent = name;
    const pick = U.qs('#own-view');
    if (pick) {
      const opts = kind => mf.views.map((v, i) => { if (v.kind !== kind) return null; const o = new Option(v.label, i); return o; }).filter(Boolean);
      pick.append(...opts('group'));
      const parts = opts('part'), g = document.createElement('optgroup'); g.label = 'One part'; g.append(...parts); if (parts.length) pick.append(g);
      pick.value = mf.view;
      pick.addEventListener('change', () => openView(+pick.value));
    }
    if (!mf) U.qs('#own-unit').addEventListener('change', e => { unit = +e.target.value; resized(); });
    U.qs('#own-scale').addEventListener('change', e => setScale(+e.target.value));
    U.qs('#own-layer').addEventListener('change', e => { layer = +e.target.value; ui.refresh(layer); });
    if (U.qs('#tip-f')) { U.qs('#tip-f').addEventListener('click', () => tip('f')); U.qs('#tip-s').addEventListener('click', () => tip('s')); }
    U.qs('#own-open').addEventListener('click', () => input.click());
  }
  function setScale(p) { scale = Math.min(10000, Math.max(1, p || 100)); U.qs('#own-scale').value = scale; resized(); }
  function resized() { ui.viewer.setLongest(longest()); ui.refresh(); }
  /* a quarter turn onto another side: f = front/back, s = left/right */
  function tip(way) {
    for (const a of [mesh.pos, mesh.nor]) for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2];
      if (way === 'f') { a[i + 1] = -z; a[i + 2] = y; } else { a[i] = -y; a[i + 1] = x; }
    }
    const s = mesh.size;
    mesh.size = way === 'f' ? { x: s.x, y: s.z, z: s.y } : { x: s.y, y: s.x, z: s.z };
    ui.viewer.setMesh(mesh, longest()); ui.refresh();
  }

  function onSize(s) {
    U.qs('#own-size').textContent = `${s.x} × ${s.y} × ${s.z} mm`;
    U.qs('#own-layers').textContent = nf.format(s.layers);
    const w = U.qs('#own-weight');
    if (w) { const g = mesh.vol * Math.pow(unit * scale / 100, 3) / 1000 * PLA; w.textContent = g < 10 ? g.toFixed(1) + ' g' : g < 10000 ? nf.format(Math.round(g)) + ' g' : nf.format(Math.round(g / 1000)) + ' kg'; }
  }
  /* the biggest it could be in printer p, as a multiple of its current size */
  const room = (x, y, z, p) => Math.min(p.h / z, window.CAD3D.bestTurn(x, y, p).r);
  function onFit(p, fits) {
    const el = U.qs('#own-fit'), k = unit * scale / 100, x = mesh.size.x * k, y = mesh.size.z * k, z = mesh.size.y * k; // x × y footprint, z height
    const big = Math.max(x, y, z), hint = unit === 1 && scale === 100 && big < 8 ? `<p class="own-hint">This is very small. ${mf ? 'If that looks wrong, it may have been exported in the wrong unit: change the scale.' : 'If that looks wrong, the file may be in inches or metres: change “File is in”.'}</p>` : '';
    fit = null;
    if (!p) { el.className = 'own-fit'; el.innerHTML = `<strong>Which printer do you have?</strong><p>Pick it under the model to see if this fits.</p>${hint}`; return; }
    const label = p.id === 'custom' ? 'your printer' : `the ${p.brand} ${p.name}`, r = room(x, y, z, p);
    const max = Math.floor(scale * r * 10) / 10;
    if (mf && mf.group) { groupFit(el, p, fits, label, k); return; }
    if (fits) {
      el.className = 'own-fit ok';
      el.innerHTML = `<strong>${U.ICONS.check}It fits ${U.esc(label)}</strong><p>${max >= scale * 1.01 ? `You could print it at up to ${nf.format(max)}%.` : 'Only just: there’s no room to spare.'}</p>${hint}`;
      return;
    }
    // would lying on another side be enough?
    const way = room(x, z, y, p) >= 1 ? 'f' : room(z, y, x, p) >= 1 ? 's' : '';
    el.className = 'own-fit bad';
    el.innerHTML = `<strong>Too big for ${U.esc(label)}</strong><p>${way ? 'It fits if you lay it on another side.' : max >= 1 ? `It fits at ${nf.format(max)}% of its size.` : 'Check the unit: this looks far too large.'}</p>
      <div class="own-fix">${way ? '<button class="btn btn-primary btn-sm" data-fix="tip">Lay it down</button>' : ''}${max >= 1 ? `<button class="btn ${way ? 'btn-ghost' : 'btn-primary'} btn-sm" data-fix="scale">Shrink to ${nf.format(max)}%</button>` : ''}</div>`;
    fit = { way, max };
  }
  /* several parts laid out together: if they don't fit as a set, does each one fit alone? */
  function groupFit(el, p, fits, label, k) {
    el.className = 'own-fit ' + (fits ? 'ok' : 'bad');
    if (fits) { el.innerHTML = `<strong>${U.ICONS.check}It all fits ${U.esc(label)}</strong><p>All ${nf.format(mf.count)} parts, laid out as they are in the file.</p>`; return; }
    const can = (s, a, b, c) => room(s[a] * k, s[b] * k, s[c] * k, p) >= 1;
    const big = mf.inside.filter(q => !can(q.size, 'x', 'y', 'z') && !can(q.size, 'x', 'z', 'y') && !can(q.size, 'z', 'y', 'x'));
    if (!big.length) { el.className = 'own-fit part'; el.innerHTML = `<strong>Too big together, fine one by one</strong><p>Laid out like this, the parts don’t fit ${U.esc(label)}. Each part fits on its own, so rearrange them in your slicer or print them in batches.</p>`; return; }
    el.innerHTML = `<strong>Too big for ${U.esc(label)}</strong><p>${big.length === 1 ? 'One part is' : `${nf.format(big.length)} parts are`} too big even alone. The rest would fit.</p>
      <div class="own-fix"><button class="btn btn-primary btn-sm" data-view="${big[0].view}">Show ${big.length === 1 ? 'that part' : 'the first one'}</button></div>`;
    if (big.length === mf.inside.length) el.querySelector('p').textContent = 'None of the parts fit, even alone.';
  }
  info.addEventListener('click', e => {
    const s = e.target.closest('[data-view]'); if (s) { openView(+s.dataset.view); return; }
    const b = e.target.closest('[data-fix]'); if (!b || !fit) return;
    if (b.dataset.fix === 'tip') tip(fit.way); else setScale(fit.max);
  });

  showStart();
  info.innerHTML = `<div class="get-panel"><h3>What you’ll see</h3><ul class="try-list">
    <li><b>Its real size</b> in millimetres, and roughly what it weighs.</li>
    <li><b>Whether it fits,</b> drawn to scale inside any of ${C.PRINTERS.length} printers or your own bed size.</li>
    <li><b>How to make it fit:</b> lay it down or shrink it, in one tap.</li>
    <li><b>The print, layer by layer:</b> stop at any height to see inside.</li></ul></div>`;
  U.hydrate();
})();
