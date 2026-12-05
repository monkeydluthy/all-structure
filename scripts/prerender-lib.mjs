// The pure parts of scripts/prerender.mjs, kept apart so they can be tested without a build
// (scripts/prerender-lib.test.mjs).
import { join } from 'node:path';

export const ROOT_DIV = /<div id="root"><\/div>/;

const escAttr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const escText = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** dist/<page>.html for an address; "/" is dist/index.html. <page>.html, not
 *  <page>/index.html, so Netlify serves /about with no redirect to /about/. */
export function pageFile(outDir, urlPath) {
  const rel = urlPath.replace(/^\/+|\/+$/g, '');
  return rel ? join(outDir, `${rel}.html`) : join(outDir, 'index.html');
}

/** Set a <meta> the shell already has, or add it before </head>. */
function upsertMeta(html, attr, key, value) {
  if (value === undefined || value === null || value === '') return html;
  const tag = `<meta ${attr}="${key}" content="${escAttr(value)}" />`;
  const existing = new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`, 's');
  return existing.test(html)
    ? html.replace(existing, () => tag)
    : html.replace(/<\/head>/, () => `  ${tag}\n  </head>`);
}

/**
 * The shell with one page's own head: what usePageMetadata would set in the browser, set
 * in the file. Same tags, same ids on the schema blocks, so the hook finds and reuses
 * them when the app starts and nothing is doubled.
 */
export function setHead(shell, meta, siteUrl) {
  if (!meta || !meta.title || !meta.description) {
    throw new Error('page declared no title or description (usePageMetadata)');
  }
  if (!/<title>[\s\S]*?<\/title>/.test(shell)) throw new Error('index.html: no <title> to set');
  let html = shell.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escText(meta.title)}</title>`);

  const canonical = meta.canonicalPath ? `${siteUrl}${meta.canonicalPath}` : undefined;
  const og = meta.openGraph || {};
  const tw = meta.twitter || {};
  const ogTitle = og.title || meta.title;
  const ogDescription = og.description || meta.description;

  html = upsertMeta(html, 'name', 'description', meta.description);
  if (meta.keywords?.length) html = upsertMeta(html, 'name', 'keywords', meta.keywords.join(', '));
  html = upsertMeta(html, 'name', 'robots', meta.robots);
  html = upsertMeta(html, 'property', 'og:title', ogTitle);
  html = upsertMeta(html, 'property', 'og:description', ogDescription);
  html = upsertMeta(html, 'property', 'og:type', og.type);
  html = upsertMeta(html, 'property', 'og:url', og.url || canonical);
  html = upsertMeta(html, 'property', 'og:image', og.image);
  html = upsertMeta(html, 'name', 'twitter:title', tw.title || ogTitle);
  html = upsertMeta(html, 'name', 'twitter:description', tw.description || ogDescription);
  html = upsertMeta(html, 'name', 'twitter:card', tw.card);

  if (canonical) {
    const link = `<link rel="canonical" href="${escAttr(canonical)}" />`;
    const existing = /<link\s+rel="canonical"[^>]*>/;
    html = existing.test(html)
      ? html.replace(existing, () => link)
      : html.replace(/<\/head>/, () => `  ${link}\n  </head>`);
  }

  const blocks = (meta.structuredData || [])
    .map((item, index) => {
      if (!item || !item.data) return '';
      const id = item.id || `ld-json-${index}`;
      const json = JSON.stringify(item.data).replace(/</g, '\\u003c');
      return `  <script type="application/ld+json" id="${escAttr(id)}">${json}</script>\n`;
    })
    .join('');
  return blocks ? html.replace(/<\/head>/, () => `${blocks}  </head>`) : html;
}

/** One built page: the shell, the page's head, its markup inside #root. */
export function pageHtml(shell, { html: body, meta }, siteUrl, urlPath) {
  if (!ROOT_DIV.test(shell)) throw new Error('index.html has no empty <div id="root"></div>');
  if (!body || body.length < 500 || !/<h1[\s>]/i.test(body)) {
    throw new Error(`${urlPath}: rendered HTML is empty or has no <h1> (${body?.length ?? 0} chars)`);
  }
  if (meta?.canonicalPath && meta.canonicalPath !== urlPath) {
    throw new Error(`${urlPath}: the page names ${meta.canonicalPath} as its canonical`);
  }
  return setHead(shell, meta, siteUrl).replace(ROOT_DIV, () => `<div id="root">${body}</div>`);
}
