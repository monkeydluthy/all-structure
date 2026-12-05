import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageFile, pageHtml, setHead } from './prerender-lib.mjs';

const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const SITE = 'https://allstructuremaintenance.com';
const body = `<main><h1>Painting Contractor in Connecticut</h1>${'<p>text</p>'.repeat(60)}</main>`;
const meta = {
  title: 'Painting Contractor Connecticut | "Sheetrock" <Repair>',
  description: 'Interior & exterior painting in Meriden, CT.',
  keywords: ['painting', 'sheetrock'],
  canonicalPath: '/services/painting',
  openGraph: { type: 'website', image: `${SITE}/images/logo.png` },
  twitter: { card: 'summary_large_image' },
  structuredData: [
    { id: 'service-painting', data: { '@type': 'Service', name: '</script><b>' } },
    { data: { '@type': 'FAQPage' } },
    null,
  ],
};
const count = (html, re) => [...html.matchAll(re)].length;

test('a page file is <page>.html and the home page is index.html', () => {
  assert.ok(pageFile('dist', '/').endsWith('dist/index.html'));
  assert.ok(pageFile('dist', '/about').endsWith('dist/about.html'));
  assert.ok(pageFile('dist', '/services/painting/').endsWith('dist/services/painting.html'));
});

test('the head is the page\'s own, each tag once, escaped', () => {
  const html = setHead(shell, meta, SITE);
  assert.ok(html.includes('<title>Painting Contractor Connecticut | "Sheetrock" &lt;Repair&gt;</title>'));
  assert.equal(count(html, /<title>/g), 1);
  assert.equal(count(html, /<meta\s+name="description"/g), 1);
  assert.ok(html.includes('<meta name="description" content="Interior &amp; exterior painting in Meriden, CT." />'));
  assert.ok(!html.includes('Licensed & insured general contractor in Meriden'), 'the home description is gone');
  assert.equal(count(html, /<link rel="canonical"/g), 1);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE}/services/painting" />`));
  assert.ok(html.includes(`<meta property="og:url" content="${SITE}/services/painting" />`));
  assert.ok(html.includes('<meta property="og:title" content="Painting Contractor Connecticut | &quot;Sheetrock&quot; &lt;Repair>" />'));
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image" />'));
  assert.ok(html.includes('<meta name="keywords" content="painting, sheetrock" />'));
  assert.ok(!html.includes('name="robots"'));
});

test('schema blocks keep the ids the app looks for and cannot close their own script', () => {
  const html = setHead(shell, meta, SITE);
  assert.ok(html.includes('<script type="application/ld+json" id="service-painting">'));
  assert.ok(html.includes('id="ld-json-1"'));
  assert.equal(count(html, /application\/ld\+json/g), 2);
  assert.ok(html.includes('\\u003c/script>\\u003cb>'));
});

test('a noindex page says so and gets no canonical it did not name', () => {
  const html = setHead(shell, { title: 'T', description: 'D', robots: 'noindex' }, SITE);
  assert.ok(html.includes('<meta name="robots" content="noindex" />'));
  assert.ok(!html.includes('rel="canonical"'));
});

test('a built page holds its markup and still starts the app', () => {
  const html = pageHtml(shell, { html: body, meta }, SITE, '/services/painting');
  assert.ok(html.includes(`<div id="root">${body}</div>`));
  assert.ok(html.includes('src="/src/main.jsx"'));
});

test('a broken page stops the build', () => {
  assert.throws(() => pageHtml(shell, { html: '<main></main>', meta }, SITE, '/x'), /empty or has no <h1>/);
  assert.throws(() => pageHtml(shell, { html: body, meta: null }, SITE, '/x'), /no title or description/);
  assert.throws(() => pageHtml(shell, { html: body, meta }, SITE, '/services/tile'), /as its canonical/);
  assert.throws(() => pageHtml(shell.replace('<div id="root"></div>', ''), { html: body, meta }, SITE, '/services/painting'), /no empty/);
});
