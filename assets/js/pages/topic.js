/* Topic pages (/s/...) are rendered by the Cloudflare Worker; this adds the shared header, footer and tracking. */
(function () {
  'use strict';
  const U = window.UI;
  U.shell('explore');
  const skip = document.querySelector('a.sr-only[href="#main"]');
  if (skip) skip.href = location.pathname + '#main'; // <base> would send it to the home page
  U.hydrate();
  const topic = location.pathname.split('/')[2] || 'index';
  U.qsa('a[data-source]').forEach(a => a.addEventListener('click', () => U.track('outbound_source', { source: a.dataset.source, from: 'topic', q: topic })));
})();
