// Fills any element with data-hm-stat="venues|verified|countries|cities" with the live number.
// Usage on any page:  <span data-hm-stat="venues">70,000+</span> … <script src="/hm/config.js"></script><script src="/hm/stats.js" defer></script>
// The text inside the element is the fallback shown if the request fails (never "0").
(async () => {
  const els = document.querySelectorAll('[data-hm-stat]');
  if (!els.length || !window.HM_CONFIG) return;
  const C = window.HM_CONFIG;
  try {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/site_stats`, {
      method: 'POST',
      headers: { apikey: C.publishableKey, authorization: `Bearer ${C.publishableKey}`, 'content-type': 'application/json' },
      body: '{}',
    });
    if (!r.ok) return;
    const s = await r.json();
    const fmt = new Intl.NumberFormat(document.documentElement.lang || 'en');
    els.forEach((el) => {
      const n = s[el.getAttribute('data-hm-stat')];
      if (typeof n === 'number' && n > 0) el.textContent = fmt.format(n);
    });
  } catch { /* keep the fallback text */ }
})();
