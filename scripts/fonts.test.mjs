// Web fonts are served from /assets/fonts (no request to the Google Fonts CDN, so the visitor's IP
// is not shared with Google). These checks keep it that way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const fontsCss = readFileSync(join(root, 'assets/fonts/fonts.css'), 'utf8');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(html|css|js|mjs|json)$/.test(name)) out.push(p);
  }
  return out;
}

test('no page, style or script loads fonts from Google', () => {
  const offenders = walk(root)
    .filter((p) => !p.endsWith('fonts.test.mjs'))
    .filter((p) => /fonts\.(googleapis|gstatic)\.com/.test(readFileSync(p, 'utf8')))
    .map((p) => relative(root, p));
  assert.deepEqual(offenders, []);
});

test('every font file named in fonts.css exists and is woff2', () => {
  const urls = [...fontsCss.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));
  assert.ok(urls.length >= 20, `expected the full set of subsets, got ${urls.length}`);
  for (const u of urls) {
    assert.match(u, /^\/assets\/fonts\/[a-z0-9-]+\.woff2$/);
    assert.ok(existsSync(join(root, u)), `missing ${u}`);
  }
});

test('the families and weights the styles use are all declared', () => {
  const declared = new Set();
  for (const block of fontsCss.match(/@font-face\s*\{[^}]*\}/g)) {
    const fam = block.match(/font-family:\s*'([^']+)'/)[1];
    const w = block.match(/font-weight:\s*(\d+)/)[1];
    declared.add(`${fam} ${w}`);
  }
  const need = [
    'Inter 400', 'Inter 500', 'Inter 600', 'Inter 700',
    'Playfair Display 600',
    'IBM Plex Sans Arabic 400', 'IBM Plex Sans Arabic 700',
  ];
  for (const n of need) assert.ok(declared.has(n), `missing @font-face for ${n}`);
  // Turkish (latin-ext), Russian (cyrillic) and Arabic pages need their subsets.
  for (const f of ['inter-latin-ext-400', 'inter-cyrillic-400', 'playfair-display-cyrillic-600',
    'ibm-plex-sans-arabic-arabic-400']) {
    assert.ok(fontsCss.includes(`/assets/fonts/${f}-normal.woff2`), `missing subset ${f}`);
  }
});

test('pages that use the brand fonts link the self-hosted stylesheet', () => {
  for (const page of ['index.html', 'cities.html', 'privacy.html', 'terms.html', 'delete-account.html']) {
    const html = readFileSync(join(root, page), 'utf8');
    assert.ok(html.includes('<link rel="stylesheet" href="/assets/fonts/fonts.css">'), page);
  }
  assert.match(readFileSync(join(root, 'hm/style.css'), 'utf8'), /@import url\("\/assets\/fonts\/fonts\.css"\);/);
});

test('the font licences ship next to the files', () => {
  for (const f of ['LICENSE-inter.txt', 'LICENSE-playfair-display.txt', 'LICENSE-ibm-plex-sans-arabic.txt']) {
    assert.match(readFileSync(join(root, 'assets/fonts', f), 'utf8'), /SIL OPEN FONT LICENSE/i);
  }
});
