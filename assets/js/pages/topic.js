/* Topic pages (/s/...) are rendered by the Cloudflare Worker; this adds the shared header, footer and tracking. */
(function () {
  'use strict';
  const U = window.UI;
  U.shell('explore');
  const skip = document.querySelector('a.sr-only[href="#main"]');
  if (skip) skip.href = location.pathname + '#main'; // <base> would send it to the home page
  U.hydrate();
  U.qsa('a[data-source]').forEach(a => { a.dataset.from = 'topic'; });
})();
