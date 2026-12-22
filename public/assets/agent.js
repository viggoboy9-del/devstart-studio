import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import {
  AI_SKILLS,
  CODE_SNIPPETS,
  LOGO_TEMPLATES,
  SVG_ICONS_PACK,
  buildSvgIconMarkup,
  buildSystemPromptWithKnowledge,
  getActiveSkillIds,
  getMemory,
  optimizePromptForSite,
  saveActiveSkillIds,
  saveMemory,
} from './ai-knowledge.js';
import { analyzeSiteFiles, parseImportedFileList } from './analyzer.js';
import { applySavedTheme, copyText, downloadBlob, downloadText, escapeHtml, icon, makeDialog, notice, slugify } from './shared.js';
import { getCurrentAccountId, getSiteFiles, listSitesByOwner, publishSite, registerOrLoginAccount } from './storage.js';
import { createZipBlob } from './zip.js';

// Mount App Shell Sidebar
document.getElementById('app-sidebar-slot').innerHTML = renderSidebarMarkup('agent');
initAppShell();

const SETTINGS_KEY = 'devstart_agent_settings_v3';
const CONVS_KEY = 'devstart_agent_conversations_v3';

// Note: 'devstart' is powered server-side by DevStart Studio Intégré — never expose underlying engine details in client code.
const PROVIDERS = {
  devstart: {
    label: 'DevStart Studio Intégré',
    badge: 'Inclus',
    endpoint: '',
    models: ['devstart-pro-v2', 'devstart-fast-v2'],
    hint: 'Moteur IA principal inclus gratuitement avec DevStart. Génération web, SVG, mémoire et skills actifs.',
  },
  openrouter: {
    label: 'OpenRouter',
    badge: 'BYOK',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    models: [
      'anthropic/claude-3.7-sonnet',
      'openai/gpt-4o',
      'google/gemini-2.5-pro',
      'deepseek/deepseek-r1',
      'meta-llama/llama-3.3-70b-instruct:free',
      'qwen/qwen-2.5-coder-32b-instruct:free',
    ],
    hint: 'Connecte ta clé OpenRouter (sk-or-...) pour accéder à des dizaines de modèles.',
  },
  nvidia: {
    label: 'NVIDIA NIM',
    badge: 'BYOK',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    models: [
      'nvidia/llama-3.1-nemotron-70b-instruct',
      'meta/llama-3.3-70b-instruct',
      'qwen/qwen2.5-coder-32b-instruct',
      'deepseek-ai/deepseek-r1',
      'mistralai/codestral-22b-instruct-v0.1',
    ],
    hint: 'Connecte ta clé NVIDIA NIM (nvapi-...). Passe automatiquement par le proxy serveur.',
  },
  openai: {
    label: 'OpenAI / Codex',
    badge: 'BYOK',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    models: ['codex-mini-latest', 'gpt-4.1', 'gpt-4o', 'o3-mini', 'gpt-4o-mini'],
    hint: 'Connecte ta clé OpenAI / Codex (sk-...).',
  },
  anthropic: {
    label: 'Anthropic Claude',
    badge: 'BYOK',
    endpoint: 'https://api.anthropic.com/v1/messages',
    models: ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    hint: 'Connecte ta clé Anthropic (sk-ant-...).',
  },
  gemini: {
    label: 'Google Gemini',
    badge: 'BYOK',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    hint: 'Connecte ta clé Google AI Studio (AIza...).',
  },
  custom: {
    label: 'Endpoint personnalisé / Local',
    badge: 'Custom',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    models: ['qwen2.5-coder:14b', 'llama3.2', 'mistral'],
    hint: 'Tout endpoint compatible OpenAI (Ollama, LM Studio, vLLM, proxy perso).',
  },
};

const PERSONAS = {
  autonomous: 'Tu es DevStart Agent, un architecte Web senior, designer UI/UX primé et ingénieur frontend expert. Tu livres des créations modernes, propres, complètes et visuellement remarquables.',
  designer: 'Tu es DevStart Directeur Artistique : tu conçois des identités visuelles fortes, des palettes équilibrées, des grilles Bento élégantes et des SVG vectoriels haute qualité.',
  mentor: 'Tu es DevStart Mentor : tu guides l’utilisateur étape par étape avec clarté tout en produisant du code exemplaire.',
};

const DEFAULT_SETTINGS = {
  provider: 'devstart',
  model: 'devstart-pro-v2',
  apiKeys: {},
  customEndpoints: {},
  temperature: 0.55,
  maxTokens: 8192,
  useServerProxy: true,
  optimizePrompts: true,
  persona: 'autonomous',
  systemPrompt: '',
};

function loadSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (parsed.provider && !PROVIDERS[parsed.provider]) parsed.provider = 'devstart';
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  updateTopLabels();
}

function createEmptyConv() {
  return {
    id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'Nouvelle session',
    createdAt: Date.now(),
    messages: [],
  };
}

function loadConversations() {
  try {
    const arr = JSON.parse(localStorage.getItem(CONVS_KEY) || '[]');
    if (Array.isArray(arr) && arr.length) return arr;
  } catch { /* ignore */ }
  return [createEmptyConv()];
}

let settings = loadSettings();
let conversations = loadConversations();
let activeConvId = conversations[0].id;
let pendingAttachments = [];
let selectedSiteContext = '';
let activeProject = null; // { title, slug, files: { path: { path, text, mime, size } } }
let activeInspTab = 'preview';
let activeCodeFile = 'index.html';
let inspectorMobilePreview = false;
let isGenerating = false;
let settingsDialog;

const workspaceEl = document.getElementById('agent-workspace');
const convPanelEl = document.getElementById('agent-conv-panel');
const inspectorEl = document.getElementById('agent-inspector');
const inspBodyEl = document.getElementById('insp-body');
const messagesEl = document.getElementById('agent-messages');
const convListEl = document.getElementById('conv-list');
const convSearchEl = document.getElementById('conv-search');
const inputEl = document.getElementById('agent-input');
const formEl = document.getElementById('agent-form');
const sendBtn = document.getElementById('send-btn');
const attachBarEl = document.getElementById('attachments-bar');
const siteContextSelect = document.getElementById('agent-site-context');
const optimizeBtn = document.getElementById('optimize-toggle');

// On mobile start with inspector closed; on wide desktop keep inspector open
if (window.innerWidth <= 1180) {
  workspaceEl.classList.add('inspector-closed');
}
if (window.innerWidth <= 1180) {
  workspaceEl.classList.add('conv-closed');
}

function currentConv() {
  return conversations.find((c) => c.id === activeConvId) || conversations[0];
}

function saveConvs() {
  localStorage.setItem(CONVS_KEY, JSON.stringify(conversations.slice(0, 30)));
}

function updateTopLabels() {
  const p = PROVIDERS[settings.provider] || PROVIDERS.devstart;
  const label = document.getElementById('active-provider-label');
  if (label) label.textContent = p.label;
  const memCount = getMemory().filter((m) => m.active).length;
  const skillCount = getActiveSkillIds().size;
  const sumEl = document.getElementById('knowledge-summary');
  if (sumEl) sumEl.textContent = `${memCount} mémoires · ${skillCount} skills`;
  optimizeBtn?.classList.toggle('is-on', Boolean(settings.optimizePrompts));
}

function autoResizeInput() {
  inputEl.style.height = 'auto';
  const next = Math.min(inputEl.scrollHeight, 140);
  inputEl.style.height = `${Math.max(36, next)}px`;
  inputEl.style.overflowY = inputEl.scrollHeight > 140 ? 'auto' : 'hidden';
}
inputEl.addEventListener('input', autoResizeInput);

async function refreshSiteContextOptions() {
  const ownerId = getCurrentAccountId();
  const sites = ownerId ? await listSitesByOwner(ownerId) : [];
  const prev = selectedSiteContext || siteContextSelect.value;
  siteContextSelect.innerHTML = `<option value="">Nouveau projet</option>${sites.map((s) => `<option value="${escapeHtml(s.slug)}">@${escapeHtml(s.slug)} (v${s.version})</option>`).join('')}`;
  if (prev && sites.some((s) => s.slug === prev)) siteContextSelect.value = prev;
}
siteContextSelect.addEventListener('change', async () => {
  selectedSiteContext = siteContextSelect.value;
  if (selectedSiteContext) {
    const files = await getSiteFiles(selectedSiteContext);
    if (Object.keys(files).length) {
      activeProject = { title: selectedSiteContext, slug: selectedSiteContext, files };
      activeCodeFile = files['index.html'] ? 'index.html' : Object.keys(files)[0];
      renderInspector();
    }
    notice(`Contexte : ${selectedSiteContext}.devstart0.netlify.app`);
  }
});

function renderConversations() {
  const q = (convSearchEl.value || '').trim().toLowerCase();
  const list = conversations.filter((c) => !q || c.title.toLowerCase().includes(q));
  convListEl.innerHTML = list.map((c) => `
    <div style="display:flex;align-items:center;gap:4px">
      <button type="button" class="conv-item ${c.id === activeConvId ? 'is-active' : ''}" data-conv-id="${escapeHtml(c.id)}">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.title)}</span>
      </button>
      ${conversations.length > 1 ? `<button type="button" class="icon-button" data-del-conv="${escapeHtml(c.id)}" title="Supprimer" style="width:26px;height:26px">${icon('trash')}</button>` : ''}
    </div>
  `).join('');

  convListEl.querySelectorAll('[data-conv-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeConvId = btn.dataset.convId;
      convPanelEl.classList.remove('is-open');
      renderConversations();
      renderMessages();
    });
  });
  convListEl.querySelectorAll('[data-del-conv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      conversations = conversations.filter((c) => c.id !== btn.dataset.delConv);
      if (!conversations.length) conversations = [createEmptyConv()];
      if (activeConvId === btn.dataset.delConv) activeConvId = conversations[0].id;
      saveConvs();
      renderConversations();
      renderMessages();
    });
  });
}
convSearchEl.addEventListener('input', renderConversations);

function buildInlinePreviewHtml(filesObj) {
  if (!filesObj) return '';
  const entry = filesObj['index.html'] || Object.values(filesObj).find((f) => /\.html?$/i.test(f.path || ''));
  if (!entry) return '';
  let html = typeof entry === 'string' ? entry : (entry.text || '');
  for (const [p, f] of Object.entries(filesObj)) {
    const text = typeof f === 'string' ? f : (f.text || '');
    if (/\.css$/i.test(p)) {
      const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`<link[^>]*href=["'](?:\\.\\/|\\/)?${esc}["'][^>]*>`, 'i');
      if (re.test(html)) html = html.replace(re, `<style>${text}</style>`);
      else if (!html.includes(text.slice(0, 32))) html = html.replace('</head>', `<style>${text}</style></head>`);
    }
    if (/\.m?js$/i.test(p)) {
      const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`<script[^>]*src=["'](?:\\.\\/|\\/)?${esc}["'][^>]*><\\/script>`, 'i');
      if (re.test(html)) html = html.replace(re, `<script>${text}<\/script>`);
    }
  }
  return html;
}

function normalizeProjectFiles(rawFiles) {
  const out = {};
  for (const [name, content] of Object.entries(rawFiles || {})) {
    let text = typeof content === 'string' ? content : (content?.text || '');
    if (name.endsWith('.html') || name.endsWith('.htm')) {
      text = text.replace(/<(span|i|div)\s+[^>]*data-ds-icon=["']([a-z0-9-]+)["'][^>]*>(?:<\/\1>)?/gi, (_, _tag, iconName) => {
        const found = SVG_ICONS_PACK.find((ic) => ic.name === iconName.toLowerCase());
        return found ? buildSvgIconMarkup(found, 'currentColor', 20) : '';
      });
    }
    out[name] = {
      path: name,
      text,
      mime: name.endsWith('.css') ? 'text/css; charset=utf-8' : name.endsWith('.js') ? 'application/javascript; charset=utf-8' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html; charset=utf-8',
      size: new TextEncoder().encode(text).length,
    };
  }
  return out;
}

function parseArtifactsFromText(rawText) {
  const artifacts = [];
  let cleanText = String(rawText || '');

  cleanText = cleanText.replace(/```devstart-memory\s*([\s\S]*?)```/gi, (_, jsonStr) => {
    try {
      const obj = JSON.parse(jsonStr.trim());
      if (obj?.text) {
        const mems = getMemory();
        if (!mems.some((m) => m.text.toLowerCase() === obj.text.toLowerCase())) {
          mems.push({ id: `mem_${Date.now()}`, label: obj.label || 'Préférence', text: obj.text, active: true });
          saveMemory(mems);
          updateTopLabels();
          notice(`Mémoire ajoutée : ${obj.label || 'Préférence'}`);
        }
      }
    } catch { /* ignore */ }
    return '';
  });

  cleanText = cleanText.replace(/```devstart-project\s*([\s\S]*?)```/gi, (_, jsonStr) => {
    try {
      const obj = JSON.parse(jsonStr.trim());
      if (obj?.files) artifacts.push({ type: 'project', data: obj });
    } catch { /* ignore */ }
    return '';
  });

  cleanText = cleanText.replace(/```devstart-visual\s*([\s\S]*?)```/gi, (_, body) => {
    const trimmed = body.trim();
    if (trimmed.startsWith('<svg')) artifacts.push({ type: 'visual', svg: trimmed, title: 'Visuel vectoriel SVG' });
    else {
      try {
        const obj = JSON.parse(trimmed);
        if (obj.svg) artifacts.push({ type: 'visual', svg: obj.svg, title: obj.title || 'Visuel vectoriel SVG' });
      } catch { /* ignore */ }
    }
    return '';
  });

  cleanText = cleanText.replace(/```devstart-url\s*([\s\S]*?)```/gi, (_, body) => {
    try {
      const obj = JSON.parse(body.trim());
      if (obj.url) artifacts.push({ type: 'url', url: obj.url, title: obj.title || obj.url });
    } catch {
      const m = body.match(/https?:\/\/\S+|\/s\/\S+/);
      if (m) artifacts.push({ type: 'url', url: m[0], title: m[0] });
    }
    return '';
  });

  if (!artifacts.some((a) => a.type === 'project')) {
    const htmlMatch = cleanText.match(/```html\s*([\s\S]*?)```/i);
    if (htmlMatch && /<!doctype|<html|<section|<main/i.test(htmlMatch[1])) {
      const cssMatch = cleanText.match(/```css\s*([\s\S]*?)```/i);
      const jsMatch = cleanText.match(/```(?:js|javascript)\s*([\s\S]*?)```/i);
      const files = { 'index.html': htmlMatch[1].trim() };
      if (cssMatch) files['styles.css'] = cssMatch[1].trim();
      if (jsMatch) files['app.js'] = jsMatch[1].trim();
      artifacts.push({ type: 'project', data: { title: 'Projet Web généré', slug: 'mon-site-ia', files } });
    }
  }
  if (!artifacts.some((a) => a.type === 'visual')) {
    const svgMatch = cleanText.match(/```svg\s*(<svg[\s\S]*?<\/svg>)\s*```/i);
    if (svgMatch) artifacts.push({ type: 'visual', svg: svgMatch[1], title: 'Visuel vectoriel SVG' });
  }

  return { text: cleanText.trim(), artifacts };
}

function formatMd(text) {
  let html = escapeHtml(text);
  html = html.replace(/```[\w-]*\n([\s\S]*?)```/g, (_, code) => `<pre class="chat-code-pre" style="border-radius:9px;margin:8px 0">${code}</pre>`);
  html = html.replace(/`([^`]+)`/g, '<code style="font-family:var(--mono);font-size:.9em;padding:1px 5px;border-radius:5px;background:rgba(127,160,137,.16)">$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/^### (.+)$/gm, '<strong style="display:block;font-size:14.5px;margin:10px 0 4px">$1</strong>');
  html = html.replace(/^- (.+)$/gm, '• $1');
  html = html.replace(/\n/g, '<br>');
  return html;
}

function renderArtifactCard(art) {
  const box = document.createElement('div');
  box.className = 'chat-artifact';

  if (art.type === 'visual') {
    box.innerHTML = `
      <div class="chat-artifact-head">
        <span>${icon('image')} ${escapeHtml(art.title || 'Visuel SVG')}</span>
        <div class="button-row">
          <button class="button button-small button-light" type="button" data-dl-svg style="min-height:28px;padding:0 8px">SVG</button>
          <button class="button button-small button-light" type="button" data-dl-png style="min-height:28px;padding:0 8px">PNG</button>
          <button class="button button-small button-acid" type="button" data-copy-svg style="min-height:28px;padding:0 8px">Copier</button>
        </div>
      </div>
      <div class="chat-visual-stage">${art.svg}</div>
    `;
    box.querySelector('[data-copy-svg]').addEventListener('click', async () => { await copyText(art.svg); notice('Code SVG copié.'); });
    box.querySelector('[data-dl-svg]').addEventListener('click', () => {
      downloadBlob('visuel-devstart.svg', new Blob([art.svg], { type: 'image/svg+xml;charset=utf-8' }));
    });
    box.querySelector('[data-dl-png]').addEventListener('click', () => exportSvgToPng(art.svg, 'visuel-devstart.png'));
    return box;
  }

  if (art.type === 'url') {
    const safeUrl = art.url.startsWith('/') || /^https?:\/\//i.test(art.url) ? art.url : `https://${art.url}`;
    box.innerHTML = `
      <div class="chat-artifact-head">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px">${icon('globe')} ${escapeHtml(safeUrl)}</span>
        <div class="button-row">
          <button class="button button-small button-light" type="button" data-mob style="min-height:28px;padding:0 8px">Mobile</button>
          <a class="button button-small button-dark" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener" style="min-height:28px;padding:0 8px">${icon('diagonal')} Ouvrir</a>
        </div>
      </div>
      <div class="chat-iframe-wrap"><iframe src="${escapeHtml(safeUrl)}" title="Cadre URL" sandbox="allow-scripts allow-forms allow-same-origin allow-popups"></iframe></div>
    `;
    box.querySelector('[data-mob]').addEventListener('click', () => box.querySelector('.chat-iframe-wrap').classList.toggle('is-mobile'));
    return box;
  }

  if (art.type === 'project') {
    const fileObjs = normalizeProjectFiles(art.data.files);
    const names = Object.keys(fileObjs);
    const suggestedSlug = slugify(selectedSiteContext || art.data.slug || art.data.title || 'mon-site-ia');

    box.innerHTML = `
      <div class="chat-artifact-head">
        <span>${icon('code')} ${escapeHtml(art.data.title || 'Projet Web')} (${names.length})</span>
        <div class="button-row">
          <button class="button button-small button-light" type="button" data-open-insp style="min-height:28px;padding:0 9px">${icon('panel-right')} Inspecter</button>
          <button class="button button-small button-light" type="button" data-dl-zip style="min-height:28px;padding:0 9px">ZIP</button>
          <button class="button button-small button-acid" type="button" data-pub style="min-height:28px;padding:0 9px">${icon('globe')} Publier</button>
        </div>
      </div>
      <div class="chat-iframe-wrap"><iframe title="Aperçu" sandbox="allow-scripts allow-forms"></iframe></div>
      <div style="padding:8px 10px;background:var(--white);border-top:1px solid var(--line);display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <span style="font:700 11px var(--mono);color:var(--green)">https://</span>
        <input data-slug value="${escapeHtml(suggestedSlug)}" style="min-height:28px;padding:2px 7px;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);font:700 11px var(--mono);width:130px">
        <span style="font:700 11px var(--mono);color:var(--body)">.devstart0.netlify.app</span>
        <span data-pub-out style="margin-left:auto"></span>
      </div>
    `;

    box.querySelector('iframe').srcdoc = buildInlinePreviewHtml(fileObjs);

    box.querySelector('[data-open-insp]').addEventListener('click', () => {
      activeProject = { title: art.data.title || suggestedSlug, slug: suggestedSlug, files: fileObjs };
      activeCodeFile = fileObjs['index.html'] ? 'index.html' : names[0];
      activeInspTab = 'preview';
      openInspector();
    });

    box.querySelector('[data-dl-zip]').addEventListener('click', async () => {
      const enc = new TextEncoder();
      const blob = await createZipBlob(Object.values(fileObjs).map((f) => ({ name: f.path, bytes: enc.encode(f.text) })));
      downloadBlob(`${slugify(art.data.title) || 'projet-devstart'}.zip`, blob);
      notice('Archive ZIP téléchargée.');
    });

    box.querySelector('[data-pub]').addEventListener('click', async () => {
      await handlePublishProject(box.querySelector('[data-slug]').value, art.data.title, fileObjs, box.querySelector('[data-pub-out]'));
    });
  }
  return box;
}

async function handlePublishProject(slugVal, titleVal, fileObjs, outputEl) {
  let ownerId = getCurrentAccountId();
  if (!ownerId) {
    const idPrompt = prompt('Entre ton ID utilisateur DevStart pour publier ce site (ex. alex-dev) :');
    if (!idPrompt) return;
    const res = await registerOrLoginAccount({ id: idPrompt });
    ownerId = res.account.id;
  }
  try {
    const site = await publishSite({
      slug: slugVal,
      ownerId,
      title: titleVal || slugVal,
      description: 'Créé et publié avec DevStart Agent',
      entryFile: fileObjs['index.html'] ? 'index.html' : Object.keys(fileObjs)[0],
      files: fileObjs,
      analysis: analyzeSiteFiles(fileObjs),
      note: 'Publication depuis DevStart Agent',
    });
    await refreshSiteContextOptions();
    if (outputEl) {
      outputEl.innerHTML = `<a class="button button-small button-dark" href="/s/${escapeHtml(site.slug)}/" target="_blank" rel="noopener" style="min-height:28px;padding:0 9px">Ouvrir v${site.version} ${icon('diagonal')}</a>`;
    }
    notice(`Publié sur ${site.domain} !`);
  } catch (err) {
    notice(err.message);
  }
}

function exportSvgToPng(svgStr, filename) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = (img.naturalWidth || 640) * 2;
    canvas.height = (img.naturalHeight || 360) * 2;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((b) => { if (b) downloadBlob(filename, b); }, 'image/png');
  };
  img.src = url;
}

function renderWelcomeScreen() {
  messagesEl.innerHTML = `
    <div class="agent-welcome">
      <span class="agent-welcome-badge"><span class="signal-dot"></span> DEVSTART STUDIO INTÉGRÉ</span>
      <h1>Que veux-tu construire aujourd’hui ?</h1>
      <p>Ta mémoire, tes compétences UI/UX expertes, tes snippets de code et tes packs SVG sont prêts à booster chaque création.</p>
      <div class="starter-grid">
        <button type="button" class="starter-card" data-start="Crée une landing page SaaS ultra moderne nommée PulseFlow avec navbar glassmorphism, hero Bento, tarifs mensuel/annuel interactif, FAQ accordéon et mode sombre">
          <strong>${icon('layers')} Landing SaaS Pro</strong>
          <small>Hero Bento, grille tarifs interactive, FAQ animée &amp; dark mode.</small>
        </button>
        <button type="button" class="starter-card" data-start="Crée une application Dashboard analytique moderne avec sidebar, 4 cartes KPI, graphique SVG dynamique et filtre de tableau">
          <strong>${icon('chart')} Dashboard &amp; Data Viz</strong>
          <small>Sidebar app, KPI cards, graphique vectoriel SVG &amp; filtres JS.</small>
        </button>
        <button type="button" class="starter-card" data-start="Dessine un visuel et logo SVG vectoriel premium pour une marque créative nommée KoraStudio avec palette vert forêt et citron acide">
          <strong>${icon('spark')} Identité &amp; Visuel SVG</strong>
          <small>Bannière et logo vectoriels téléchargeables en SVG / PNG.</small>
        </button>
        <button type="button" class="starter-card" data-start="Crée un portfolio créatif minimaliste pour un designer produit avec études de cas filtrables, animations au scroll et formulaire de contact validé">
          <strong>${icon('briefcase')} Portfolio Créatif</strong>
          <small>Galerie filtrable, micro-interactions et formulaire complet.</small>
        </button>
      </div>
    </div>
  `;
  messagesEl.querySelectorAll('[data-start]').forEach((card) => {
    card.addEventListener('click', () => sendMessage(card.dataset.start));
  });
}

function renderMessages() {
  const conv = currentConv();
  if (!conv.messages.length) {
    renderWelcomeScreen();
    return;
  }

  messagesEl.innerHTML = '';
  conv.messages.forEach((msg, idx) => {
    const row = document.createElement('div');
    row.className = `chat-msg-v3 ${msg.role === 'user' ? 'user' : 'assistant'}`;
    const parsed = msg.role === 'assistant' ? parseArtifactsFromText(msg.text || '') : { text: msg.text || '', artifacts: [] };
    const arts = msg.artifacts?.length ? msg.artifacts : parsed.artifacts;

    row.innerHTML = `
      <div class="chat-avatar-v3">${msg.role === 'user' ? 'MOI' : 'DS'}</div>
      <div class="chat-bubble-v3">
        <div>${msg.loading ? '<div class="chat-typing"><i></i><i></i><i></i></div>' : formatMd(parsed.text || (arts.length ? 'Voici ta création prête à prévisualiser et publier :' : ''))}</div>
        ${msg.attachments?.length ? `<div class="attachments-bar" style="margin-top:8px">${msg.attachments.map((a) => `<span class="attach-chip">${escapeHtml(a.name)}</span>`).join('')}</div>` : ''}
        ${!msg.loading ? `<div class="chat-actions-bar">
          <span>${escapeHtml(msg.provider || (msg.role === 'user' ? 'Vous' : 'DevStart Studio'))}</span>
          <button type="button" class="chat-mini-btn" data-copy-msg>${icon('copy')} Copier</button>
          ${msg.role === 'assistant' && idx === conv.messages.length - 1 ? `<button type="button" class="chat-mini-btn" data-regen>${icon('reset')} Régénérer</button>` : ''}
        </div>` : ''}
      </div>
    `;

    const bubble = row.querySelector('.chat-bubble-v3');
    const bar = bubble.querySelector('.chat-actions-bar');
    for (const art of arts) {
      bubble.insertBefore(renderArtifactCard(art), bar);
      if (art.type === 'project' && idx === conv.messages.length - 1) {
        activeProject = { title: art.data.title || 'Projet', slug: slugify(selectedSiteContext || art.data.slug || 'mon-site'), files: normalizeProjectFiles(art.data.files) };
        activeCodeFile = activeProject.files['index.html'] ? 'index.html' : Object.keys(activeProject.files)[0];
      }
    }

    row.querySelector('[data-copy-msg]')?.addEventListener('click', async () => {
      await copyText(msg.text || '');
      notice('Message copié.');
    });
    row.querySelector('[data-regen]')?.addEventListener('click', () => {
      const lastUser = [...conv.messages].reverse().find((m) => m.role === 'user');
      if (lastUser) {
        conv.messages.pop();
        sendMessage(lastUser.text, true);
      }
    });

    messagesEl.append(row);
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// === INSPECTOR PANEL ===
function openInspector(tab = activeInspTab) {
  activeInspTab = tab;
  workspaceEl.classList.remove('inspector-closed');
  inspectorEl.classList.add('is-open');
  document.querySelectorAll('[data-insp-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.inspTab === activeInspTab));
  renderInspector();
}

function renderInspector() {
  document.querySelectorAll('[data-insp-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.inspTab === activeInspTab));

  if (activeInspTab === 'preview') {
    if (!activeProject) {
      inspBodyEl.innerHTML = `<div class="empty-state" style="margin:auto"><strong>Aucun aperçu actif</strong><p>Demande à l’Agent de créer un site ou clique sur « Inspecter » sur une carte projet.</p></div>`;
      return;
    }
    inspBodyEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
        <strong style="font-size:12px">${escapeHtml(activeProject.title)}</strong>
        <div style="display:flex;gap:4px">
          <button type="button" class="button button-small button-light" id="insp-mob-btn" style="min-height:28px;padding:0 8px">${inspectorMobilePreview ? 'Desktop' : 'Mobile'}</button>
          <button type="button" class="button button-small button-acid" id="insp-pub-btn" style="min-height:28px;padding:0 8px">Publier</button>
        </div>
      </div>
      <iframe class="insp-preview-frame ${inspectorMobilePreview ? 'is-mobile' : ''}" id="insp-frame" sandbox="allow-scripts allow-forms" title="Aperçu live"></iframe>
    `;
    document.getElementById('insp-frame').srcdoc = buildInlinePreviewHtml(activeProject.files);
    document.getElementById('insp-mob-btn').addEventListener('click', () => {
      inspectorMobilePreview = !inspectorMobilePreview;
      renderInspector();
    });
    document.getElementById('insp-pub-btn').addEventListener('click', () => {
      handlePublishProject(activeProject.slug, activeProject.title, activeProject.files);
    });
    return;
  }

  if (activeInspTab === 'code') {
    if (!activeProject) {
      inspBodyEl.innerHTML = `<div class="empty-state" style="margin:auto"><strong>Aucun code actif</strong><p>Génère un site ou sélectionne un site publié dans le menu de gauche.</p></div>`;
      return;
    }
    const paths = Object.keys(activeProject.files);
    if (!activeProject.files[activeCodeFile]) activeCodeFile = paths[0];
    inspBodyEl.innerHTML = `
      <div style="display:flex;gap:4px;overflow:auto;flex:none">
        ${paths.map((p) => `<button type="button" class="quick-chip" data-cf="${escapeHtml(p)}" style="${p === activeCodeFile ? 'background:#15372e;color:#d1f580;border-color:#15372e' : ''}">${escapeHtml(p)}</button>`).join('')}
      </div>
      <textarea id="insp-code-edit" style="flex:1;min-height:280px;width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);background:#10241d;color:#e6f5eb;font:11.5px/1.55 var(--mono);resize:none" spellcheck="false"></textarea>
      <div class="button-row">
        <button type="button" class="button button-small button-dark" id="insp-apply-code">Appliquer l’aperçu</button>
        <button type="button" class="button button-small button-light" id="insp-dl-zip">ZIP</button>
      </div>
    `;
    const area = document.getElementById('insp-code-edit');
    area.value = activeProject.files[activeCodeFile]?.text || '';
    inspBodyEl.querySelectorAll('[data-cf]').forEach((b) => {
      b.addEventListener('click', () => {
        activeProject.files[activeCodeFile].text = area.value;
        activeCodeFile = b.dataset.cf;
        renderInspector();
      });
    });
    document.getElementById('insp-apply-code').addEventListener('click', () => {
      activeProject.files[activeCodeFile].text = area.value;
      activeInspTab = 'preview';
      renderInspector();
      notice('Code appliqué dans l’aperçu.');
    });
    document.getElementById('insp-dl-zip').addEventListener('click', async () => {
      activeProject.files[activeCodeFile].text = area.value;
      const enc = new TextEncoder();
      const blob = await createZipBlob(Object.values(activeProject.files).map((f) => ({ name: f.path, bytes: enc.encode(f.text) })));
      downloadBlob(`${slugify(activeProject.slug) || 'site'}.zip`, blob);
    });
    return;
  }

  if (activeInspTab === 'brain') {
    const memories = getMemory();
    const activeSkills = getActiveSkillIds();
    inspBodyEl.innerHTML = `
      <div>
        <strong style="font-size:12px;color:var(--forest)">MÉMOIRE PERSISTANTE IA (${memories.filter((m) => m.active).length}/${memories.length})</strong>
        <p style="font-size:11px;color:var(--body);margin:2px 0 8px">L’IA se souvient de ces règles à chaque création.</p>
        <div style="display:grid;gap:6px;margin-bottom:8px">
          ${memories.map((m) => `
            <div class="mem-row ${m.active ? '' : 'is-off'}">
              <label style="display:flex;gap:7px;cursor:pointer;flex:1">
                <input type="checkbox" data-mem-toggle="${escapeHtml(m.id)}" ${m.active ? 'checked' : ''} style="margin-top:2px;accent-color:#15372e">
                <span><strong style="display:block;font-size:11px">${escapeHtml(m.label)}</strong><span style="color:var(--body);font-size:11px">${escapeHtml(m.text)}</span></span>
              </label>
              <button type="button" class="icon-button" data-mem-del="${escapeHtml(m.id)}" style="width:24px;height:24px" aria-label="Supprimer">${icon('trash')}</button>
            </div>
          `).join('')}
        </div>
        <form id="add-mem-form" style="display:grid;gap:5px;padding-bottom:12px;border-bottom:1px solid var(--line)">
          <input name="label" placeholder="Catégorie (ex. Marque)" style="min-height:32px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);font-size:12px">
          <input name="text" required placeholder="Ex. Préfère les thèmes sombres minimalistes" style="min-height:32px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);font-size:12px">
          <button type="submit" class="button button-small button-dark" style="min-height:30px">Ajouter à la mémoire</button>
        </form>
      </div>

      <div>
        <strong style="font-size:12px;color:var(--forest)">SKILLS EXPERTS (${activeSkills.size}/${AI_SKILLS.length})</strong>
        <p style="font-size:11px;color:var(--body);margin:2px 0 8px">Active les compétences qui guident l’architecture et le design.</p>
        <div style="display:grid;gap:6px">
          ${AI_SKILLS.map((sk) => {
            const on = activeSkills.has(sk.id);
            return `<label class="skill-card ${on ? 'is-on' : ''}">
              <input type="checkbox" data-skill-toggle="${escapeHtml(sk.id)}" ${on ? 'checked' : ''}>
              <span><strong>${escapeHtml(sk.name)}</strong><small>${escapeHtml(sk.description)}</small></span>
            </label>`;
          }).join('')}
        </div>
      </div>
    `;

    inspBodyEl.querySelectorAll('[data-mem-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const list = getMemory();
        const found = list.find((m) => m.id === cb.dataset.memToggle);
        if (found) found.active = cb.checked;
        saveMemory(list);
        updateTopLabels();
        renderInspector();
      });
    });
    inspBodyEl.querySelectorAll('[data-mem-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveMemory(getMemory().filter((m) => m.id !== btn.dataset.memDel));
        updateTopLabels();
        renderInspector();
      });
    });
    document.getElementById('add-mem-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const list = getMemory();
      list.unshift({ id: `mem_${Date.now()}`, label: (fd.get('label') || 'Note').trim(), text: fd.get('text').trim(), active: true });
      saveMemory(list);
      updateTopLabels();
      renderInspector();
      notice('Règle ajoutée à la mémoire IA.');
    });
    inspBodyEl.querySelectorAll('[data-skill-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const set = getActiveSkillIds();
        if (cb.checked) set.add(cb.dataset.skillToggle);
        else set.delete(cb.dataset.skillToggle);
        saveActiveSkillIds(set);
        updateTopLabels();
        renderInspector();
      });
    });
    return;
  }

  if (activeInspTab === 'vault') {
    inspBodyEl.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:12px;color:var(--forest)">SNIPPETS DE CODE</strong>
          <a href="/vault/" style="font-size:11px;font-weight:800;color:var(--green)">Tout voir →</a>
        </div>
        <div style="display:grid;gap:6px">
          ${CODE_SNIPPETS.slice(0, 6).map((sn) => `
            <div class="mem-row" style="align-items:center">
              <div><strong style="display:block;font-size:11.5px">${escapeHtml(sn.title)}</strong><small style="color:var(--body);font-size:10.5px">${escapeHtml(sn.category)}</small></div>
              <button type="button" class="button button-small button-light" data-inject-snip="${sn.id}" style="min-height:26px;padding:0 8px;font-size:10.5px">Insérer</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div>
        <strong style="font-size:12px;color:var(--forest);display:block;margin-bottom:6px">PACK ICÔNES SVG (${SVG_ICONS_PACK.length})</strong>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
          ${SVG_ICONS_PACK.slice(0, 16).map((ic) => `<button type="button" class="icon-tile" data-copy-ic="${ic.name}" style="padding:10px 4px" title="Copier SVG ${ic.name}">${buildSvgIconMarkup(ic, 'currentColor', 20)}<span>${ic.name}</span></button>`).join('')}
        </div>
      </div>
      <div>
        <strong style="font-size:12px;color:var(--forest);display:block;margin-bottom:6px">LOGOS RAPIDES (${LOGO_TEMPLATES.length})</strong>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">
          ${LOGO_TEMPLATES.slice(0, 6).map((lg) => {
            const svg = lg.build('DevStart', '#15372e', '#d1f580');
            return `<button type="button" class="icon-tile" data-send-logo="${lg.id}" style="padding:8px">${svg}<span>${lg.name}</span></button>`;
          }).join('')}
        </div>
      </div>
    `;
    inspBodyEl.querySelectorAll('[data-inject-snip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sn = CODE_SNIPPETS.find((x) => x.id === btn.dataset.injectSnip);
        if (sn) {
          inputEl.value = `${inputEl.value ? inputEl.value + '\n\n' : ''}Intègre et adapte ce composant "${sn.title}" dans le site :\n\`\`\`\n${sn.code}\n\`\`\``;
          autoResizeInput();
          inspectorEl.classList.remove('is-open');
          inputEl.focus();
          notice('Snippet ajouté au prompt.');
        }
      });
    });
    inspBodyEl.querySelectorAll('[data-copy-ic]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ic = SVG_ICONS_PACK.find((x) => x.name === btn.dataset.copyIc);
        if (ic) { await copyText(buildSvgIconMarkup(ic, 'currentColor', 24)); notice(`SVG "${ic.name}" copié.`); }
      });
    });
    inspBodyEl.querySelectorAll('[data-send-logo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const lg = LOGO_TEMPLATES.find((x) => x.id === btn.dataset.sendLogo);
        if (lg) {
          const svg = lg.build('MaMarque', '#15372e', '#d1f580');
          await copyText(svg);
          notice(`Logo "${lg.name}" copié en SVG.`);
        }
      });
    });
  }
}

// === OFFLINE SMART FALLBACK ===
function runLocalFallback(promptText) {
  const lower = promptText.toLowerCase();
  if (lower.startsWith('/url ')) {
    const m = promptText.match(/(https?:\/\/\S+|\/s\/\S+)/i);
    const u = m ? m[1] : 'https://devstart0.netlify.app';
    return { text: `Cadre URL prêt pour **${u}**.`, artifacts: [{ type: 'url', url: u, title: u }] };
  }
  if (lower.startsWith('/theme')) {
    const prefs = JSON.parse(localStorage.getItem('devstart_ui_prefs') || '{}');
    prefs.theme = lower.includes('light') || lower.includes('clair') ? 'light' : 'dark';
    const hex = promptText.match(/#[0-9a-fA-F]{6}/);
    if (hex) prefs.accent = hex[0];
    localStorage.setItem('devstart_ui_prefs', JSON.stringify(prefs));
    applySavedTheme();
    return { text: `Thème mis à jour (**${prefs.theme}**${prefs.accent ? `, accent \`${prefs.accent}\`` : ''}).`, artifacts: [] };
  }
  if (lower.startsWith('/memory ')) {
    const txt = promptText.slice(8).trim();
    if (txt) {
      const list = getMemory();
      list.unshift({ id: `mem_${Date.now()}`, label: 'Ajout rapide', text: txt, active: true });
      saveMemory(list);
      updateTopLabels();
      return { text: `C’est mémorisé : **${txt}**`, artifacts: [] };
    }
  }
  if (lower.includes('logo') || lower.includes('svg') || lower.includes('bannière')) {
    const namedMatch = promptText.match(/nomm[ée]e?\s+([A-Za-zÀ-ÿ0-9_-]{2,24})/i)
      || promptText.match(/marque\s+(?:créative\s+)?(?:nomm[ée]e?\s+)?([A-Za-zÀ-ÿ0-9_-]{2,24})/i)
      || promptText.match(/pour\s+(?!une?\b|le\b|la\b|les\b|mon\b|ma\b|ton\b|ta\b)([A-Za-zÀ-ÿ0-9_-]{2,24})/i);
    const brand = namedMatch ? namedMatch[1] : 'AuraLab';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f281f"/><stop offset="100%" stop-color="#22523f"/></linearGradient></defs><rect width="640" height="360" rx="24" fill="url(#g)"/><circle cx="475" cy="180" r="110" fill="#d1f580" opacity=".92"/><circle cx="410" cy="235" r="64" fill="#fff" opacity=".16"/><rect x="48" y="48" width="160" height="30" rx="15" fill="rgba(209,245,128,.16)"/><text x="68" y="68" fill="#d1f580" font-family="system-ui,sans-serif" font-size="11" font-weight="800" letter-spacing="1.6">IDENTITÉ SVG</text><text x="48" y="205" fill="#fff" font-family="system-ui,sans-serif" font-size="48" font-weight="800" letter-spacing="-1">${escapeHtml(brand)}</text><text x="48" y="246" fill="#cae0d2" font-family="system-ui,sans-serif" font-size="16">Direction artistique · DevStart Studio</text></svg>`;
    return { text: `Visuel vectoriel **${brand}** prêt à télécharger.`, artifacts: [{ type: 'visual', svg, title: `Visuel ${brand}` }] };
  }
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PulseFlow — Plateforme Studio</title><link rel="stylesheet" href="styles.css"></head><body><header class="nav"><div class="brand"><span>P</span>PulseFlow</div><nav><a href="#bento">Fonctionnalités</a><a href="#pricing">Tarifs</a><button id="theme-btn" type="button">Thème</button></nav></header><main><section class="hero"><span class="badge">PLATEFORME WEB MODERNE</span><h1>Construis plus vite avec un design irréprochable.</h1><p>Architecture responsive, grille Bento, tarification dynamique et mode sombre intégré.</p><div class="row"><a class="btn primary" href="#pricing">Découvrir les offres</a><button class="btn ghost" id="toast-btn" type="button">Tester l’interface</button></div></section><section id="bento" class="bento"><article class="b-big"><h3>Architecture haute performance</h3><p>Variables CSS, contrastes vérifiés et micro-interactions natives incluses.</p></article><article><strong>99.9%</strong><span>Score responsive</span></article><article><h3>Prêt à publier</h3><p>Hébergement immédiat sur votre sous-domaine DevStart.</p></article></section><section id="pricing" class="pricing"><div class="p-card"><h3>Starter</h3><strong>0 €</strong><p>Pour lancer votre premier site.</p></div><div class="p-card hot"><h3>Pro</h3><strong>19 €</strong><p>Toutes les fonctionnalités avancées.</p></div></section></main><script src="app.js"></script></body></html>`;
  const css = `:root{--bg:#f6f9f5;--surf:#fff;--ink:#10231c;--mut:#556b61;--pri:#15372e;--acc:#d1f580;--bd:#dbe6da}[data-dark=true]{--bg:#0b1511;--surf:#12231d;--ink:#eef7f1;--mut:#9ab2a6;--bd:#233d32}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,sans-serif;line-height:1.55}.nav{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:14px 24px;background:var(--surf);border-bottom:1px solid var(--bd)}.brand{font-weight:900;display:flex;align-items:center;gap:8px}.brand span{width:28px;height:28px;border-radius:8px;background:var(--pri);color:var(--acc);display:grid;place-items:center}nav{display:flex;gap:12px;align-items:center}a{color:inherit;text-decoration:none;font-weight:700;font-size:13px}main{max-width:1040px;margin:auto;padding:24px}.hero{padding:52px 32px;border-radius:22px;background:linear-gradient(135deg,#133429,#21523f);color:#fff}.badge{display:inline-block;padding:4px 10px;border-radius:99px;background:var(--acc);color:#10261e;font-size:11px;font-weight:800}h1{font-size:clamp(28px,5vw,48px);letter-spacing:-.04em;line-height:1.08;margin:14px 0}.hero p{color:#cce2d5;max-width:520px}.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.btn{padding:11px 18px;border-radius:10px;border:0;font-weight:800;cursor:pointer}.primary{background:var(--acc);color:#10261e}.ghost{background:rgba(255,255,255,.14);color:#fff}.bento{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:24px 0}.bento article{background:var(--surf);border:1px solid var(--bd);border-radius:16px;padding:22px}.b-big{grid-column:span 2;background:var(--surf)}.pricing{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.p-card{background:var(--surf);border:1px solid var(--bd);border-radius:16px;padding:24px}.p-card.hot{background:var(--pri);color:#fff}.p-card strong{font-size:32px}@media(max-width:720px){.bento{grid-template-columns:1fr}.b-big{grid-column:span 1}}`;
  const js = `document.getElementById('theme-btn').onclick=()=>{const d=document.documentElement;d.dataset.dark=d.dataset.dark==='true'?'false':'true';};document.getElementById('toast-btn').onclick=()=>alert('Interface interactive prête !');`;
  return {
    text: 'Voici la réalisation complète générée pour votre demande :',
    artifacts: [{ type: 'project', data: { title: 'PulseFlow Studio', slug: 'pulseflow-site', files: { 'index.html': html, 'styles.css': css, 'app.js': js } } }],
  };
}

// === AI DISPATCHER ===
async function callAI(historyMsgs) {
  const pKey = settings.provider || 'devstart';
  const prov = PROVIDERS[pKey];
  const apiKey = (settings.apiKeys?.[pKey] || '').trim();
  if (pKey !== 'devstart' && pKey !== 'custom' && !apiKey) {
    throw new Error(`Clé API requise pour ${prov.label}.`);
  }

  let siteContext = '';
  if (selectedSiteContext) {
    const files = await getSiteFiles(selectedSiteContext);
    const snippet = Object.values(files)
      .filter((f) => f.text != null)
      .slice(0, 5)
      .map((f) => `--- ${f.path} ---\n${f.text.slice(0, 4000)}`)
      .join('\n\n');
    if (snippet) siteContext = `\n\n### SITE PUBLIÉ ACTUEL (${selectedSiteContext}.devstart0.netlify.app)\n${snippet}`;
  }

  const systemPrompt = buildSystemPromptWithKnowledge(
    PERSONAS[settings.persona] || PERSONAS.autonomous,
    settings.systemPrompt,
    siteContext
  );

  const payload = {
    provider: pKey,
    model: settings.model,
    apiKey,
    endpoint: (settings.customEndpoints?.[pKey] || prov.endpoint || '').trim(),
    temperature: Number(settings.temperature ?? 0.55),
    maxTokens: Number(settings.maxTokens ?? 6000),
    systemPrompt,
    messages: historyMsgs.map((m) => ({ role: m.role, content: m.text })),
  };

  if (pKey === 'devstart' || settings.useServerProxy) {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (data.fallback) {
      const err = new Error('upstream_fallback');
      err.fallback = true;
      throw err;
    }
    if (!res.ok) {
      const err = new Error(data.error || 'Service IA indisponible.');
      err.fallback = Boolean(data.fallback);
      throw err;
    }
    return data.text || '';
  }

  // Optional direct BYOK fallback when user disables proxy
  if (pKey === 'anthropic') {
    const r = await fetch(payload.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: settings.model, max_tokens: payload.maxTokens, temperature: payload.temperature, system: systemPrompt, messages: payload.messages }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || 'Erreur Anthropic');
    return data.content?.map((c) => c.text).join('\n') || '';
  }
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const r = await fetch(payload.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model: settings.model, temperature: payload.temperature, max_tokens: payload.maxTokens, messages: [{ role: 'system', content: systemPrompt }, ...payload.messages] }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || `Erreur ${prov.label}`);
  return data.choices?.[0]?.message?.content || '';
}

async function sendMessage(textOverride, skipUserPush = false) {
  if (isGenerating) return;
  const rawText = (textOverride ?? inputEl.value).trim();
  if (!rawText && !pendingAttachments.length) return;
  const conv = currentConv();

  if (!skipUserPush) {
    conv.messages.push({ role: 'user', ts: Date.now(), text: rawText, attachments: [...pendingAttachments] });
    if (conv.title === 'Nouvelle session' && rawText) conv.title = rawText.slice(0, 34);
  }

  const attachSummary = pendingAttachments.map((a) => a.summary).join('\n');
  inputEl.value = '';
  autoResizeInput();
  pendingAttachments = [];
  renderAttachments();
  renderConversations();

  // Local slash commands execute instantly
  if (rawText.startsWith('/url ') || rawText.startsWith('/theme') || rawText.startsWith('/memory ')) {
    const res = runLocalFallback(rawText);
    conv.messages.push({ role: 'assistant', ts: Date.now(), provider: 'Commande Studio', text: res.text, artifacts: res.artifacts });
    saveConvs();
    renderMessages();
    return;
  }

  if (rawText === '/clear') {
    conv.messages = [];
    saveConvs();
    renderMessages();
    return;
  }

  isGenerating = true;
  sendBtn.disabled = true;
  conv.messages.push({ role: 'assistant', loading: true, text: '' });
  renderMessages();

  try {
    const isSiteIntent = /\b(cr[ée]+|fais|construis|g[ée]n[èe]re|site|landing|dashboard|app|portfolio|boutique|page)\b/i.test(rawText);
    const enrichedUser = settings.optimizePrompts && isSiteIntent && rawText.length < 280
      ? optimizePromptForSite(rawText)
      : rawText;
    const finalPrompt = attachSummary ? `${enrichedUser}\n\n[Fichiers joints]\n${attachSummary}` : enrichedUser;

    const history = conv.messages.filter((m) => !m.loading).slice(-10).map((m, i, arr) =>
      i === arr.length - 1 ? { ...m, text: finalPrompt } : m
    );

    const reply = await callAI(history);
    conv.messages.pop();
    conv.messages.push({
      role: 'assistant',
      ts: Date.now(),
      provider: PROVIDERS[settings.provider]?.label || 'DevStart Studio Intégré',
      text: reply,
    });
  } catch (err) {
    conv.messages.pop();
    if (settings.provider === 'devstart' && (err.fallback || /Failed to fetch|NetworkError|upstream/i.test(err.message))) {
      const fb = runLocalFallback(rawText);
      conv.messages.push({ role: 'assistant', ts: Date.now(), provider: 'DevStart Studio (Autonome)', text: fb.text, artifacts: fb.artifacts });
    } else {
      conv.messages.push({
        role: 'assistant',
        ts: Date.now(),
        provider: 'DevStart Studio',
        text: `Impossible d’obtenir une réponse (${err.message}). Réessaie ou vérifie la configuration dans **API**.`,
      });
    }
  } finally {
    isGenerating = false;
    sendBtn.disabled = false;
    saveConvs();
    renderMessages();
    if (activeProject && window.innerWidth > 1180) {
      renderInspector();
    }
  }
}

function renderAttachments() {
  if (!pendingAttachments.length) {
    attachBarEl.hidden = true;
    attachBarEl.innerHTML = '';
    return;
  }
  attachBarEl.hidden = false;
  attachBarEl.innerHTML = pendingAttachments.map((a, idx) => `<span class="attach-chip">${escapeHtml(a.name)} <button type="button" data-rm="${idx}" style="border:0;background:none;color:inherit;font-weight:800">×</button></span>`).join('');
  attachBarEl.querySelectorAll('[data-rm]').forEach((b) => {
    b.addEventListener('click', () => { pendingAttachments.splice(Number(b.dataset.rm), 1); renderAttachments(); });
  });
}

function openSettingsModal() {
  if (!settingsDialog) {
    settingsDialog = makeDialog('agent-settings-v3', `
      <form data-sform>
        <div class="fields">
          <label>Moteur IA
            <select name="provider" data-psel>
              ${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}">${escapeHtml(v.label)} (${v.badge})</option>`).join('')}
            </select>
          </label>
          <label>Modèle
            <select name="modelSelect" data-msel></select>
          </label>
          <label class="field-wide">Clé API externe (non requise pour DevStart Studio Intégré)
            <input name="apiKey" type="password" autocomplete="off" placeholder="sk-... / nvapi-... / sk-or-...">
          </label>
          <label class="field-wide">Endpoint personnalisé (optionnel)
            <input name="endpoint" placeholder="URL compatible OpenAI">
          </label>
          <label>Persona IA
            <select name="persona">
              <option value="autonomous">Architecte Autonome</option>
              <option value="designer">Directeur Artistique UI/SVG</option>
              <option value="mentor">Mentor Pédagogique</option>
            </select>
          </label>
          <label>Créativité (<span data-tv>0.55</span>)
            <input name="temperature" type="range" min="0" max="1.1" step="0.05">
          </label>
          <label class="field-wide">Instructions supplémentaires
            <textarea name="systemPrompt" rows="2" placeholder="Ex. Privilégie les palettes sombres minimalistes…"></textarea>
          </label>
        </div>
        <p data-hint style="margin:10px 0;font-size:12px;color:var(--body)"></p>
        <div class="button-row">
          <button type="submit" class="button button-dark">${icon('check')} Enregistrer</button>
          <button type="button" class="button button-light" data-close-s>Fermer</button>
        </div>
      </form>
    `);
    settingsDialog.kicker.textContent = 'CONFIGURATION IA';
    settingsDialog.title.textContent = 'Moteurs & Paramètres Studio';

    const form = settingsDialog.dialog.querySelector('[data-sform]');
    const pSel = form.querySelector('[data-psel]');
    const mSel = form.querySelector('[data-msel]');
    const hint = form.querySelector('[data-hint]');
    const tv = form.querySelector('[data-tv]');

    const syncProv = (pk) => {
      const p = PROVIDERS[pk] || PROVIDERS.devstart;
      mSel.innerHTML = p.models.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
      form.elements.apiKey.disabled = pk === 'devstart';
      form.elements.endpoint.disabled = pk === 'devstart';
      form.elements.apiKey.value = pk === 'devstart' ? '' : (settings.apiKeys?.[pk] || '');
      form.elements.endpoint.value = pk === 'devstart' ? 'Inclus & sécurisé côté serveur' : (settings.customEndpoints?.[pk] || p.endpoint);
      hint.textContent = p.hint;
    };
    pSel.addEventListener('change', () => syncProv(pSel.value));
    form.elements.temperature.addEventListener('input', () => { tv.textContent = form.elements.temperature.value; });
    form.querySelector('[data-close-s]').addEventListener('click', () => settingsDialog.dialog.close());

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const pk = fd.get('provider');
      settings.provider = pk;
      settings.model = fd.get('modelSelect');
      if (pk !== 'devstart') {
        settings.apiKeys = { ...settings.apiKeys, [pk]: fd.get('apiKey').trim() };
        settings.customEndpoints = { ...settings.customEndpoints, [pk]: fd.get('endpoint').trim() };
      }
      settings.persona = fd.get('persona');
      settings.temperature = Number(fd.get('temperature'));
      settings.systemPrompt = fd.get('systemPrompt').trim();
      saveSettings(settings);
      notice(`Moteur actif : ${PROVIDERS[pk].label}`);
      settingsDialog.dialog.close();
    });
  }

  const form = settingsDialog.dialog.querySelector('[data-sform]');
  form.elements.provider.value = settings.provider;
  const p = PROVIDERS[settings.provider] || PROVIDERS.devstart;
  form.querySelector('[data-msel]').innerHTML = p.models.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
  form.querySelector('[data-msel]').value = settings.model;
  form.elements.apiKey.disabled = settings.provider === 'devstart';
  form.elements.endpoint.disabled = settings.provider === 'devstart';
  form.elements.apiKey.value = settings.provider === 'devstart' ? '' : (settings.apiKeys?.[settings.provider] || '');
  form.elements.endpoint.value = settings.provider === 'devstart' ? 'Inclus & sécurisé côté serveur' : (settings.customEndpoints?.[settings.provider] || p.endpoint);
  form.elements.persona.value = settings.persona;
  form.elements.temperature.value = String(settings.temperature);
  form.querySelector('[data-tv]').textContent = String(settings.temperature);
  form.elements.systemPrompt.value = settings.systemPrompt || '';
  form.querySelector('[data-hint]').textContent = p.hint;
  settingsDialog.dialog.showModal();
}

// === UI WIRING ===
document.getElementById('open-settings-top').addEventListener('click', openSettingsModal);
document.getElementById('open-settings-side').addEventListener('click', openSettingsModal);
document.getElementById('model-pill-btn').addEventListener('click', openSettingsModal);
document.getElementById('open-skills-chip').addEventListener('click', () => openInspector('brain'));

optimizeBtn.addEventListener('click', () => {
  settings.optimizePrompts = !settings.optimizePrompts;
  saveSettings(settings);
  notice(settings.optimizePrompts ? 'Optimiseur de prompts activé.' : 'Optimiseur désactivé.');
});

document.getElementById('toggle-conv-btn').addEventListener('click', () => {
  if (window.innerWidth <= 1180) {
    convPanelEl.classList.toggle('is-open');
    document.getElementById('close-conv-btn').style.display = convPanelEl.classList.contains('is-open') ? 'grid' : 'none';
  } else {
    workspaceEl.classList.toggle('conv-closed');
  }
});
document.getElementById('close-conv-btn').addEventListener('click', () => convPanelEl.classList.remove('is-open'));

document.getElementById('toggle-inspector-btn').addEventListener('click', () => {
  if (window.innerWidth <= 960) {
    inspectorEl.classList.toggle('is-open');
    if (inspectorEl.classList.contains('is-open')) renderInspector();
  } else {
    workspaceEl.classList.toggle('inspector-closed');
    if (!workspaceEl.classList.contains('inspector-closed')) renderInspector();
  }
});
document.getElementById('close-inspector-btn').addEventListener('click', () => {
  inspectorEl.classList.remove('is-open');
  workspaceEl.classList.add('inspector-closed');
});

document.querySelectorAll('[data-insp-tab]').forEach((t) => {
  t.addEventListener('click', () => { activeInspTab = t.dataset.inspTab; renderInspector(); });
});

document.getElementById('new-chat-btn').addEventListener('click', () => {
  const c = createEmptyConv();
  conversations.unshift(c);
  activeConvId = c.id;
  saveConvs();
  renderConversations();
  renderMessages();
  convPanelEl.classList.remove('is-open');
});

document.getElementById('export-chat-md').addEventListener('click', () => {
  const c = currentConv();
  const md = c.messages.map((m) => `### ${m.role === 'user' ? 'Moi' : m.provider || 'DevStart'}\n\n${m.text}`).join('\n\n---\n\n');
  downloadText(c.title || 'session-devstart', md, 'md');
});

document.getElementById('insert-url-btn').addEventListener('click', () => {
  const url = prompt('URL à ouvrir dans un cadre du chat :', 'https://devstart0.netlify.app');
  if (url) sendMessage(`/url ${url.trim()}`);
});

document.querySelectorAll('[data-chip]').forEach((chip) => {
  chip.addEventListener('click', () => {
    inputEl.value = chip.dataset.chip;
    autoResizeInput();
    inputEl.focus();
  });
});

const fileInput = document.getElementById('agent-file-input');
document.getElementById('attach-file-btn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  if (!fileInput.files?.length) return;
  try {
    const parsed = await parseImportedFileList(fileInput.files);
    const names = Object.keys(parsed);
    const snippet = names.slice(0, 3).map((n) => `${n}: ${(parsed[n].text || '[binaire]').slice(0, 1400)}`).join('\n');
    pendingAttachments.push({
      name: fileInput.files.length === 1 ? fileInput.files[0].name : `${names.length} fichiers`,
      summary: `${names.join(', ')}\n${snippet}`,
    });
    renderAttachments();
  } catch (err) {
    notice(err.message);
  }
  fileInput.value = '';
});

const voiceBtn = document.getElementById('voice-btn');
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SpeechRec) voiceBtn.hidden = true;
else {
  voiceBtn.addEventListener('click', () => {
    const rec = new SpeechRec();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    voiceBtn.classList.add('is-active');
    rec.onresult = (ev) => {
      inputEl.value = `${inputEl.value} ${ev.results?.[0]?.[0]?.transcript || ''}`.trim();
      autoResizeInput();
    };
    rec.onend = () => voiceBtn.classList.remove('is-active');
    rec.start();
  });
}

formEl.addEventListener('submit', (e) => { e.preventDefault(); sendMessage(); });
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

// Handle URL query params (?site=, ?panel=skills, ?prompt=)
const params = new URLSearchParams(location.search);
if (params.get('site')) selectedSiteContext = params.get('site');
if (params.get('panel') === 'skills' || params.get('panel') === 'brain') {
  openInspector('brain');
}
const seed = sessionStorage.getItem('devstart_agent_seed') || params.get('prompt');
if (seed) {
  sessionStorage.removeItem('devstart_agent_seed');
  inputEl.value = seed;
  autoResizeInput();
}

updateTopLabels();
refreshSiteContextOptions();
renderConversations();
renderMessages();
renderInspector();
