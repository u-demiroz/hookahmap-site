// Pure helpers for the static city pages (/city/<slug>/index.html). No network, no file system.
// The data comes from the database function static_city_pages (migration 0056 in the app repository), which only
// returns venues whose name may be stored in a static file. This module checks the answer again before writing.
import { BASE, SLUG_RE } from './sitemap.mjs';

export const MAX_CITIES = 200;
export const MAX_VENUES = 50;
// Origins we may copy into static text. Anything else (or no origin at all) is never written.
export const ALLOWED_SOURCES = ['osm', 'owner', 'member'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LABEL = { VERIFIED_HOOKAH: 'Verified', LIKELY_HOOKAH: 'Likely' };

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Store and panel links live in hm/config.js; read them from there instead of keeping a copy.
export function parseLinks(source) {
  const pick = (name) => {
    const m = source.match(new RegExp(`${name}\\s*:\\s*'(https://[^']+)'`));
    if (!m) throw new Error(`hm/config.js: ${name} not found`);
    return m[1];
  };
  return { appStore: pick('appStore'), playStore: pick('playStore'), venuePanel: pick('venuePanel') };
}

// Keeps well-formed cities (valid, unique slug) with at least minVenues allowed venues.
export function cleanCities(rows, minVenues) {
  if (!Array.isArray(rows)) throw new Error('static_city_pages: unexpected response');
  const seen = new Set();
  const out = [];
  for (const c of rows) {
    if (!c || typeof c.slug !== 'string' || !SLUG_RE.test(c.slug) || seen.has(c.slug)) continue;
    if (typeof c.name !== 'string' || !c.name.trim() || !Array.isArray(c.venues)) continue;
    const venues = c.venues
      .filter((v) => v && UUID_RE.test(v.id) && typeof v.name === 'string' && v.name.trim() && ALLOWED_SOURCES.includes(v.source))
      .slice(0, MAX_VENUES)
      .map((v) => ({ id: v.id, name: v.name.trim(), verification: v.verification, source: v.source }));
    if (venues.length < minVenues) continue;
    seen.add(c.slug);
    out.push({ slug: c.slug, name: c.name.trim(), venues });
    if (out.length === MAX_CITIES) break;
  }
  return out;
}

// The full list (every venue, with addresses) still comes from hm/city.js once the page runs.
// No date in the file: an unchanged city must produce an unchanged file.
export function renderCityPage(city, links) {
  const name = escapeHtml(city.name);
  const items = city.venues.map((v) =>
    `<li class="card"><a href="/venue/${v.id}"><strong>${escapeHtml(v.name)}</strong></a><div class="badge">${LABEL[v.verification] ?? 'Unverified'}</div></li>`);
  const osm = city.venues.some((v) => v.source === 'osm')
    ? '\n<p class="muted">Venue data © <a class="muted" href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a></p>' : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hookah lounges in ${name} — HookahMap</title><meta name="description" content="Hookah lounges and shisha cafés in ${name} on HookahMap, each marked as verified, likely or unverified."><meta name="robots" content="index,follow"><link rel="canonical" href="${BASE}/city/${city.slug}"><link rel="stylesheet" href="/hm/style.css">
<script src="/hm/config.js"></script><script src="/hm/hm.js"></script></head>
<body><main><a class="logo" href="/">HookahMap</a><div id="app" data-slug="${city.slug}">
<h1>${name}</h1>
<div class="stores"><a class="btn" href="${escapeHtml(links.appStore)}" rel="noopener">App Store</a><a class="btn" href="${escapeHtml(links.playStore)}" rel="noopener">Google Play</a></div>
<ul>
${items.join('\n')}
</ul>${osm}
<div class="card owner"><p class="muted">Own a venue in ${name}? Add it or claim it for free.</p><a class="btn sec" href="${escapeHtml(links.venuePanel)}" rel="noopener">Venue panel</a></div>
</div></main><script src="/hm/city.js"></script></body></html>
`;
}
