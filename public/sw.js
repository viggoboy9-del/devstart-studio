const cachePrefix = 'devstart-studio-';
const cacheName = `${cachePrefix}v7`;
const offlinePage = '/offline.html';

const shell = [
  '/', '/library/', '/publish/', '/creator/', '/agent/', '/vault/', '/s/', offlinePage, '/manifest.webmanifest',
  '/assets/styles.css', '/assets/jakarta.woff2', '/assets/mark.svg', '/assets/icons.svg',
  '/assets/icon-192.png', '/assets/icon-512.png', '/assets/icon-maskable.png', '/assets/apple-touch-icon.png',
  '/assets/home.js', '/assets/creator.js', '/assets/library.js', '/assets/library-page.js',
  '/assets/publish.js', '/assets/agent.js', '/assets/vault.js', '/assets/app-shell.js',
  '/assets/ai-knowledge.js', '/assets/shared.js', '/assets/pwa.js',
  '/assets/storage.js', '/assets/analyzer.js', '/assets/zip.js',
  '/assets/editor-drafts.js', '/assets/editor-tools.css', '/assets/site-templates.js',
  '/assets/prompts-web.js', '/assets/prompts-visuels.js',
  '/assets/prompt-images/visual-advert.svg',
  '/assets/prompt-images/visual-app-icons.svg',
  '/assets/prompt-images/visual-artisan.svg',
  '/assets/prompt-images/visual-banner.svg',
  '/assets/prompt-images/visual-brand-kit.svg',
  '/assets/prompt-images/visual-brand.svg',
  '/assets/prompt-images/visual-campaign.svg',
  '/assets/prompt-images/visual-event.svg',
  '/assets/prompt-images/visual-favicons.svg',
  '/assets/prompt-images/visual-hero.svg',
  '/assets/prompt-images/visual-infographic.svg',
  '/assets/prompt-images/visual-launch.svg',
  '/assets/prompt-images/visual-mascot-action.svg',
  '/assets/prompt-images/visual-mascot.svg',
  '/assets/prompt-images/visual-monogram.svg',
  '/assets/prompt-images/visual-onboarding.svg',
  '/assets/prompt-images/visual-packaging.svg',
  '/assets/prompt-images/visual-pictograms.svg',
  '/assets/prompt-images/visual-portfolio-hero.svg',
  '/assets/prompt-images/visual-product.svg',
  '/assets/prompt-images/visual-social-promo.svg',
  '/assets/prompt-images/visual-story.svg',
  '/assets/prompt-images/visual-two-inks.svg',
  '/assets/prompt-images/visual-typography.svg',
  '/assets/prompt-images/visual-youtube.svg',
  '/assets/prompt-images/web-case-study.svg',
  '/assets/prompt-images/web-commerce.svg',
  '/assets/prompt-images/web-community.svg',
  '/assets/prompt-images/web-developer.svg',
  '/assets/prompt-images/web-education.svg',
  '/assets/prompt-images/web-files.svg',
  '/assets/prompt-images/web-finance.svg',
  '/assets/prompt-images/web-garden.svg',
  '/assets/prompt-images/web-links.svg',
  '/assets/prompt-images/web-logistics.svg',
  '/assets/prompt-images/web-marketplace.svg',
  '/assets/prompt-images/web-notes.svg',
  '/assets/prompt-images/web-planner.svg',
  '/assets/prompt-images/web-portfolio.svg',
  '/assets/prompt-images/web-quiz.svg',
  '/assets/prompt-images/web-reading.svg',
  '/assets/prompt-images/web-real-estate.svg',
  '/assets/prompt-images/web-restaurant.svg',
  '/assets/prompt-images/web-saas.svg',
  '/assets/prompt-images/web-universal.svg',
  '/assets/prompt-images/web-workshop.svg',
];

const routes = new Map([
  ['/', '/'], ['/index.html', '/'],
  ['/library', '/library/'], ['/library/', '/library/'], ['/library/index.html', '/library/'],
  ['/publish', '/publish/'], ['/publish/', '/publish/'], ['/publish/index.html', '/publish/'],
  ['/creator', '/creator/'], ['/creator/', '/creator/'], ['/creator.html', '/creator/'], ['/creator/index.html', '/creator/'],
  ['/agent', '/agent/'], ['/agent/', '/agent/'], ['/agent/index.html', '/agent/'],
  ['/vault', '/vault/'], ['/vault/', '/vault/'], ['/vault/index.html', '/vault/'],
  ['/s', '/s/'], ['/s/', '/s/'], ['/s/index.html', '/s/'],
]);

function openSitesDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('devstart_studio_db', 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('accounts')) db.createObjectStore('accounts', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('sites')) {
        const s = db.createObjectStore('sites', { keyPath: 'slug' });
        s.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains('siteFiles')) {
        const f = db.createObjectStore('siteFiles', { keyPath: 'key' });
        f.createIndex('slug', 'slug', { unique: false });
      }
      if (!db.objectStoreNames.contains('siteHistory')) {
        const h = db.createObjectStore('siteHistory', { keyPath: 'id' });
        h.createIndex('slug', 'slug', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbGet(db, store, key) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

function base64ToUint8(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function serveVirtualSite(slug, subPath) {
  try {
    const db = await openSitesDB();
    const site = await dbGet(db, 'sites', slug);
    if (!site) return null;

    if (site.status === 'paused') {
      return new Response(
        `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${slug} — En pause</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f8faf7;color:#15372e;padding:24px;text-align:center}div{max-width:440px;background:#fff;border:1px solid #dfe7de;border-radius:16px;padding:28px}h1{margin:0 0 8px}p{color:#4f625a}</style></head><body><div><h1>Site temporairement en pause</h1><p>Le domaine <strong>${slug}.devstart0.netlify.app</strong> a été mis en pause par son propriétaire.</p></div></body></html>`,
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
      );
    }

    let targetPath = (subPath || '').replace(/^\/+/, '');
    if (!targetPath || targetPath.endsWith('/')) {
      targetPath = targetPath ? `${targetPath}index.html` : (site.entryFile || 'index.html');
    }

    let file = await dbGet(db, 'siteFiles', `${slug}::${targetPath}`);
    if (!file && !targetPath.includes('.')) {
      file = await dbGet(db, 'siteFiles', `${slug}::${targetPath}.html`)
        || await dbGet(db, 'siteFiles', `${slug}::${targetPath}/index.html`);
    }
    if (!file && !subPath) {
      file = await dbGet(db, 'siteFiles', `${slug}::${site.entryFile || 'index.html'}`);
    }
    if (!file) return null;

    const headers = {
      'Content-Type': file.mime || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-DevStart-Site': slug,
    };

    if (file.text != null) {
      return new Response(file.text, { status: 200, headers });
    }
    if (file.base64 != null) {
      return new Response(base64ToUint8(file.base64), { status: 200, headers });
    }
    return null;
  } catch {
    return null;
  }
}

async function precache() {
  const cache = await caches.open(cacheName);
  await Promise.all(shell.map(async (path) => {
    try {
      const response = await fetch(path, { cache: 'reload' });
      if (response.ok) await cache.put(path, response);
    } catch { /* tolerate optional missing asset */ }
  }));
}

self.addEventListener('install', (event) => event.waitUntil(precache()));

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'APPLY_UPDATE') event.waitUntil(self.skipWaiting());
});

async function fromNetworkOrCache(request, fallback) {
  try {
    return await fetch(request);
  } catch (error) {
    const cache = await caches.open(cacheName);
    const cached = fallback && await cache.match(fallback);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const page = await cache.match(offlinePage);
      if (page) return page;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
  if (url.pathname.startsWith('/api/')) return;

  // Virtual site hosting: /s/<slug> or /s/<slug>/path -> ONLY user site, zero DevStart UI!
  const siteMatch = url.pathname.match(/^\/s\/([a-z0-9-]+)(?:\/(.*))?$/i);
  if (siteMatch) {
    const slug = siteMatch[1].toLowerCase();
    const subPath = siteMatch[2] || '';
    event.respondWith((async () => {
      const localRes = await serveVirtualSite(slug, subPath);
      if (localRes) return localRes;
      try {
        const netRes = await fetch(request);
        if (netRes.ok) return netRes;
      } catch { /* offline */ }
      const cache = await caches.open(cacheName);
      if (request.mode === 'navigate') {
        return (await cache.match('/s/')) || new Response('Site introuvable', { status: 404 });
      }
      return new Response('Ressource introuvable', { status: 404 });
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fromNetworkOrCache(request, routes.get(url.pathname)));
  } else if (!url.search && shell.includes(url.pathname)) {
    event.respondWith(fromNetworkOrCache(request, url.pathname));
  }
});
