// Home: live venue count + top cities from the HookahMap database (falls back to /stats.json).
(function () {
  const fmt = (n) => new Intl.NumberFormat(window.HM_LANG || 'en').format(n);
  async function rpc(fn, body) {
    const C = window.HM_CONFIG; if (!C) throw new Error('no config');
    const r = await fetch(`${C.supabaseUrl}/rest/v1/${fn}`, { method: body ? 'POST' : 'GET', headers: { apikey: C.publishableKey, authorization: `Bearer ${C.publishableKey}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(String(r.status)); return r.json();
  }
  function li(name, n, href) {
    const a = document.createElement('a'); a.href = href;
    const b = document.createElement('b'); b.textContent = name; b.style.fontWeight = '600';
    const s = document.createElement('span'); s.textContent = fmt(n);
    a.append(b, s); const l = document.createElement('li'); l.append(a); return l;
  }
  async function load() {
    const list = document.getElementById('top-cities'); const count = document.getElementById('count');
    try {
      const s = await rpc('rpc/site_stats', {}); if (s.venues > 0) count.textContent = fmt(s.venues);
      const cities = await rpc('cities_v?select=slug,name,venue_count&order=venue_count.desc&limit=12');
      list.replaceChildren(...cities.map((c) => li(c.name, c.venue_count, `/city/${c.slug}`)));
    } catch {
      try {
        const d = await (await fetch('/stats.json')).json();
        if (d.total > 0) count.textContent = fmt(d.total) + '+';
        list.replaceChildren(...(d.cities || []).slice(0, 12).map((c) => li(c.city, c.count, '/cities.html')));
      } catch {}
    }
  }
  document.addEventListener('hm:lang', () => { if (!load.done) { load.done = true; load(); } });
})();
