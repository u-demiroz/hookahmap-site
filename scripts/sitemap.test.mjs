import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_URLS, STATIC_PAGES, parseConfig, pickCities, renderSitemap } from './sitemap.mjs';

test('parseConfig reads the real hm/config.js and only accepts a publishable key', () => {
  const cfg = parseConfig(readFileSync(new URL('../hm/config.js', import.meta.url), 'utf8'));
  assert.match(cfg.supabaseUrl, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  assert.ok(cfg.publishableKey.startsWith('sb_publishable_'));
  assert.throws(() => parseConfig("supabaseUrl: 'https://x.supabase.co', publishableKey: 'sb_secret_abc'"), /publishable/);
  assert.throws(() => parseConfig("publishableKey: 'sb_publishable_x'"), /supabaseUrl/);
});

test('pickCities filters, orders by venue count and dedupes', () => {
  const rows = [
    { slug: 'berlin', venue_count: 40 },
    { slug: 'istanbul', venue_count: 900 },
    { slug: 'tiny', venue_count: 2 },
    { slug: 'Bad Slug', venue_count: 99 },
    { slug: '../etc', venue_count: 99 },
    { slug: 'istanbul', venue_count: 900 },
    { slug: 'ankara', venue_count: 40 },
    null,
  ];
  assert.deepEqual(pickCities(rows, 3), ['istanbul', 'ankara', 'berlin']);
  assert.deepEqual(pickCities(rows, 1), ['istanbul', 'ankara', 'berlin', 'tiny']);
});

test('pickCities caps the total URL count', () => {
  const rows = Array.from({ length: MAX_URLS + 10 }, (_, i) => ({ slug: `c-${i}`, venue_count: 5 }));
  assert.equal(pickCities(rows, 1).length, MAX_URLS - STATIC_PAGES.length);
});

test('renderSitemap writes static pages with lastmod and city pages without', () => {
  const xml = renderSitemap([{ path: '/', lastmod: '2026-12-26' }, { path: '/terms.html' }], ['istanbul', 'new-york']);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  assert.ok(xml.includes('<url><loc>https://www.hookahmap.app/</loc><lastmod>2026-12-26</lastmod></url>'));
  assert.ok(xml.includes('<url><loc>https://www.hookahmap.app/terms.html</loc></url>'));
  assert.ok(xml.includes('<url><loc>https://www.hookahmap.app/city/new-york</loc></url>'));
  assert.equal((xml.match(/<url>/g) || []).length, 4);
  assert.ok(xml.trimEnd().endsWith('</urlset>'));
});

test('the committed sitemap.xml is well formed and lists only our own pages', () => {
  const xml = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.ok(xml.trimEnd().endsWith('</urlset>'));
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= STATIC_PAGES.length);
  for (const loc of locs) assert.match(loc, /^https:\/\/www\.hookahmap\.app\/(|[a-z-]+\.html|city\/[a-z0-9-]{1,64})$/);
  assert.equal(new Set(locs).size, locs.length);
});
