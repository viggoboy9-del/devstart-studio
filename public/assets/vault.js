import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import {
  AI_SKILLS,
  CODE_SNIPPETS,
  LOGO_TEMPLATES,
  SVG_ICONS_PACK,
  buildSvgIconMarkup,
  getActiveSkillIds,
  saveActiveSkillIds,
} from './ai-knowledge.js';
import { copyText, downloadBlob, escapeHtml, icon, notice } from './shared.js';

document.getElementById('app-sidebar-slot').innerHTML = renderSidebarMarkup('vault');
initAppShell();

document.getElementById('count-code').textContent = String(CODE_SNIPPETS.length);
document.getElementById('count-icons').textContent = String(SVG_ICONS_PACK.length);
document.getElementById('count-logos').textContent = String(LOGO_TEMPLATES.length);
document.getElementById('count-skills').textContent = String(AI_SKILLS.length);

const tabs = document.querySelectorAll('[data-vtab]');
const panels = document.querySelectorAll('[data-vpanel]');
const switchTab = (name) => {
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.vtab === name)));
  panels.forEach((p) => { p.hidden = p.dataset.vpanel !== name; });
};
tabs.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.vtab)));

// === 1. CODE VAULT ===
const codeSearch = document.getElementById('code-search');
const codeFilters = document.getElementById('code-filters');
const codeGrid = document.getElementById('vault-code-grid');
const codeCats = ['Tous', ...new Set(CODE_SNIPPETS.map((s) => s.category))];
let activeCodeCat = 'Tous';

codeFilters.innerHTML = codeCats.map((c) => `<button type="button" class="filter-button" data-ccat="${escapeHtml(c)}" aria-pressed="${c === activeCodeCat}">${escapeHtml(c)}</button>`).join('');
codeFilters.querySelectorAll('[data-ccat]').forEach((b) => {
  b.addEventListener('click', () => {
    activeCodeCat = b.dataset.ccat;
    codeFilters.querySelectorAll('[data-ccat]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ccat === activeCodeCat)));
    renderCodeSnippets();
  });
});

function renderCodeSnippets() {
  const q = codeSearch.value.trim().toLowerCase();
  const list = CODE_SNIPPETS.filter((sn) =>
    (activeCodeCat === 'Tous' || sn.category === activeCodeCat) &&
    (!q || `${sn.title} ${sn.description} ${sn.category}`.toLowerCase().includes(q))
  );
  codeGrid.innerHTML = list.map((sn) => `
    <article class="vault-card" id="${sn.id}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div>
          <strong style="font-size:15px">${escapeHtml(sn.title)}</strong>
          <p style="font-size:12px;color:var(--body);margin-top:2px">${escapeHtml(sn.description)}</p>
        </div>
        <span class="card-tag">${escapeHtml(sn.category)}</span>
      </div>
      <pre class="vault-code-box">${escapeHtml(sn.code)}</pre>
      <div class="button-row">
        <button type="button" class="button button-small button-dark" data-copy-sn="${sn.id}">${icon('copy')} Copier</button>
        <button type="button" class="button button-small button-acid" data-send-sn="${sn.id}">${icon('bot')} Utiliser dans Agent IA</button>
      </div>
    </article>
  `).join('') || '<div class="empty-state" style="grid-column:1/-1">Aucun snippet trouvé.</div>';

  codeGrid.querySelectorAll('[data-copy-sn]').forEach((b) => {
    b.addEventListener('click', async () => {
      const sn = CODE_SNIPPETS.find((x) => x.id === b.dataset.copySn);
      if (sn) { await copyText(sn.code); notice(`Snippet "${sn.title}" copié !`); }
    });
  });
  codeGrid.querySelectorAll('[data-send-sn]').forEach((b) => {
    b.addEventListener('click', () => {
      const sn = CODE_SNIPPETS.find((x) => x.id === b.dataset.sendSn);
      if (sn) {
        sessionStorage.setItem('devstart_agent_seed', `Crée une interface moderne en utilisant et améliorant ce composant "${sn.title}" :\n\n\`\`\`\n${sn.code}\n\`\`\``);
        window.location.href = '/agent/';
      }
    });
  });
}
codeSearch.addEventListener('input', renderCodeSnippets);
renderCodeSnippets();

// === 2. SVG ICONS PACK ===
const iconSearch = document.getElementById('icon-search');
const iconFilters = document.getElementById('icon-filters');
const iconColor = document.getElementById('icon-color');
const iconSize = document.getElementById('icon-size');
const iconFormat = document.getElementById('icon-format');
const iconsGrid = document.getElementById('vault-icons-grid');
const iconCats = ['Toutes', ...new Set(SVG_ICONS_PACK.map((i) => i.cat))];
let activeIconCat = 'Toutes';

iconFilters.innerHTML = iconCats.map((c) => `<button type="button" class="filter-button" data-icat="${escapeHtml(c)}" aria-pressed="${c === activeIconCat}">${escapeHtml(c)}</button>`).join('');
iconFilters.querySelectorAll('[data-icat]').forEach((b) => {
  b.addEventListener('click', () => {
    activeIconCat = b.dataset.icat;
    iconFilters.querySelectorAll('[data-icat]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.icat === activeIconCat)));
    renderIcons();
  });
});

function toJsx(svgStr) {
  return svgStr
    .replace(/stroke-width=/g, 'strokeWidth=')
    .replace(/stroke-linecap=/g, 'strokeLinecap=')
    .replace(/stroke-linejoin=/g, 'strokeLinejoin=');
}

function renderIcons() {
  const q = iconSearch.value.trim().toLowerCase();
  const color = iconColor.value;
  const size = Number(iconSize.value || 24);
  const list = SVG_ICONS_PACK.filter((ic) =>
    (activeIconCat === 'Toutes' || ic.cat === activeIconCat) &&
    (!q || `${ic.name} ${ic.cat}`.toLowerCase().includes(q))
  );
  iconsGrid.innerHTML = list.map((ic) => `
    <button type="button" class="icon-tile" data-ic="${ic.name}" title="Cliquer pour copier">
      ${buildSvgIconMarkup(ic, color, size)}
      <span>${escapeHtml(ic.name)}</span>
    </button>
  `).join('');
  iconsGrid.querySelectorAll('[data-ic]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ic = SVG_ICONS_PACK.find((x) => x.name === btn.dataset.ic);
      if (ic) {
        const raw = buildSvgIconMarkup(ic, color, size);
        await copyText(iconFormat.value === 'jsx' ? toJsx(raw) : raw);
        notice(`Icône "${ic.name}" copiée (${iconFormat.value.toUpperCase()}, ${size}px).`);
      }
    });
  });
}
[iconSearch, iconColor, iconSize].forEach((el) => el.addEventListener('input', renderIcons));
renderIcons();

// === 3. LOGO TEMPLATES ===
const logoBrand = document.getElementById('logo-brand');
const logoPrimary = document.getElementById('logo-primary');
const logoAccent = document.getElementById('logo-accent');
const logosGrid = document.getElementById('vault-logos-grid');

function exportLogoPng(svgStr, name) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = (img.naturalWidth || 240) * 3;
    canvas.height = (img.naturalHeight || 240) * 3;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => { if (blob) downloadBlob(name, blob); }, 'image/png');
  };
  img.src = url;
}

function renderLogos() {
  const b = logoBrand.value.trim() || 'DevStart';
  const p = logoPrimary.value;
  const a = logoAccent.value;
  logosGrid.innerHTML = LOGO_TEMPLATES.map((lg) => `
    <div class="logo-tile">
      <div class="logo-stage">${lg.build(b, p, a)}</div>
      <strong style="font-size:13px">${escapeHtml(lg.name)}</strong>
      <div class="button-row" style="justify-content:center">
        <button type="button" class="button button-small button-dark" data-dl-lg="${lg.id}">SVG</button>
        <button type="button" class="button button-small button-light" data-png-lg="${lg.id}">PNG</button>
        <button type="button" class="button button-small button-light" data-cp-lg="${lg.id}">Copier</button>
        <button type="button" class="button button-small button-acid" data-ai-lg="${lg.id}" title="Créer un site avec ce logo">${icon('bot')}</button>
      </div>
    </div>
  `).join('');

  logosGrid.querySelectorAll('[data-dl-lg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lg = LOGO_TEMPLATES.find((x) => x.id === btn.dataset.dlLg);
      if (lg) downloadBlob(`${lg.id}-${b.toLowerCase()}.svg`, new Blob([lg.build(b, p, a)], { type: 'image/svg+xml;charset=utf-8' }));
    });
  });
  logosGrid.querySelectorAll('[data-png-lg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lg = LOGO_TEMPLATES.find((x) => x.id === btn.dataset.pngLg);
      if (lg) exportLogoPng(lg.build(b, p, a), `${lg.id}-${b.toLowerCase()}.png`);
    });
  });
  logosGrid.querySelectorAll('[data-cp-lg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const lg = LOGO_TEMPLATES.find((x) => x.id === btn.dataset.cpLg);
      if (lg) { await copyText(lg.build(b, p, a)); notice(`Logo "${lg.name}" copié.`); }
    });
  });
  logosGrid.querySelectorAll('[data-ai-lg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lg = LOGO_TEMPLATES.find((x) => x.id === btn.dataset.aiLg);
      if (lg) {
        sessionStorage.setItem('devstart_agent_seed', `Utilise ce logo SVG pour "${b}" (palette ${p} / ${a}) et crée un site moderne complet autour de cette identité :\n\`\`\`svg\n${lg.build(b, p, a)}\n\`\`\``);
        window.location.href = '/agent/';
      }
    });
  });
}
[logoBrand, logoPrimary, logoAccent].forEach((el) => el.addEventListener('input', renderLogos));
renderLogos();

// === 4. SKILLS IA ===
const skillsGrid = document.getElementById('vault-skills-grid');
function renderSkillsTab() {
  const active = getActiveSkillIds();
  skillsGrid.innerHTML = AI_SKILLS.map((sk) => {
    const on = active.has(sk.id);
    return `<label class="vault-card skill-card ${on ? 'is-on' : ''}" style="flex-direction:row;align-items:flex-start;gap:12px">
      <input type="checkbox" data-vskill="${escapeHtml(sk.id)}" ${on ? 'checked' : ''} style="margin-top:4px">
      <div style="flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <strong style="font-size:14px">${escapeHtml(sk.name)}</strong>
          <span class="card-tag">${escapeHtml(sk.category)}</span>
        </div>
        <p style="font-size:12px;color:var(--body);margin:4px 0 8px">${escapeHtml(sk.description)}</p>
        <small style="display:block;font-size:11px;color:var(--green);background:var(--wash);padding:7px 9px;border-radius:8px;border:1px solid var(--line)">${escapeHtml(sk.prompt)}</small>
      </div>
    </label>`;
  }).join('');
  skillsGrid.querySelectorAll('[data-vskill]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const set = getActiveSkillIds();
      if (cb.checked) set.add(cb.dataset.vskill);
      else set.delete(cb.dataset.vskill);
      saveActiveSkillIds(set);
      renderSkillsTab();
      notice('Compétences IA mises à jour !');
    });
  });
}
renderSkillsTab();

if (location.hash === '#logos') switchTab('logos');
if (location.hash === '#icons') switchTab('icons');
if (location.hash === '#skills') switchTab('skills');
