// City page (/city/<slug>), shared by hm/city.html and the generated static pages in /city/<slug>/index.html.
// Loads the full, current list and replaces whatever is in #app. A static page (data-slug on #app) already shows
// a partial list, so when the request fails or finds nothing that list simply stays.
(async () => {
  const { T, rpc, el, lastSegment, badge, storeLinks, ownerCard } = HM;
  const app = document.getElementById('app');
  const isStatic = Boolean(app.dataset.slug);
  const fail = (text) => { if (!isStatic) app.replaceChildren(el('p', {}, text)); };
  const slug = app.dataset.slug || lastSegment();
  if (!/^[a-z0-9-]{1,64}$/.test(slug)) { fail(T.notFound); return; }
  try {
    const d = await rpc('city_page', { p_slug: slug });
    if (!d || (isStatic && !d.venues.length)) { fail(T.notFound); return; }
    document.title = `Hookah lounges in ${d.city.name} — HookahMap`;
    if (d.venues.length) {
      const n = d.venues.length >= 50 ? '50+' : String(d.venues.length);
      const desc = `Hookah lounges and shisha cafés in ${d.city.name}: ${n} ${n === '1' ? 'venue' : 'venues'} on HookahMap (verified, likely and unverified) with ratings and addresses.`;
      document.querySelector('meta[name="description"]').setAttribute('content', desc);
    }
    if (!document.querySelector('link[rel="canonical"]')) {
      document.head.append(el('link', { rel: 'canonical', href: `https://www.hookahmap.app/city/${d.city.slug}` }));
    }
    app.replaceChildren(el('h1', {}, d.city.name), storeLinks(),
      el('ul', {}, ...d.venues.map((v) => el('li', { class: 'card' }, el('a', { href: `/venue/${v.id}` }, el('strong', {}, v.name)), el('div', { class: 'badge' }, badge(v.verification) + (v.rating_avg ? ` · ★ ${v.rating_avg}` : '')), v.address ? el('div', { class: 'muted' }, v.address) : null))),
      ownerCard(T.ownCity.replace('{city}', d.city.name)));
  } catch { fail(T.error); }
})();
