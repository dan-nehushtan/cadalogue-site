(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('explore');

  const id = new URLSearchParams(location.search).get('id');
  const m = C.model(id) || C.MODELS[0];
  document.title = `${m.title} · 3D viewer demo · CADalogue`;
  U.qs('#crumbs').innerHTML = `<a href="index.html">Home</a><span>/</span><span>3D viewer</span><span>/</span><span>${U.esc(m.title)}</span>`;

  U.qs('#viewer-slot').innerHTML = window.ViewerUI.html;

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
      <ul class="try-list"><li><b>Your own file:</b> <a href="viewer.html" style="text-decoration:underline">open an STL</a> and see if it fits.</li><li><b>Your printer:</b> pick it under the model to see the shape inside it, to scale.</li><li><b>Print it:</b> drag the slider to any layer to see the print half done.</li><li><b>Layers, Wire, Spin</b> and the filament colours change the view.</li></ul></div>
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
  function startViewer(D) {
    window.ViewerUI.mount(D, m, {
      layerMm: parseFloat(m.layer) || 0.2, color: m.color, id: m.id,
      onSize(s) { U.qs('#bbox').textContent = `${s.x} × ${s.y} × ${s.z} mm`; U.qs('#layer-count').textContent = s.layers; },
      onFit(p, fits) { U.qs('#fit-cell').textContent = !p ? 'Pick a printer' : fits ? 'Yes' : 'No, too big'; }
    });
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
