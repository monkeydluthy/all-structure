// Build-time rendering (scripts/prerender.mjs).
//
// `vite build --ssr src/entry-prerender.jsx` bundles this file for Node. The script calls
// render(path) for each address in PRERENDER_ROUTES and writes the markup, with the head
// tags the page itself asked for through usePageMetadata, to dist/<path>.html. In the
// browser the app starts as before and draws the same page (src/main.jsx).
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App';
import { metadataSink } from './hooks/usePageMetadata';
import { servicesList } from './data/services';

export const SITE_URL = 'https://allstructuremaintenance.com';

// Every public page. The admin pages are the app's alone and are not built.
export const PRERENDER_ROUTES = [
  '/',
  '/services',
  ...servicesList.map((service) => `/services/${service.slug || service.key}`),
  '/portfolio',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
];

/** {html, meta}: the page's markup and the last metadata a component on it declared. */
export function render(path) {
  metadataSink.current = [];
  try {
    const html = renderToString(
      <React.StrictMode>
        <StaticRouter location={path}>
          <App />
        </StaticRouter>
      </React.StrictMode>
    );
    const meta = metadataSink.current[metadataSink.current.length - 1] || null;
    return { html, meta };
  } finally {
    metadataSink.current = null;
  }
}
