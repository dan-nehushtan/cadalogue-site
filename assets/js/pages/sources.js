(function () {
  'use strict';
  const C = window.CATALOG, U = window.UI;
  U.shell('sources');

  U.qs('#src-grid').innerHTML = C.SOURCES.map((s, i) => {
    const n = C.MODELS.filter(m => m.source === s.id || m.alsoOn.includes(s.id)).length;
    return `<article class="src-card reveal" style="--h:${s.hue};--d:${(i % 2) * 0.08}s">
      <div class="src-card-head">${U.srcMono(s, 'lg')}<div><h3>${U.esc(s.name)}</h3><a class="url" href="${s.url}" target="_blank" rel="noopener">${s.url.replace(/^https?:\/\/(www\.)?/, '')}</a></div></div>
      <p>${U.esc(s.blurb)}</p>
      <div class="row">${s.strengths.map(t => `<span class="tag">${U.esc(t)}</span>`).join('')}</div>
      <div class="foot"><span>Formats: ${s.formats.join(' · ')}</span>
        <span style="display:flex;gap:8px"><a class="btn btn-ghost btn-sm" href="explore.html?src=${s.id}">${n} in catalogue</a><a class="btn btn-ghost btn-sm" href="${s.url}" target="_blank" rel="noopener">Visit ${U.ICONS.out}</a></span></div>
    </article>`;
  }).join('');

  const input = U.qs('#src-q'), out = U.qs('#src-results');
  function show() {
    const q = input.value.trim();
    if (!q) { out.hidden = true; return; }
    out.hidden = false;
    const local = U.search(q).length;
    out.innerHTML = `<div class="everywhere-head"><div><h3>“${U.esc(q)}” on every library</h3><p>Each link opens that site's own results in a new tab.</p></div>
      <a class="btn btn-ghost btn-sm" href="explore.html?q=${encodeURIComponent(q)}">${local} in CADalogue →</a></div>
      <div class="src-links">${C.SOURCES.map((s, i) => `<a class="src-link" style="--h:${s.hue};animation:fade-up .4s ${i * 0.04}s both" href="${C.searchUrl(s, q)}" target="_blank" rel="noopener">${U.srcMono(s)}${U.esc(s.name)}${U.ICONS.out}</a>`).join('')}</div>`;
  }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(show, 200); });
  U.qs('#src-form').addEventListener('submit', e => { e.preventDefault(); show(); });
  U.hydrate();
})();
