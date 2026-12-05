// Write one HTML file per public page into dist/, each with its own head tags and its
// rendered body, so the server sends the real page and not an empty shell.
//
// Until this, every address was served the one index.html: the home page's title and
// description, no text, no links, until the script ran. Search Console, Dec 4 2026: 8 of
// 17 pages had never been crawled, four of them in the sitemap for a year.
//
// Runs last in `npm run build`, after `vite build` (dist/index.html with an empty
// <div id="root">) and `vite build --ssr src/entry-prerender.jsx --outDir dist-ssr` (the
// Node bundle imported here). For every address in PRERENDER_ROUTES:
//   /                              -> dist/index.html
//   /about                         -> dist/about.html
//   /services/painting             -> dist/services/painting.html
// dist/shell.html keeps the EMPTY root for everything else (/admin, an unknown address):
// public/_redirects sends those there, so they are never handed the home page's markup.
// Netlify serves a file before it applies a rewrite, so the built pages win.
//
// The head comes from the page itself: what it passes to usePageMetadata (which already
// applies seo/titles.json, the SEO pod's override file). Nothing is written for a crawler
// that a visitor does not get.
//
// The build fails (non-zero) when a page renders empty or without an <h1>, declares no
// title, or names another page as its canonical. A broken page never ships quietly.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT_DIV, pageFile, pageHtml } from './prerender-lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');

async function main() {
  const entry = join(ssrDir, 'entry-prerender.js');
  if (!existsSync(entry)) {
    throw new Error(`${entry} missing: run \`vite build --ssr src/entry-prerender.jsx --outDir dist-ssr\` first`);
  }
  const { render, PRERENDER_ROUTES, SITE_URL } = await import(pathToFileURL(entry).href);

  const shell = readFileSync(join(outDir, 'index.html'), 'utf8');
  if (!ROOT_DIV.test(shell)) throw new Error('dist/index.html has no empty <div id="root"></div>');
  writeFileSync(join(outDir, 'shell.html'), shell);

  const titles = new Map();
  for (const urlPath of PRERENDER_ROUTES) {
    const page = render(urlPath);
    const html = pageHtml(shell, page, SITE_URL, urlPath);
    const file = pageFile(outDir, urlPath);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
    if (titles.has(page.meta.title)) {
      console.warn(`warning: ${urlPath} and ${titles.get(page.meta.title)} share the title "${page.meta.title}"`);
    }
    titles.set(page.meta.title, urlPath);
    console.log(`prerendered ${urlPath} (${page.html.length} chars)`);
  }
  console.log(`${PRERENDER_ROUTES.length} pages written to dist/`);
  rmSync(ssrDir, { recursive: true, force: true }); // not published
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
