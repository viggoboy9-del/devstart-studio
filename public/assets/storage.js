import { guessMime, isTextMime, sha256, slugify } from './shared.js';

const DB_NAME = 'devstart_studio_db';
const DB_VERSION = 2;
const SESSION_KEY = 'devstart_current_account_id';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('accounts')) {
        db.createObjectStore('accounts', { keyPath: 'id' });
      }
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

function tx(storeNames, mode = 'readonly') {
  return openDB().then((db) => db.transaction(storeNames, mode));
}

function reqPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function getCurrentAccountId() {
  return localStorage.getItem(SESSION_KEY) || '';
}

export function setCurrentAccountId(id) {
  if (id) localStorage.setItem(SESSION_KEY, id);
  else localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent('devstart:account-changed', { detail: { id } }));
}

export async function getAccount(id) {
  if (!id) return null;
  const cleanId = slugify(id);
  const t = await tx(['accounts'], 'readonly');
  const local = await reqPromise(t.objectStore('accounts').get(cleanId));
  if (local) return local;
  try {
    const res = await fetch(`/api/accounts/${encodeURIComponent(cleanId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.account) {
        const wt = await tx(['accounts'], 'readwrite');
        await reqPromise(wt.objectStore('accounts').put(data.account));
        return data.account;
      }
    }
  } catch { /* offline or static */ }
  return null;
}

export async function listLocalAccounts() {
  const t = await tx(['accounts'], 'readonly');
  return reqPromise(t.objectStore('accounts').getAll());
}

export async function registerOrLoginAccount({ id, displayName, email = '', pin = '' }) {
  const cleanId = slugify(id);
  if (!cleanId || cleanId.length < 3) {
    throw new Error("L'identifiant doit contenir au moins 3 caractères (lettres, chiffres ou tirets).");
  }
  const pinHash = pin ? await sha256(`${cleanId}:${pin}`) : '';
  const existing = await getAccount(cleanId);
  if (existing) {
    if (existing.pinHash && pinHash !== existing.pinHash) {
      throw new Error('Code PIN incorrect pour cet identifiant.');
    }
    const updated = {
      ...existing,
      displayName: displayName?.trim() || existing.displayName,
      email: email?.trim() || existing.email,
      updatedAt: Date.now(),
    };
    const t = await tx(['accounts'], 'readwrite');
    await reqPromise(t.objectStore('accounts').put(updated));
    setCurrentAccountId(cleanId);
    syncAccountToServer(updated).catch(() => {});
    return { account: updated, isNew: false };
  }

  const account = {
    id: cleanId,
    displayName: displayName?.trim() || cleanId,
    email: email?.trim() || '',
    pinHash,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const t = await tx(['accounts'], 'readwrite');
  await reqPromise(t.objectStore('accounts').put(account));
  setCurrentAccountId(cleanId);
  syncAccountToServer(account).catch(() => {});
  return { account, isNew: true };
}

async function syncAccountToServer(account) {
  await fetch('/api/accounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  });
}

export async function getSite(slug) {
  const clean = slugify(slug);
  if (!clean) return null;
  const t = await tx(['sites'], 'readonly');
  const local = await reqPromise(t.objectStore('sites').get(clean));
  if (local) return local;
  try {
    const res = await fetch(`/api/sites/${encodeURIComponent(clean)}`);
    if (res.ok) {
      const data = await res.json();
      return data.site || null;
    }
  } catch { /* static */ }
  return null;
}

export async function listSitesByOwner(ownerId) {
  const cleanOwner = slugify(ownerId);
  if (!cleanOwner) return [];
  const t = await tx(['sites'], 'readonly');
  const all = await reqPromise(t.objectStore('sites').getAll());
  const localMap = new Map(all.filter((s) => s.ownerId === cleanOwner).map((s) => [s.slug, s]));
  try {
    const res = await fetch(`/api/sites?owner=${encodeURIComponent(cleanOwner)}`);
    if (res.ok) {
      const data = await res.json();
      for (const s of data.sites || []) {
        if (!localMap.has(s.slug)) localMap.set(s.slug, s);
      }
    }
  } catch { /* static */ }
  return Array.from(localMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function listAllPublishedSites() {
  const t = await tx(['sites'], 'readonly');
  const all = await reqPromise(t.objectStore('sites').getAll());
  return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function getSiteFiles(slug) {
  const clean = slugify(slug);
  const t = await tx(['siteFiles'], 'readonly');
  const idx = t.objectStore('siteFiles').index('slug');
  const rows = await reqPromise(idx.getAll(clean));
  if (rows.length) {
    const map = {};
    for (const r of rows) map[r.path] = r;
    return map;
  }
  try {
    const res = await fetch(`/api/sites/${encodeURIComponent(clean)}/files`);
    if (res.ok) {
      const data = await res.json();
      return data.files || {};
    }
  } catch { /* static */ }
  return {};
}

export async function getSiteHistory(slug) {
  const clean = slugify(slug);
  const t = await tx(['siteHistory'], 'readonly');
  const idx = t.objectStore('siteHistory').index('slug');
  const rows = await reqPromise(idx.getAll(clean));
  return rows.sort((a, b) => (b.version || 0) - (a.version || 0));
}

export async function checkSlugAvailability(slug, currentOwnerId = '') {
  const clean = slugify(slug);
  if (!clean || clean.length < 2) return { available: false, reason: 'Minimum 2 caractères.' };
  const reserved = ['www', 'api', 'app', 'admin', 'devstart', 'creator', 'agent', 'library', 'publish', 'assets', 's'];
  if (reserved.includes(clean)) return { available: false, reason: 'Ce nom est réservé par DevStart.' };
  const existing = await getSite(clean);
  if (existing && existing.ownerId !== slugify(currentOwnerId)) {
    return { available: false, reason: `Déjà utilisé par @${existing.ownerId}.` };
  }
  return { available: true, ownedBySelf: Boolean(existing) };
}

export async function publishSite({
  slug,
  ownerId,
  title,
  description = '',
  entryFile = 'index.html',
  files,
  analysis = null,
  note = 'Publication initiale',
}) {
  const cleanSlug = slugify(slug);
  const cleanOwner = slugify(ownerId);
  if (!cleanSlug || !cleanOwner) throw new Error('Nom de site et ID utilisateur requis.');
  const existing = await getSite(cleanSlug);
  if (existing && existing.ownerId !== cleanOwner) {
    throw new Error(`Le domaine ${cleanSlug}.devstart0.netlify.app appartient déjà à un autre compte.`);
  }

  const normalizedFiles = {};
  let totalBytes = 0;
  for (const [rawPath, fileData] of Object.entries(files)) {
    const cleanPath = rawPath.replace(/^\/+/, '');
    if (!cleanPath) continue;
    const mime = fileData.mime || guessMime(cleanPath);
    const text = fileData.text ?? null;
    const base64 = fileData.base64 ?? null;
    const size = fileData.size ?? (text != null ? new TextEncoder().encode(text).length : (base64 ? Math.floor(base64.length * 0.75) : 0));
    totalBytes += size;
    normalizedFiles[cleanPath] = {
      key: `${cleanSlug}::${cleanPath}`,
      slug: cleanSlug,
      path: cleanPath,
      mime,
      text,
      base64,
      size,
      isText: isTextMime(mime, cleanPath),
    };
  }

  const version = existing ? (existing.version || 1) + 1 : 1;
  const now = Date.now();
  const site = {
    slug: cleanSlug,
    ownerId: cleanOwner,
    title: title?.trim() || cleanSlug,
    description: description?.trim() || '',
    domain: `${cleanSlug}.devstart0.netlify.app`,
    localUrl: `/s/${cleanSlug}/`,
    entryFile: entryFile || 'index.html',
    version,
    status: 'online',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    filesCount: Object.keys(normalizedFiles).length,
    totalBytes,
    views: existing?.views || 0,
    analysis,
  };

  const t = await tx(['sites', 'siteFiles', 'siteHistory'], 'readwrite');
  const filesStore = t.objectStore('siteFiles');
  const oldFiles = await reqPromise(filesStore.index('slug').getAllKeys(cleanSlug));
  for (const k of oldFiles) filesStore.delete(k);
  for (const f of Object.values(normalizedFiles)) filesStore.put(f);
  t.objectStore('sites').put(site);
  t.objectStore('siteHistory').put({
    id: `${cleanSlug}::v${version}`,
    slug: cleanSlug,
    version,
    note: note || `Mise à jour v${version}`,
    createdAt: now,
    entryFile: site.entryFile,
    filesCount: site.filesCount,
    totalBytes: site.totalBytes,
    filesSnapshot: normalizedFiles,
  });

  await new Promise((resolve, reject) => {
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });

  // Also sync to Node / Netlify backend if present
  try {
    await fetch('/api/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site, files: normalizedFiles, note }),
    });
  } catch { /* offline / static mode works via SW + IndexedDB */ }

  return site;
}

export async function updateSiteStatus(slug, status) {
  const clean = slugify(slug);
  const site = await getSite(clean);
  if (!site) throw new Error('Site introuvable.');
  site.status = status;
  site.updatedAt = Date.now();
  const t = await tx(['sites'], 'readwrite');
  await reqPromise(t.objectStore('sites').put(site));
  try {
    await fetch(`/api/sites/${encodeURIComponent(clean)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  } catch { /* ignore */ }
  return site;
}

export async function rollbackSiteVersion(slug, version) {
  const clean = slugify(slug);
  const t = await tx(['siteHistory'], 'readonly');
  const snap = await reqPromise(t.objectStore('siteHistory').get(`${clean}::v${version}`));
  if (!snap) throw new Error(`Version v${version} introuvable.`);
  const site = await getSite(clean);
  return publishSite({
    slug: clean,
    ownerId: site.ownerId,
    title: site.title,
    description: site.description,
    entryFile: snap.entryFile || site.entryFile,
    files: snap.filesSnapshot,
    analysis: site.analysis,
    note: `Restauration de la v${version}`,
  });
}

export async function deleteSite(slug) {
  const clean = slugify(slug);
  const t = await tx(['sites', 'siteFiles', 'siteHistory'], 'readwrite');
  t.objectStore('sites').delete(clean);
  const fKeys = await reqPromise(t.objectStore('siteFiles').index('slug').getAllKeys(clean));
  for (const k of fKeys) t.objectStore('siteFiles').delete(k);
  const hKeys = await reqPromise(t.objectStore('siteHistory').index('slug').getAllKeys(clean));
  for (const k of hKeys) t.objectStore('siteHistory').delete(k);
  await new Promise((resolve, reject) => {
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
  try {
    await fetch(`/api/sites/${encodeURIComponent(clean)}`, { method: 'DELETE' });
  } catch { /* ignore */ }
}

export async function exportAccountBackup(ownerId) {
  const account = await getAccount(ownerId);
  const sites = await listSitesByOwner(ownerId);
  const bundle = { exportedAt: Date.now(), account, sites: [] };
  for (const site of sites) {
    const files = await getSiteFiles(site.slug);
    bundle.sites.push({ site, files });
  }
  return bundle;
}
