#!/usr/bin/env node
// Rewrites sitemap.xml with the static pages and one /city/<slug> URL per city that has venues.
// Reads public data only (cities_v with the publishable key from hm/config.js; RLS applies).
// Venue pages are NOT listed: many venue records come from licensed imports that must not be
// promoted as our own content (see the app repo ROADMAP, proposal 2).
//
// Usage: node scripts/build-sitemap.mjs            (MIN_VENUES env, default 3)
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { STATIC_PAGES, parseConfig, pickCities, renderSitemap } from './sitemap.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const minVenues = Number(process.env.MIN_VENUES ?? 3);
if (!Number.isInteger(minVenues) || minVenues < 1) throw new Error('MIN_VENUES must be a positive integer');

const { supabaseUrl, publishableKey } = parseConfig(readFileSync(join(root, 'hm/config.js'), 'utf8'));

// Supabase caps a REST response (1,000 rows by default), so read in pages.
const PAGE = 1000;
const rows = [];
for (let offset = 0; offset < 50000; offset += PAGE) {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/cities_v?select=slug,venue_count&venue_count=gte.${minVenues}&order=venue_count.desc,slug.asc&limit=${PAGE}&offset=${offset}`,
    { headers: { apikey: publishableKey } },
  );
  if (!res.ok) throw new Error(`cities_v: HTTP ${res.status}`);
  const page = await res.json();
  if (!Array.isArray(page)) throw new Error('cities_v: unexpected response');
  rows.push(...page);
  if (page.length < PAGE) break;
}
if (rows.length === 0) throw new Error('cities_v returned no cities; keeping the old sitemap');

// lastmod of a static page = date of the last commit that touched its file (stable between runs).
const fileOf = (p) => (p === '/' ? 'index.html' : p.slice(1));
const lastmodOf = (p) => {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', fileOf(p)], { cwd: root, encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
};

const slugs = pickCities(rows, minVenues);
writeFileSync(join(root, 'sitemap.xml'), renderSitemap(STATIC_PAGES.map((path) => ({ path, lastmod: lastmodOf(path) })), slugs));
console.log(`sitemap.xml: ${STATIC_PAGES.length} static pages + ${slugs.length} city pages (min ${minVenues} venues)`);
