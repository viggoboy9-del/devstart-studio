import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import { analyzeSiteFiles, arrayBufferToBase64, parseImportedFileList } from './analyzer.js';

const slot = document.getElementById('app-sidebar-slot');
if (slot) {
  const initialTab = new URLSearchParams(location.search).get('tab');
  slot.innerHTML = renderSidebarMarkup(initialTab === 'sites' ? 'sites' : 'publish');
  initAppShell();
}
import { downloadBlob, escapeHtml, formatBytes, formatDate, guessMime, icon, isTextMime, makeDialog, notice, slugify } from './shared.js';
import {
  checkSlugAvailability,
  deleteSite,
  exportAccountBackup,
  getAccount,
  getCurrentAccountId,
  getSite,
  getSiteFiles,
  getSiteHistory,
  listSitesByOwner,
  publishSite,
  registerOrLoginAccount,
  rollbackSiteVersion,
  setCurrentAccountId,
  updateSiteStatus,
} from './storage.js';
import { createZipBlob } from './zip.js';
import { compareFiles, readDraft, removeDraft, writeDraft } from './editor-drafts.js';
import { createSiteTemplate } from './site-templates.js';

let stagedFiles = {};
let stagedAnalysis = null;
let activeEditorSlug = '';
let activeEditorFiles = {};
let activeEditorPath = '';
let previewDebounce;
let editorLoadedSlug = '';
let editorLoadSequence = 0;
let editorRevision = 0;
let editorDirty = false;
let draftTimer;
let autoPublishTimer;
let draftWrites = Promise.resolve();
let publishQueue = Promise.resolve();

const draftStatus = document.querySelector('#editor-draft-status');
const autoPublish = document.querySelector('#editor-auto-publish');

function queueDraftWrite(operation) {
  const result = draftWrites.then(operation);
  draftWrites = result.catch(() => {});
  return result;
}

async function saveEditorDraft() {
  clearTimeout(draftTimer);
  if (!editorLoadedSlug || !editorDirty) return;
  const slug = editorLoadedSlug;
  const revision = editorRevision;
  const files = structuredClone(activeEditorFiles);
  try {
    await queueDraftWrite(() => writeDraft(slug, files));
    if (editorLoadedSlug === slug && editorRevision === revision) draftStatus.textContent = 'Brouillon enregistré sur cet appareil';
  } catch (error) {
    draftStatus.textContent = 'Sauvegarde locale impossible';
    notice(error.message || 'Impossible de sauvegarder le brouillon.');
  }
}

function markEditorChanged() {
  if (!editorLoadedSlug) return;
  editorDirty = true;
  editorRevision += 1;
  draftStatus.textContent = 'Enregistrement du brouillon…';
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveEditorDraft, 400);
  scheduleAutoPublish();
}

function scheduleAutoPublish() {
  clearTimeout(autoPublishTimer);
  if (autoPublish.checked && editorLoadedSlug && editorDirty) {
    autoPublishTimer = setTimeout(() => publishEditorChanges(true), 10000);
  }
}

autoPublish.addEventListener('change', scheduleAutoPublish);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveEditorDraft();
});

const tabButtons = document.querySelectorAll('[data-tab]');
const panels = document.querySelectorAll('[data-panel]');
const dropzone = document.querySelector('#dropzone');
const fileInput = document.querySelector('#file-input');
const folderInput = document.querySelector('#folder-input');
const slugInput = document.querySelector('#slug-input');
const titleInput = document.querySelector('#title-input');
const descInput = document.querySelector('#desc-input');
const slugPreview = document.querySelector('#slug-preview');
const localRoutePreview = document.querySelector('#local-route-preview');
const slugStatus = document.querySelector('#slug-status');
const publishBtn = document.querySelector('#publish-btn');
const previewBeforeBtn = document.querySelector('#preview-before-publish');
const analysisContainer = document.querySelector('#analysis-container');
const analysisBadge = document.querySelector('#analysis-badge');
const publishedSuccess = document.querySelector('#published-success');
const accountBanner = document.querySelector('#publish-account-banner');

function switchTab(name) {
  tabButtons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  panels.forEach((p) => { p.hidden = p.dataset.panel !== name; });
  if (name === 'sites') renderMySites();
  if (name === 'editor') loadEditorSiteList();
}

tabButtons.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

async function refreshAccountBanner() {
  const id = getCurrentAccountId();
  const acc = id ? await getAccount(id) : null;
  const sites = acc ? await listSitesByOwner(acc.id) : [];
  document.querySelectorAll('[data-sites-count]').forEach((el) => { el.textContent = String(sites.length); });

  if (acc) {
    accountBanner.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><strong>Connecté : @${escapeHtml(acc.id)}</strong> <span style="font-size:12px;color:var(--body)">(${escapeHtml(acc.displayName)}) · ${sites.length} site(s)</span></div>
      <button class="button button-small button-light" type="button" data-open-acc-tab>Changer de compte</button>
    </div>`;
    accountBanner.querySelector('[data-open-acc-tab]').addEventListener('click', () => switchTab('account'));
  } else {
    accountBanner.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><strong>Aucun compte ID actif</strong><p style="font-size:12px;color:var(--body)">Crée un ID rapide ci-dessous ou clique sur « Mon Compte » pour publier.</p></div>
      <div style="display:flex;gap:6px;align-items:center">
        <input id="quick-inline-id" placeholder="Ton ID (ex. alex)" style="min-height:36px;padding:4px 9px;border:1px solid var(--line);border-radius:8px;background:var(--white);color:var(--ink);font-size:12px">
        <button class="button button-small button-dark" type="button" id="quick-inline-go">Activer</button>
      </div>
    </div>`;
    accountBanner.querySelector('#quick-inline-go').addEventListener('click', async () => {
      const val = accountBanner.querySelector('#quick-inline-id').value;
      try {
        const res = await registerOrLoginAccount({ id: val });
        notice(res.isNew ? `Compte @${res.account.id} créé !` : `Connecté à @${res.account.id}.`);
        await refreshAccountBanner();
        validateSlugAndButton();
      } catch (err) {
        notice(err.message);
      }
    });
  }
}

async function validateSlugAndButton() {
  const clean = slugify(slugInput.value);
  slugPreview.textContent = clean || 'nom';
  localRoutePreview.textContent = `/s/${clean || 'nom'}/`;
  const hasEntry = Boolean(stagedAnalysis?.entryFile);

  if (!clean) {
    slugStatus.textContent = 'Choisis un nom pour ton sous-domaine gratuit.';
    slugStatus.className = 'domain-status';
    publishBtn.disabled = true;
    return;
  }

  const check = await checkSlugAvailability(clean, getCurrentAccountId());
  if (!check.available) {
    slugStatus.textContent = check.reason;
    slugStatus.className = 'domain-status err';
    publishBtn.disabled = true;
  } else if (check.ownedBySelf) {
    slugStatus.textContent = `Le site /s/${clean}/ recevra une nouvelle version.`;
    slugStatus.className = 'domain-status ok';
    publishBtn.disabled = !hasEntry;
  } else {
    slugStatus.textContent = `Le chemin /s/${clean}/ est disponible sur cet appareil.`;
    slugStatus.className = 'domain-status ok';
    publishBtn.disabled = !hasEntry;
  }
  previewBeforeBtn.disabled = !hasEntry;
}

function renderAnalysis() {
  if (!stagedAnalysis || !Object.keys(stagedFiles).length) {
    analysisBadge.textContent = 'En attente de fichiers';
    return;
  }
  const a = stagedAnalysis;
  analysisBadge.textContent = `Score ${a.score}/100`;
  const filePills = Object.keys(stagedFiles).sort().slice(0, 40)
    .map((p) => `<span class="file-pill">${escapeHtml(p)}</span>`).join('');

  analysisContainer.innerHTML = `
    <div class="analysis-score">
      <div class="score-ring">${a.score}</div>
      <div>
        <strong>${a.entryFile ? 'Prêt pour la publication immédiate' : 'Fichier HTML principal manquant'}</strong>
        <p style="font-size:12px;color:var(--body)">${a.stats.totalFiles} fichier(s) · ${formatBytes(a.stats.totalBytes)} · ${a.stats.htmlCount} HTML · ${a.stats.cssCount} CSS · ${a.stats.jsCount} JS · ${a.stats.mediaCount} média(s)</p>
      </div>
    </div>
    <div class="check-list">
      ${a.checks.map((c) => `<div class="check-item ${c.level}"><span class="check-dot"></span><div><strong>${escapeHtml(c.label)}</strong><div style="color:var(--body)">${escapeHtml(c.detail)}</div></div></div>`).join('')}
    </div>
    <p class="eyebrow" style="margin-bottom:6px">ARBORESCENCE DÉTECTÉE</p>
    <div class="file-pills">${filePills}</div>
  `;
}

async function ingestFiles(fileList) {
  try {
    publishedSuccess.hidden = true;
    stagedFiles = await parseImportedFileList(fileList);
    stagedAnalysis = analyzeSiteFiles(stagedFiles);
    if (stagedAnalysis.detectedTitle && !titleInput.value.trim()) {
      titleInput.value = stagedAnalysis.detectedTitle;
    }
    if (stagedAnalysis.detectedDescription && !descInput.value.trim()) {
      descInput.value = stagedAnalysis.detectedDescription;
    }
    if (!slugInput.value.trim() && stagedAnalysis.detectedTitle) {
      slugInput.value = slugify(stagedAnalysis.detectedTitle).slice(0, 28);
    }
    renderAnalysis();
    await validateSlugAndButton();
    notice(`${Object.keys(stagedFiles).length} fichier(s) analysé(s).`);
  } catch (err) {
    notice(`Erreur d’import : ${err.message}`);
  }
}

document.querySelector('#pick-zip-html').addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });

document.querySelector('#create-template').addEventListener('click', async () => {
  const name = document.querySelector('#template-name').value.trim() || 'Mon nouveau projet';
  const kind = document.querySelector('#template-kind').value;
  stagedFiles = createSiteTemplate(kind, name);
  stagedAnalysis = analyzeSiteFiles(stagedFiles);
  titleInput.value = name;
  slugInput.value = slugify(name);
  descInput.value = stagedAnalysis.detectedDescription || '';
  publishedSuccess.hidden = true;
  renderAnalysis();
  await validateSlugAndButton();
  notice('Modèle créé. Tu peux ouvrir l’aperçu ou publier les fichiers.');
});
document.querySelector('#pick-folder').addEventListener('click', (e) => { e.stopPropagation(); folderInput.click(); });
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', () => { if (fileInput.files.length) ingestFiles(fileInput.files); fileInput.value = ''; });
folderInput.addEventListener('change', () => { if (folderInput.files.length) ingestFiles(folderInput.files); folderInput.value = ''; });

['dragenter', 'dragover'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); }));
['dragleave', 'drop'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove('is-dragover'); }));
dropzone.addEventListener('drop', (e) => {
  if (e.dataTransfer?.files?.length) ingestFiles(e.dataTransfer.files);
});

document.querySelector('#load-starter-site').addEventListener('click', () => {
  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mon Premier Site DevStart</title>
  <meta name="description" content="Site vitrine publié instantanément via DevStart.">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="hero">
    <span class="pill">PUBLIÉ VIA DEVSTART</span>
    <h1>Bonjour, voici mon site autonome.</h1>
    <p>Aucune interface DevStart n’apparaît ici : tu peux modifier ce HTML, CSS et JS à tout moment depuis Mes Sites.</p>
    <button id="cta">Tester l’interactivité</button>
    <p id="out"></p>
  </main>
  <script src="app.js"></script>
</body>
</html>`;
  const css = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:linear-gradient(135deg,#0f2920,#1c4a38);color:#f3faf4;padding:24px}.hero{max-width:620px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:22px;padding:36px;backdrop-filter:blur(12px)}.pill{display:inline-block;padding:5px 12px;border-radius:99px;background:#d1f580;color:#15372e;font-size:11px;font-weight:800;letter-spacing:.1em}h1{font-size:clamp(28px,5vw,44px);margin:14px 0 10px;line-height:1.1}p{color:#cce2d3;line-height:1.6}button{margin-top:10px;padding:12px 18px;border:0;border-radius:10px;background:#d1f580;color:#15372e;font-weight:800;cursor:pointer}`;
  const js = `document.getElementById('cta').addEventListener('click',()=>{document.getElementById('out').textContent='Interaction JavaScript 100% fonctionnelle !';});`;
  stagedFiles = {
    'index.html': { mime: 'text/html; charset=utf-8', text: html, base64: null, size: html.length },
    'style.css': { mime: 'text/css; charset=utf-8', text: css, base64: null, size: css.length },
    'app.js': { mime: 'application/javascript; charset=utf-8', text: js, base64: null, size: js.length },
  };
  stagedAnalysis = analyzeSiteFiles(stagedFiles);
  if (!slugInput.value.trim()) slugInput.value = `mon-site-${Math.floor(100 + Math.random() * 899)}`;
  titleInput.value = stagedAnalysis.detectedTitle;
  descInput.value = stagedAnalysis.detectedDescription;
  renderAnalysis();
  validateSlugAndButton();
  notice('Modèle starter chargé !');
});

slugInput.addEventListener('input', validateSlugAndButton);

previewBeforeBtn.addEventListener('click', () => {
  if (!stagedAnalysis?.entryFile) return;
  const html = buildStandaloneBlobPreview(stagedFiles, stagedAnalysis.entryFile);
  const w = window.open('', '_blank');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
});

function buildStandaloneBlobPreview(filesMap, entryPath) {
  const entry = filesMap[entryPath];
  if (!entry || entry.text == null) return '<p>Aperçu indisponible.</p>';
  let html = entry.text;
  for (const [p, f] of Object.entries(filesMap)) {
    if (p === entryPath) continue;
    let blob;
    if (f.text != null) blob = new Blob([f.text], { type: f.mime || 'text/plain' });
    else if (f.base64) {
      const bin = atob(f.base64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      blob = new Blob([arr], { type: f.mime || 'application/octet-stream' });
    }
    if (blob) {
      const burl = URL.createObjectURL(blob);
      const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(["'])(\\.\\/|\\/)?${escaped}(\\?[^"']*)?\\1`, 'g');
      html = html.replace(re, `$1${burl}$1`);
    }
  }
  return html;
}

document.querySelector('#publish-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  let ownerId = getCurrentAccountId();
  if (!ownerId) {
    const inlineVal = document.querySelector('#quick-inline-id')?.value?.trim();
    if (inlineVal) {
      const res = await registerOrLoginAccount({ id: inlineVal });
      ownerId = res.account.id;
    } else {
      notice('Crée ou active d’abord ton ID utilisateur.');
      document.querySelector('#quick-inline-id')?.focus();
      return;
    }
  }

  try {
    const site = await publishSite({
      slug: slugInput.value,
      ownerId,
      title: titleInput.value,
      description: descInput.value,
      entryFile: stagedAnalysis?.entryFile || 'index.html',
      files: stagedFiles,
      analysis: stagedAnalysis,
      note: 'Publication depuis studio Publier',
    });

    const livePath = `/s/${site.slug}/`;
    publishedSuccess.hidden = false;
    publishedSuccess.innerHTML = `
      <h3>Site publié immédiatement (v${site.version}) !</h3>
      <p>Adresse locale : <code>${escapeHtml(location.origin + livePath)}</code><br>Ce site est disponible sur cet appareil.</p>
      <div class="button-row" style="margin-top:12px">
        <a class="button button-acid" href="${livePath}" target="_blank" rel="noopener">${icon('diagonal')} Ouvrir mon site seul</a>
        <button class="button button-light" type="button" id="edit-just-published">${icon('edit')} Modifier le code</button>
        <button class="button button-light" type="button" id="view-in-mysites">${icon('globe')} Voir dans Mes Sites</button>
      </div>
    `;
    publishedSuccess.querySelector('#edit-just-published').addEventListener('click', () => {
      activeEditorSlug = site.slug;
      switchTab('editor');
    });
    publishedSuccess.querySelector('#view-in-mysites').addEventListener('click', () => switchTab('sites'));
    await refreshAccountBanner();
    notice(`Version de ${site.title} enregistrée sur cet appareil.`);
  } catch (err) {
    notice(err.message);
  }
});

// === TAB 2: MES SITES ===
async function renderMySites() {
  const container = document.querySelector('#sites-list-container');
  const ownerId = getCurrentAccountId();
  if (!ownerId) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><strong>Connecte-toi avec ton ID utilisateur</strong><p>Active ton compte dans l’onglet « Mon Compte » ou « Publier un site » pour voir tes sites.</p><button class="button button-dark" type="button" id="go-acc">Activer mon ID</button></div>`;
    container.querySelector('#go-acc')?.addEventListener('click', () => switchTab('account'));
    return;
  }
  let sites = await listSitesByOwner(ownerId);
  const totalSites = sites.length;
  const query = document.querySelector('#site-search').value.trim().toLowerCase();
  const sort = document.querySelector('#site-sort').value;
  sites = sites.filter(site => !query || `${site.title} ${site.slug}`.toLowerCase().includes(query));
  if (sort === 'name') sites.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  if (sort === 'size') sites.sort((a, b) => b.totalBytes - a.totalBytes);
  document.querySelector('#site-list-summary').textContent = `${sites.length} sur ${totalSites} site(s)`;
  if (!sites.length) {
    if (totalSites && query) {
      container.innerHTML = '<div class="empty-state"><strong>Aucun site ne correspond à la recherche.</strong></div>';
      return;
    }
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><strong>Aucun site publié pour @${escapeHtml(ownerId)}</strong><p>Importe un fichier ZIP ou HTML pour publier ton premier site.</p><button class="button button-dark" type="button" id="go-pub">Publier mon premier site</button></div>`;
    container.querySelector('#go-pub')?.addEventListener('click', () => switchTab('publish'));
    return;
  }

  container.innerHTML = sites.map((s) => `
    <article class="site-card">
      <div class="site-card-head">
        <div>
          <h3 style="font-size:18px;font-weight:800">${escapeHtml(s.title)}</h3>
          <a class="site-domain-link" href="/s/${escapeHtml(s.slug)}/" target="_blank" rel="noopener">/s/${escapeHtml(s.slug)}/ ${icon('diagonal')}</a>
        </div>
        <span class="site-badge ${s.status === 'paused' ? 'paused' : ''}">${s.status === 'paused' ? 'En pause' : `En ligne · v${s.version}`}</span>
      </div>
      ${s.description ? `<p style="font-size:13px;color:var(--body)">${escapeHtml(s.description)}</p>` : ''}
      <div class="site-meta-row">
        <span>${s.filesCount} fichier(s)</span>
        <span>${formatBytes(s.totalBytes)}</span>
        <span>Score ${s.analysis?.score ?? '—'}/100</span>
        <span>MAJ ${formatDate(s.updatedAt)}</span>
      </div>
      <div class="site-card-actions">
        <a class="button button-small button-dark" href="/s/${escapeHtml(s.slug)}/" target="_blank" rel="noopener">${icon('eye')} Ouvrir seul</a>
        <button class="button button-small button-light" type="button" data-edit-site="${escapeHtml(s.slug)}">${icon('edit')} Modifier</button>
        <button class="button button-small button-acid" type="button" data-agent-site="${escapeHtml(s.slug)}">${icon('bot')} Agent IA</button>
        <button class="button button-small button-light" type="button" data-zip-site="${escapeHtml(s.slug)}">${icon('download')} ZIP</button>
        <button class="button button-small button-light" type="button" data-copy-site="${escapeHtml(s.slug)}">Dupliquer</button>
        <button class="button button-small button-light" type="button" data-toggle-site="${escapeHtml(s.slug)}">${s.status === 'paused' ? 'Réactiver' : 'Pause'}</button>
        <button class="icon-button" type="button" data-del-site="${escapeHtml(s.slug)}" title="Supprimer">${icon('trash')}</button>
      </div>
    </article>
  `).join('');

  container.querySelectorAll('[data-edit-site]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeEditorSlug = btn.dataset.editSite;
      switchTab('editor');
    });
  });
  container.querySelectorAll('[data-agent-site]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.location.href = `/agent/?site=${encodeURIComponent(btn.dataset.agentSite)}`;
    });
  });
  container.querySelectorAll('[data-zip-site]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slug = btn.dataset.zipSite;
      const filesMap = await getSiteFiles(slug);
      const enc = new TextEncoder();
      const list = Object.values(filesMap).map((f) => {
        if (f.text != null) return { name: f.path, bytes: enc.encode(f.text) };
        const bin = atob(f.base64 || '');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return { name: f.path, bytes: arr };
      });
      const blob = await createZipBlob(list);
      downloadBlob(`${slug}.zip`, blob);
      notice(`Archive ${slug}.zip exportée.`);
    });
  });
  container.querySelectorAll('[data-toggle-site]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const s = await getSite(btn.dataset.toggleSite);
      await updateSiteStatus(s.slug, s.status === 'paused' ? 'online' : 'paused');
      notice(s.status === 'paused' ? 'Site réactivé.' : 'Site mis en pause.');
      renderMySites();
    });
  });
  container.querySelectorAll('[data-copy-site]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const source = await getSite(btn.dataset.copySite);
      if (!source) return;
      const proposed = prompt('Nom du nouveau site', `${source.slug}-copie`);
      if (!proposed) return;
      const slug = slugify(proposed);
      const availability = await checkSlugAvailability(slug);
      if (!availability.available || availability.ownedBySelf) return notice(availability.reason || 'Ce nom existe déjà.');
      try {
        await publishSite({
          slug, ownerId, title: `${source.title} (copie)`, description: source.description,
          entryFile: source.entryFile, files: await getSiteFiles(source.slug),
          analysis: source.analysis, note: `Copie de ${source.title}`,
        });
        notice('Site dupliqué.');
        await refreshAccountBanner();
        await renderMySites();
      } catch (error) {
        notice(error.message || 'Duplication impossible.');
      }
    });
  });
  container.querySelectorAll('[data-del-site]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slug = btn.dataset.delSite;
      if (!confirm(`Supprimer définitivement le site "${slug}" ?`)) return;
      await deleteSite(slug);
      await refreshAccountBanner();
      renderMySites();
      notice('Site supprimé.');
    });
  });
}

document.querySelector('#new-site-from-list').addEventListener('click', () => switchTab('publish'));
document.querySelector('#site-search').addEventListener('input', renderMySites);
document.querySelector('#site-sort').addEventListener('change', renderMySites);

// === TAB 3: LIVE EDITOR & UPDATES ===
const siteSelect = document.querySelector('#editor-site-select');
const fileTreeEl = document.querySelector('#editor-file-tree');
const codeArea = document.querySelector('#editor-code-area');
const binaryPreview = document.querySelector('#editor-binary-preview');
const currentFileLabel = document.querySelector('#editor-current-file');
const previewFrame = document.querySelector('#editor-preview-frame');
const versionBadge = document.querySelector('#editor-version-badge');
const openLiveLink = document.querySelector('#editor-open-live');

async function loadEditorSiteList() {
  const ownerId = getCurrentAccountId();
  const sites = ownerId ? await listSitesByOwner(ownerId) : [];
  if (!sites.length) {
    siteSelect.innerHTML = '<option value="">Aucun site publié</option>';
    fileTreeEl.innerHTML = '';
    codeArea.value = '';
    return;
  }
  siteSelect.innerHTML = sites.map((s) => `<option value="${escapeHtml(s.slug)}">${escapeHtml(s.title)} (${escapeHtml(s.slug)})</option>`).join('');
  if (!activeEditorSlug || !sites.some((s) => s.slug === activeEditorSlug)) {
    activeEditorSlug = sites[0].slug;
  }
  siteSelect.value = activeEditorSlug;
  await openSiteInEditor(activeEditorSlug);
}

async function openSiteInEditor(slug) {
  const sequence = ++editorLoadSequence;
  clearTimeout(autoPublishTimer);
  await saveEditorDraft();
  const [site, files, draft] = await Promise.all([
    getSite(slug), getSiteFiles(slug), readDraft(slug).catch(() => null),
  ]);
  if (sequence !== editorLoadSequence) return;
  activeEditorSlug = slug;
  editorLoadedSlug = slug;
  activeEditorFiles = draft?.files || files;
  editorRevision += 1;
  editorDirty = Boolean(draft);
  draftStatus.textContent = draft ? 'Brouillon local restauré' : 'Version publiée chargée';
  versionBadge.textContent = site ? `v${site.version}` : '—';
  openLiveLink.href = `/s/${slug}/`;
  const paths = Object.keys(activeEditorFiles).sort();
  activeEditorPath = activeEditorFiles['index.html'] ? 'index.html' : (paths[0] || '');
  renderEditorTree();
  selectEditorFile(activeEditorPath);
  refreshEditorPreview();
  scheduleAutoPublish();
}

function renderEditorTree() {
  const paths = Object.keys(activeEditorFiles).sort();
  fileTreeEl.innerHTML = paths.map((p) => `
    <button type="button" class="file-tree-btn ${p === activeEditorPath ? 'is-active' : ''}" data-file-path="${escapeHtml(p)}">
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(p)}</span>
      <span style="font-size:10px;opacity:.65">${formatBytes(activeEditorFiles[p].size)}</span>
    </button>
  `).join('');
  fileTreeEl.querySelectorAll('[data-file-path]').forEach((btn) => {
    btn.addEventListener('click', () => selectEditorFile(btn.dataset.filePath));
  });
}

function selectEditorFile(path) {
  activeEditorPath = path;
  currentFileLabel.textContent = path || 'Aucun fichier';
  renderEditorTree();
  const file = activeEditorFiles[path];
  if (!file) {
    codeArea.hidden = false;
    binaryPreview.hidden = true;
    codeArea.value = '';
    return;
  }
  if (file.text != null) {
    codeArea.hidden = false;
    binaryPreview.hidden = true;
    codeArea.value = file.text;
  } else {
    codeArea.hidden = true;
    binaryPreview.hidden = false;
    if (file.mime?.startsWith('image/') && file.base64) {
      binaryPreview.innerHTML = `<img src="data:${file.mime};base64,${file.base64}" alt="${escapeHtml(path)}" style="max-height:260px;border-radius:10px"><p style="margin-top:8px;font-size:12px;color:var(--body)">${escapeHtml(path)} (${formatBytes(file.size)})</p>`;
    } else {
      binaryPreview.innerHTML = `<p style="font-size:13px;color:var(--body)">Fichier binaire : ${escapeHtml(path)} (${formatBytes(file.size)})</p>`;
    }
  }
}

function refreshEditorPreview() {
  if (!activeEditorSlug || !Object.keys(activeEditorFiles).length) return;
  const entry = activeEditorFiles['index.html'] ? 'index.html' : Object.keys(activeEditorFiles).find((p) => /\.html?$/i.test(p));
  if (!entry) return;
  previewFrame.srcdoc = buildStandaloneBlobPreview(activeEditorFiles, entry);
}

codeArea.addEventListener('input', () => {
  if (!activeEditorPath || !activeEditorFiles[activeEditorPath]) return;
  activeEditorFiles[activeEditorPath].text = codeArea.value;
  activeEditorFiles[activeEditorPath].size = new TextEncoder().encode(codeArea.value).length;
  markEditorChanged();
  clearTimeout(previewDebounce);
  previewDebounce = setTimeout(refreshEditorPreview, 320);
});

siteSelect.addEventListener('change', () => {
  if (siteSelect.value) openSiteInEditor(siteSelect.value);
});
document.querySelector('#preview-refresh').addEventListener('click', refreshEditorPreview);

document.querySelector('#editor-add-file').addEventListener('click', () => {
  if (!activeEditorSlug) return;
  const name = prompt('Nom du nouveau fichier (ex. about.html, css/theme.css, app.js) :');
  if (!name) return;
  const clean = name.trim().replace(/^\/+/, '');
  const mime = guessMime(clean);
  activeEditorFiles[clean] = {
    key: `${activeEditorSlug}::${clean}`,
    slug: activeEditorSlug,
    path: clean,
    mime,
    text: isTextMime(mime, clean) ? '' : null,
    base64: null,
    size: 0,
  };
  markEditorChanged();
  selectEditorFile(clean);
});

const editorAssetInput = document.querySelector('#editor-asset-input');
document.querySelector('#editor-upload-asset').addEventListener('click', () => editorAssetInput.click());
editorAssetInput.addEventListener('change', async () => {
  for (const f of Array.from(editorAssetInput.files || [])) {
    const mime = f.type || guessMime(f.name);
    if (isTextMime(mime, f.name)) {
      const text = await f.text();
      activeEditorFiles[f.name] = { slug: activeEditorSlug, path: f.name, mime, text, base64: null, size: f.size };
    } else {
      const buf = await f.arrayBuffer();
      activeEditorFiles[f.name] = { slug: activeEditorSlug, path: f.name, mime, text: null, base64: arrayBufferToBase64(buf), size: f.size };
    }
  }
  renderEditorTree();
  refreshEditorPreview();
  markEditorChanged();
  notice('Fichier(s) ajouté(s) au projet.');
  editorAssetInput.value = '';
});

document.querySelector('#editor-delete-file').addEventListener('click', () => {
  if (!activeEditorPath || !activeEditorFiles[activeEditorPath]) return;
  if (!confirm(`Supprimer "${activeEditorPath}" ?`)) return;
  delete activeEditorFiles[activeEditorPath];
  markEditorChanged();
  const next = Object.keys(activeEditorFiles)[0] || '';
  selectEditorFile(next);
  refreshEditorPreview();
});

function publishEditorChanges(automatic = false) {
  if (!editorLoadedSlug) return;
  clearTimeout(autoPublishTimer);
  const slug = editorLoadedSlug;
  const revision = editorRevision;
  const files = structuredClone(activeEditorFiles);
  const noteInput = document.querySelector('#editor-commit-note');
  const requestedNote = noteInput.value.trim();
  publishQueue = publishQueue.then(async () => {
    const site = await getSite(slug);
    if (!site) throw new Error('Site introuvable.');
    const analysis = analyzeSiteFiles(files);
    if (!analysis.entryFile) throw new Error('Ajoute une page HTML avant de publier.');
    const updated = await publishSite({
      slug, ownerId: site.ownerId, title: site.title, description: site.description,
      entryFile: files[site.entryFile] ? site.entryFile : analysis.entryFile,
      files, analysis,
      note: requestedNote || (automatic ? 'Mise à jour automatique' : 'Mise à jour depuis l’éditeur'),
    });
    if (editorLoadedSlug === slug && editorRevision === revision) {
      editorDirty = false;
      clearTimeout(draftTimer);
      await queueDraftWrite(() => removeDraft(slug));
      versionBadge.textContent = `v${updated.version}`;
      noteInput.value = '';
      draftStatus.textContent = 'Version publiée sur cet appareil';
    }
    notice(`Version v${updated.version} enregistrée.`);
  }).catch((error) => {
    draftStatus.textContent = 'Mise à jour interrompue';
    notice(error.message || 'Impossible de publier la mise à jour.');
  });
  return publishQueue;
}

document.querySelector('#editor-push-update').addEventListener('click', () => publishEditorChanges());

const editorZipInput = document.querySelector('#editor-zip-input');
document.querySelector('#editor-import-zip').addEventListener('click', () => {
  if (editorLoadedSlug) editorZipInput.click();
  else notice('Choisis d’abord un site à modifier.');
});

editorZipInput.addEventListener('change', async () => {
  const archive = editorZipInput.files[0];
  const slug = editorLoadedSlug;
  editorZipInput.value = '';
  if (!archive || !slug) return;
  try {
    const imported = await parseImportedFileList([archive]);
    if (!Object.keys(imported).length) throw new Error('Cette archive est vide.');
    if (slug !== editorLoadedSlug) return;
    const dialog = makeDialog('zip-update', `
      <p>Choisis comment appliquer cette archive au brouillon du site.</p>
      <label class="editor-dialog-label">Mode d’import
        <select id="zip-update-mode">
          <option value="merge">Fusionner les fichiers</option>
          <option value="replace">Remplacer tous les fichiers</option>
        </select>
      </label>
      <pre id="zip-update-summary" class="zip-update-summary"></pre>
      <div class="button-row">
        <button type="button" class="button button-dark" id="zip-update-apply">Appliquer au brouillon</button>
        <button type="button" class="button button-light" id="zip-update-cancel">Annuler</button>
      </div>`);
    dialog.title.textContent = 'Importer une mise à jour ZIP';
    dialog.kicker.textContent = archive.name;
    const mode = dialog.dialog.querySelector('#zip-update-mode');
    const summary = dialog.dialog.querySelector('#zip-update-summary');
    const makeFiles = () => {
      const next = mode.value === 'merge' ? { ...activeEditorFiles } : {};
      for (const [path, file] of Object.entries(imported)) {
        next[path] = { ...file, key: `${slug}::${path}`, slug, path };
      }
      return next;
    };
    const describe = () => {
      const diff = compareFiles(activeEditorFiles, makeFiles());
      summary.textContent = `Ajoutés : ${diff.added.length} · Modifiés : ${diff.changed.length} · Retirés : ${diff.removed.length}\n` +
        [...diff.added.map(p => `+ ${p}`), ...diff.changed.map(p => `~ ${p}`), ...diff.removed.map(p => `− ${p}`)]
          .slice(0, 35).join('\n');
    };
    mode.addEventListener('change', describe);
    dialog.dialog.querySelector('#zip-update-cancel').addEventListener('click', () => dialog.dialog.close());
    dialog.dialog.querySelector('#zip-update-apply').addEventListener('click', () => {
      if (slug !== editorLoadedSlug) { dialog.dialog.close(); return; }
      const next = makeFiles();
      if (!analyzeSiteFiles(next).entryFile) {
        notice('Le projet doit contenir une page HTML.');
        return;
      }
      activeEditorFiles = next;
      const paths = Object.keys(next).sort();
      selectEditorFile(next[activeEditorPath] ? activeEditorPath : (next['index.html'] ? 'index.html' : paths[0]));
      markEditorChanged();
      refreshEditorPreview();
      dialog.dialog.close();
      notice('Archive appliquée au brouillon.');
    });
    dialog.dialog.addEventListener('close', () => dialog.dialog.remove(), { once: true });
    describe();
    dialog.dialog.showModal();
  } catch (error) {
    notice(error.message || 'Import ZIP impossible.');
  }
});

document.querySelector('#editor-export-draft').addEventListener('click', async () => {
  if (!editorLoadedSlug) return notice('Choisis d’abord un site à exporter.');
  try {
    const encoder = new TextEncoder();
    const files = Object.values(activeEditorFiles).map(file => ({
      name: file.path,
      bytes: file.text != null ? encoder.encode(file.text) : Uint8Array.from(atob(file.base64 || ''), c => c.charCodeAt(0)),
    }));
    downloadBlob(`${editorLoadedSlug}-brouillon.zip`, await createZipBlob(files));
  } catch (error) {
    notice(error.message || 'Export ZIP impossible.');
  }
});

document.querySelector('#editor-ask-agent').addEventListener('click', () => {
  if (activeEditorSlug) window.location.href = `/agent/?site=${encodeURIComponent(activeEditorSlug)}`;
});

let historyDialog;
document.querySelector('#editor-history-btn').addEventListener('click', async () => {
  if (!activeEditorSlug) return;
  if (!historyDialog) {
    historyDialog = makeDialog('history', '<div data-history-list style="display:grid;gap:8px"></div>');
    historyDialog.kicker.textContent = 'HISTORIQUE DES VERSIONS';
    historyDialog.title.textContent = 'Restaurer une version';
  }
  const rows = await getSiteHistory(activeEditorSlug);
  const listEl = historyDialog.dialog.querySelector('[data-history-list]');
  listEl.innerHTML = rows.length ? rows.map((r) => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid var(--line);border-radius:10px">
      <div><strong>v${r.version}</strong> — ${escapeHtml(r.note)}<div style="font-size:11px;color:var(--body)">${formatDate(r.createdAt)} · ${r.filesCount} fichier(s)</div></div>
      <button class="button button-small button-light" type="button" data-rollback="${r.version}">Restaurer</button>
    </div>
  `).join('') : '<p>Aucune archive précédente.</p>';

  listEl.querySelectorAll('[data-rollback]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await rollbackSiteVersion(activeEditorSlug, Number(btn.dataset.rollback));
      historyDialog.dialog.close();
      await openSiteInEditor(activeEditorSlug);
      notice(`Version v${btn.dataset.rollback} restaurée !`);
    });
  });
  historyDialog.dialog.showModal();
});

// === TAB 4: ACCOUNT & BACKUP ===
document.querySelector('#account-page-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const res = await registerOrLoginAccount({
      id: fd.get('id'),
      displayName: fd.get('displayName'),
      email: fd.get('email'),
      pin: fd.get('pin'),
    });
    notice(res.isNew ? `Compte @${res.account.id} créé !` : `Connecté à @${res.account.id}.`);
    await refreshAccountBanner();
    validateSlugAndButton();
  } catch (err) {
    notice(err.message);
  }
});

document.querySelector('#account-logout-btn').addEventListener('click', async () => {
  setCurrentAccountId('');
  await refreshAccountBanner();
  notice('Session déconnectée.');
});

document.querySelector('#export-backup-btn').addEventListener('click', async () => {
  const id = getCurrentAccountId();
  if (!id) return notice('Connecte-toi d’abord avec un ID.');
  const bundle = await exportAccountBackup(id);
  downloadBlob(`devstart-backup-${id}.json`, new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
  notice('Sauvegarde JSON téléchargée.');
});

const importBackupInput = document.querySelector('#import-backup-input');
document.querySelector('#import-backup-btn').addEventListener('click', () => importBackupInput.click());
importBackupInput.addEventListener('change', async () => {
  const file = importBackupInput.files?.[0];
  if (!file) return;
  try {
    const bundle = JSON.parse(await file.text());
    if (bundle.account?.id) {
      await registerOrLoginAccount({ id: bundle.account.id, displayName: bundle.account.displayName, email: bundle.account.email });
    }
    for (const item of bundle.sites || []) {
      await publishSite({
        slug: item.site.slug,
        ownerId: item.site.ownerId || bundle.account.id,
        title: item.site.title,
        description: item.site.description,
        entryFile: item.site.entryFile,
        files: item.files,
        analysis: item.site.analysis,
        note: 'Import sauvegarde JSON',
      });
    }
    await refreshAccountBanner();
    notice('Sauvegarde restaurée !');
  } catch (err) {
    notice(`Sauvegarde invalide : ${err.message}`);
  }
  importBackupInput.value = '';
});

window.addEventListener('devstart:account-changed', () => {
  refreshAccountBanner();
  validateSlugAndButton();
});

// Handle deep links ?tab=sites or ?edit=slug
const urlParams = new URLSearchParams(location.search);
if (urlParams.get('edit')) {
  activeEditorSlug = urlParams.get('edit');
  switchTab('editor');
} else if (urlParams.get('tab')) {
  switchTab(urlParams.get('tab'));
}

refreshAccountBanner();
validateSlugAndButton();
