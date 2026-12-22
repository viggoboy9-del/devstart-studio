export const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#${name}"/></svg>`;

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function formatBytes(bytes = 0) {
  if (!bytes) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / (1024 ** idx);
  return `${val < 10 && idx > 0 ? val.toFixed(1) : Math.round(val)} ${units[idx]}`;
}

export function formatDate(ts) {
  if (!ts) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(ts));
}

export async function sha256(text = '') {
  const buf = new TextEncoder().encode(String(text));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function guessMime(path = '') {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const map = {
    html: 'text/html; charset=utf-8',
    htm: 'text/html; charset=utf-8',
    css: 'text/css; charset=utf-8',
    js: 'application/javascript; charset=utf-8',
    mjs: 'application/javascript; charset=utf-8',
    json: 'application/json; charset=utf-8',
    webmanifest: 'application/manifest+json; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    ico: 'image/x-icon',
    woff2: 'font/woff2',
    woff: 'font/woff',
    ttf: 'font/ttf',
    txt: 'text/plain; charset=utf-8',
    md: 'text/markdown; charset=utf-8',
    xml: 'application/xml; charset=utf-8',
  };
  return map[ext] || 'application/octet-stream';
}

export function isTextMime(mime = '', path = '') {
  if (mime.startsWith('text/') || mime.includes('javascript') || mime.includes('json') || mime.includes('svg') || mime.includes('xml')) return true;
  return /\.(html?|css|m?js|ts|jsx|tsx|json|svg|txt|md|xml|webmanifest|csv|yml|yaml)$/i.test(path);
}

export function makeDialog(label, content) {
  const dialog = document.createElement('dialog');
  const titleId = `${label}-title`;
  dialog.className = 'dialog';
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.innerHTML = `<div class="dialog-head"><div><p class="eyebrow" data-kicker></p><h2 id="${titleId}"></h2></div><button class="icon-button" type="button" aria-label="Fermer" autofocus>${icon('close')}</button></div>${content}`;
  dialog.querySelector('.dialog-head button').addEventListener('click', () => dialog.close());
  document.body.append(dialog);
  return { dialog, title: dialog.querySelector('h2'), kicker: dialog.querySelector('[data-kicker]') };
}

let toastTimeout;
export function notice(message) {
  const dialogStatus = document.querySelector('dialog[open] [data-dialog-status]');
  if (dialogStatus) {
    dialogStatus.textContent = message;
    return;
  }
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  clearTimeout(toastTimeout);
  toast.hidden = false;
  toast.textContent = message;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 3600);
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    const copied = await navigator.clipboard.writeText(text).then(() => true, () => false);
    if (copied) return;
  }
  const previousFocus = document.activeElement;
  const input = document.createElement('textarea');
  input.className = 'visually-hidden';
  input.readOnly = true;
  input.value = text;
  (document.querySelector('dialog[open]') || document.body).append(input);
  try {
    input.focus({ preventScroll: true });
    input.select();
    if (!document.execCommand('copy')) throw new Error('Copie indisponible');
  } finally {
    input.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function downloadText(title, text, ext = 'txt') {
  const slug = slugify(title) || 'prompt';
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}.${ext}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function applySavedTheme() {
  try {
    const prefs = JSON.parse(localStorage.getItem('devstart_ui_prefs') || '{}');
    if (prefs.theme === 'dark') document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    if (prefs.accent) document.documentElement.style.setProperty('--accent', prefs.accent);
    if (prefs.density === 'compact') document.documentElement.dataset.density = 'compact';
    else delete document.documentElement.dataset.density;
  } catch { /* ignore */ }
}

applySavedTheme();
