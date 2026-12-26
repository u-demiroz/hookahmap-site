// Pure helpers for building sitemap.xml. No network, no file system: tested by scripts/sitemap.test.mjs.

export const BASE = 'https://www.hookahmap.app';

// Same rule as the city page itself (hm/city.html): anything else renders "Not found".
export const SLUG_RE = /^[a-z0-9-]{1,64}$/;

// Google accepts up to 50,000 URLs per sitemap file; stay well below.
export const MAX_URLS = 45000;

export const STATIC_PAGES = ['/', '/cities.html', '/terms.html', '/privacy.html', '/delete-account.html'];

const escapeXml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// Pull the public values out of hm/config.js (the same file the pages load), so the script
// never carries its own copy of the URL or key.
export function parseConfig(source) {
  const pick = (name) => {
    const m = source.match(new RegExp(`${name}\\s*:\\s*'([^']+)'`));
    if (!m) throw new Error(`hm/config.js: ${name} not found`);
    return m[1];
  };
  const supabaseUrl = pick('supabaseUrl');
  const publishableKey = pick('publishableKey');
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(supabaseUrl)) throw new Error('hm/config.js: unexpected supabaseUrl');
  // Refuse anything that is not a publishable key (a secret or service_role key must never be used here).
  if (!publishableKey.startsWith('sb_publishable_')) throw new Error('hm/config.js: not a publishable key');
  return { supabaseUrl, publishableKey };
}

// cities: rows of { slug, venue_count } from cities_v. Keeps valid slugs with at least
// minVenues venues, most venues first, each slug once, at most MAX_URLS in total.
export function pickCities(cities, minVenues) {
  const seen = new Set();
  return [...cities]
    .filter((c) => c && typeof c.slug === 'string' && SLUG_RE.test(c.slug) && Number(c.venue_count) >= minVenues)
    .sort((a, b) => Number(b.venue_count) - Number(a.venue_count) || a.slug.localeCompare(b.slug))
    .filter((c) => (seen.has(c.slug) ? false : seen.add(c.slug)))
    .slice(0, MAX_URLS - STATIC_PAGES.length)
    .map((c) => c.slug);
}

// staticPages: [{ path, lastmod? }] ; citySlugs: ['istanbul', ...]
// City pages carry no lastmod: we do not know when a city's list last changed, and a wrong
// lastmod teaches Google to ignore the field.
export function renderSitemap(staticPages, citySlugs) {
  const url = (loc, lastmod) =>
    `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ''}</url>`;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...staticPages.map((p) => url(BASE + p.path, p.lastmod)),
    ...citySlugs.map((s) => url(`${BASE}/city/${s}`)),
    '</urlset>',
    '',
  ];
  return lines.join('\n');
}
