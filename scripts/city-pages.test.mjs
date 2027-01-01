import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { SLUG_RE } from './sitemap.mjs';
import { MAX_CITIES, MAX_VENUES, cleanCities, parseLinks, renderCityPage } from './city-pages.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const venue = (n, extra = {}) => ({ id: id(n), name: `Venue ${n}`, verification: 'UNVERIFIED', source: 'osm', ...extra });
const links = parseLinks(read('hm/config.js'));

test('only venues with an allowed origin are kept', () => {
  const rows = [{ slug: 'berlin', name: 'Berlin', venues: [
    venue(1), venue(2, { source: 'owner' }), venue(3, { source: 'member' }),
    venue(4, { source: 'google' }), venue(5, { source: 'here' }), venue(6, { source: undefined }), venue(7, { source: 'yelp' }),
    venue(8, { id: '"><script>' }), venue(9, { name: '  ' }), null,
  ] }];
  assert.deepEqual(cleanCities(rows, 3)[0].venues.map((v) => v.id), [id(1), id(2), id(3)]);
  assert.deepEqual(cleanCities(rows, 4), []);
});

test('bad or repeated slugs are dropped and the limits hold', () => {
  const venues = Array.from({ length: MAX_VENUES + 5 }, (_, i) => venue(i));
  const city = (slug) => ({ slug, name: slug, venues });
  const out = cleanCities([city('../etc'), city('Bad Slug'), city('rome'), city('rome'), null], 3);
  assert.deepEqual(out.map((c) => c.slug), ['rome']);
  assert.equal(out[0].venues.length, MAX_VENUES);
  assert.equal(cleanCities(Array.from({ length: MAX_CITIES + 5 }, (_, i) => city(`c-${i}`)), 3).length, MAX_CITIES);
  assert.throws(() => cleanCities({ message: 'error' }, 3), /unexpected response/);
});

test('the page has title, canonical, names and labels, escaped, and never an address', () => {
  const [city] = cleanCities([{ slug: 'koln', name: 'Köln <b>', venues: [
    venue(1, { name: 'Tom & "Jerry" <script>alert(1)</script>', verification: 'VERIFIED_HOOKAH', address: 'Secret Street 1' }),
    venue(2, { verification: 'LIKELY_HOOKAH' }), venue(3),
  ] }], 3);
  const html = renderCityPage(city, links);
  assert.ok(html.includes('<title>Hookah lounges in Köln &lt;b&gt; — HookahMap</title>'));
  assert.ok(html.includes('<link rel="canonical" href="https://www.hookahmap.app/city/koln">'));
  assert.ok(html.includes('<strong>Tom &amp; &quot;Jerry&quot; &lt;script&gt;alert(1)&lt;/script&gt;</strong>'));
  assert.deepEqual([...html.matchAll(/class="badge">([^<]+)</g)].map((m) => m[1]), ['Verified', 'Likely', 'Unverified']);
  assert.ok(!html.includes('Secret Street'));
  assert.ok(html.includes('data-slug="koln"') && html.includes('src="/hm/city.js"'));
  assert.ok(html.includes('OpenStreetMap contributors'));
  assert.equal(html, renderCityPage(city, links));
});

test('OpenStreetMap is credited only when its data is on the page', () => {
  const [city] = cleanCities([{ slug: 'a', name: 'A', venues: [venue(1, { source: 'owner' })] }], 1);
  assert.ok(!renderCityPage(city, links).includes('OpenStreetMap'));
});

test('hm/city.html (fallback for every other city) uses the same script', () => {
  const html = read('hm/city.html');
  assert.ok(html.includes('<script src="/hm/city.js"></script>'));
  assert.ok(!html.includes('data-slug'));
});

test('committed static city pages, if any, are complete', () => {
  const dir = new URL('../city/', import.meta.url);
  const slugs = existsSync(dir) ? readdirSync(dir) : [];
  assert.ok(slugs.length <= MAX_CITIES);
  for (const slug of slugs) {
    assert.match(slug, SLUG_RE);
    const html = read(`city/${slug}/index.html`);
    assert.ok(html.includes(`href="https://www.hookahmap.app/city/${slug}"`) && html.trimEnd().endsWith('</html>'), slug);
  }
});
