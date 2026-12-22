(function () {
  'use strict';
  const U = window.UI;
  U.shell('about');
  U.hydrate();

  // Contact form → Web3Forms → the CADalogue inbox (the address never appears on the site).
  const form = U.qs('#contact-form'); if (!form) return;
  const status = U.qs('#cf-status'), btn = U.qs('#cf-send');
  const say = (msg, kind) => { status.textContent = msg; status.className = 'cf-status ' + (kind || ''); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    if (f.get('botcheck')) return;
    const name = (f.get('name') || '').trim(), email = (f.get('email') || '').trim(), message = (f.get('message') || '').trim();
    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Please add your name, a valid email and a message.', 'err'); return; }
    if (!U.CONFIG.formKey) { say('The form is being set up. Please message us on Instagram for now.', 'err'); return; }
    btn.disabled = true; say('Sending…');
    try {
      // Plain form post (no custom headers) so the browser sends it without a CORS preflight.
      const body = new FormData();
      Object.entries({ access_key: U.CONFIG.formKey, subject: 'CADalogue: ' + f.get('topic'), from_name: 'CADalogue website', name, email, topic: f.get('topic'), message }).forEach(([k, v]) => body.append(k, v));
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.success) throw new Error(d.message || r.status);
      form.reset(); say('Thanks! Message sent. We’ll get back to you soon.', 'ok');
      U.track('contact', { topic: f.get('topic') });
    } catch (err) {
      say('Couldn’t send just now. Please try again, or message us on Instagram.', 'err');
    } finally { btn.disabled = false; }
  });
})();
