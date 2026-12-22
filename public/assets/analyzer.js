import { formatBytes, guessMime, isTextMime } from './shared.js';
import { readZipEntries } from './zip.js';

export function normalizeBundlePaths(rawFiles) {
  const entries = Object.entries(rawFiles).filter(([p]) => {
    const lower = p.toLowerCase();
    return p && !p.endsWith('/') && !lower.includes('__macosx/') && !lower.endsWith('.ds_store') && !lower.endsWith('thumbs.db');
  });
  if (!entries.length) return {};

  // Strip common top-level wrapper folder when zipping a folder (e.g. "mon-site/index.html" -> "index.html")
  const splitPaths = entries.map(([p]) => p.replace(/^\/+/, '').split('/'));
  const firstSegment = splitPaths[0][0];
  const hasSharedRoot = splitPaths.every((parts) => parts.length > 1 && parts[0] === firstSegment);

  const normalized = {};
  for (const [origPath, data] of entries) {
    const parts = origPath.replace(/^\/+/, '').split('/');
    const cleanPath = hasSharedRoot ? parts.slice(1).join('/') : parts.join('/');
    if (!cleanPath) continue;
    normalized[cleanPath] = data;
  }
  return normalized;
}

export function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function parseImportedFileList(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) throw new Error('Aucun fichier sélectionné.');

  const rawMap = {};
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
    const entries = await readZipEntries(await files[0].arrayBuffer());
    const decoder = new TextDecoder('utf-8');
    for (const entry of entries) {
      const mime = guessMime(entry.name);
      if (isTextMime(mime, entry.name)) {
        const text = decoder.decode(entry.bytes);
        rawMap[entry.name] = { mime, text, base64: null, size: entry.bytes.byteLength };
      } else {
        rawMap[entry.name] = { mime, text: null, base64: arrayBufferToBase64(entry.bytes), size: entry.bytes.byteLength };
      }
    }
  } else {
    for (const file of files) {
      const rel = file.webkitRelativePath || file.name;
      const mime = file.type || guessMime(rel);
      if (isTextMime(mime, rel)) {
        const text = await file.text();
        rawMap[rel] = { mime, text, base64: null, size: file.size };
      } else {
        const buf = await file.arrayBuffer();
        rawMap[rel] = { mime, text: null, base64: arrayBufferToBase64(buf), size: file.size };
      }
    }
    // If single HTML file not named index.html, keep its name and also map entryFile cleanly
    if (files.length === 1 && /\.html?$/i.test(files[0].name) && !rawMap['index.html']) {
      const onlyKey = Object.keys(rawMap)[0];
      rawMap['index.html'] = rawMap[onlyKey];
      if (onlyKey !== 'index.html') delete rawMap[onlyKey];
    }
  }

  return normalizeBundlePaths(rawMap);
}

export function analyzeSiteFiles(filesMap) {
  const paths = Object.keys(filesMap);
  if (!paths.length) {
    return {
      score: 0,
      entryFile: null,
      detectedTitle: '',
      detectedDescription: '',
      stats: { totalFiles: 0, totalBytes: 0, htmlCount: 0, cssCount: 0, jsCount: 0, mediaCount: 0 },
      checks: [{ level: 'error', label: 'Archive vide', detail: 'Aucun fichier exploitable détecté.' }],
      missingAssets: [],
    };
  }

  const htmlFiles = paths.filter((p) => /\.html?$/i.test(p));
  const entryFile = paths.includes('index.html')
    ? 'index.html'
    : (htmlFiles.find((p) => p.toLowerCase().endsWith('/index.html')) || htmlFiles[0] || null);

  let totalBytes = 0;
  let cssCount = 0;
  let jsCount = 0;
  let mediaCount = 0;
  for (const p of paths) {
    totalBytes += filesMap[p].size || 0;
    if (/\.css$/i.test(p)) cssCount += 1;
    else if (/\.(m?js|ts)$/i.test(p)) jsCount += 1;
    else if (/\.(png|jpe?g|webp|gif|svg|ico|woff2?)$/i.test(p)) mediaCount += 1;
  }

  const checks = [];
  let score = 40;
  let detectedTitle = '';
  let detectedDescription = '';
  const missingAssets = [];

  if (entryFile) {
    score += 20;
    checks.push({ level: 'ok', label: 'Point d’entrée détecté', detail: `Page principale : ${entryFile}` });
  } else {
    checks.push({ level: 'error', label: 'Aucun fichier HTML', detail: 'Ajoute un fichier index.html pour rendre le site consultable.' });
  }

  if (entryFile && filesMap[entryFile]?.text != null) {
    const doc = new DOMParser().parseFromString(filesMap[entryFile].text, 'text/html');
    detectedTitle = doc.querySelector('title')?.textContent?.trim() || '';
    detectedDescription = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
    const viewport = doc.querySelector('meta[name="viewport"]');
    const h1 = doc.querySelector('h1');
    const lang = doc.documentElement?.getAttribute('lang');

    if (detectedTitle) {
      score += 10;
      checks.push({ level: 'ok', label: 'Titre SEO présent', detail: `« ${detectedTitle} »` });
    } else {
      checks.push({ level: 'warn', label: 'Balise <title> manquante', detail: 'Ajoute un titre pour les onglets et le référencement.' });
    }

    if (viewport) {
      score += 10;
      checks.push({ level: 'ok', label: 'Compatibilité mobile', detail: 'Balise viewport détectée.' });
    } else {
      checks.push({ level: 'warn', label: 'Viewport mobile absent', detail: 'Ajoute <meta name="viewport" content="width=device-width, initial-scale=1">.' });
    }

    if (detectedDescription) {
      score += 5;
      checks.push({ level: 'ok', label: 'Meta description', detail: `${detectedDescription.slice(0, 72)}…` });
    }

    if (lang) {
      score += 5;
    } else {
      checks.push({ level: 'warn', label: 'Attribut lang manquant', detail: 'Précise lang="fr" sur <html> pour l’accessibilité.' });
    }

    if (h1) score += 5;

    // Check relative assets in entry HTML
    const entryDir = entryFile.includes('/') ? entryFile.slice(0, entryFile.lastIndexOf('/') + 1) : '';
    const refNodes = doc.querySelectorAll('link[href], script[src], img[src]');
    for (const node of refNodes) {
      const raw = node.getAttribute('href') || node.getAttribute('src') || '';
      if (!raw || /^(https?:|data:|blob:|mailto:|tel:|#|\/\/)/i.test(raw)) continue;
      const cleanRef = raw.split('#')[0].split('?')[0].replace(/^\.\//, '');
      const resolved = cleanRef.startsWith('/') ? cleanRef.slice(1) : `${entryDir}${cleanRef}`;
      if (!filesMap[resolved] && !filesMap[cleanRef]) {
        missingAssets.push(raw);
      }
    }

    if (missingAssets.length) {
      score = Math.max(25, score - Math.min(15, missingAssets.length * 5));
      checks.push({
        level: 'warn',
        label: `${missingAssets.length} ressource(s) locale(s) introuvable(s)`,
        detail: missingAssets.slice(0, 4).join(', '),
      });
    } else {
      score += 5;
      checks.push({ level: 'ok', label: 'Liens internes vérifiés', detail: 'Toutes les ressources locales liées sont présentes.' });
    }
  }

  checks.push({
    level: 'ok',
    label: 'Poids du bundle',
    detail: `${paths.length} fichier(s) · ${formatBytes(totalBytes)}`,
  });

  return {
    score: Math.min(100, score),
    entryFile,
    detectedTitle,
    detectedDescription,
    stats: {
      totalFiles: paths.length,
      totalBytes,
      htmlCount: htmlFiles.length,
      cssCount,
      jsCount,
      mediaCount,
    },
    checks,
    missingAssets,
  };
}
