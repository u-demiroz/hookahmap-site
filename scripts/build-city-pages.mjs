#!/usr/bin/env node
// Rewrites city/<slug>/index.html for the largest cities. Public data only (publishable key from hm/config.js).
// Which names may be written is decided by the database function static_city_pages; see scripts/city-pages.mjs.
// If that function is not installed yet, nothing is generated and every city keeps using hm/city.html.
//
// Usage: node scripts/build-city-pages.mjs         (MIN_VENUES env, default 3)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseConfig } from './sitemap.mjs';
import { MAX_CITIES, cleanCities, parseLinks, renderCityPage } from './city-pages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const minVenues = Number(process.env.MIN_VENUES ?? 3);
if (!Number.isInteger(minVenues) || minVenues < 1) throw new Error('MIN_VENUES must be a positive integer');

const config = readFileSync(join(root, 'hm/config.js'), 'utf8');
const { supabaseUrl, publishableKey } = parseConfig(config);
const links = parseLinks(config);

const res = await fetch(`${supabaseUrl}/rest/v1/rpc/static_city_pages`, {
  method: 'POST',
  headers: { apikey: publishableKey, 'content-type': 'application/json' },
  body: JSON.stringify({ p_limit: MAX_CITIES, p_min: minVenues }),
});
if (res.status === 404) {
  console.log('static_city_pages is not installed (migration 0056); no city pages generated');
  process.exit(0);
}
if (!res.ok) throw new Error(`static_city_pages: HTTP ${res.status}`);
const cities = cleanCities(await res.json(), minVenues);
if (cities.length === 0) throw new Error('static_city_pages returned no usable city; keeping the old pages');

const dir = join(root, 'city');
rmSync(dir, { recursive: true, force: true }); // a city that no longer qualifies falls back to hm/city.html
for (const city of cities) {
  mkdirSync(join(dir, city.slug), { recursive: true });
  writeFileSync(join(dir, city.slug, 'index.html'), renderCityPage(city, links));
}
console.log(`city/: ${cities.length} static pages, ${cities.reduce((n, c) => n + c.venues.length, 0)} venue names (min ${minVenues} venues)`);
