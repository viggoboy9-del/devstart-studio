import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import { AI_SKILLS, CODE_SNIPPETS, LOGO_TEMPLATES, SVG_ICONS_PACK, buildSvgIconMarkup, getActiveSkillIds, getMemory } from './ai-knowledge.js';
import originals from './prompts-web.js';
import { escapeHtml, formatBytes, icon, notice } from './shared.js';
import { getAccount, getCurrentAccountId, listSitesByOwner } from './storage.js';

document.getElementById('app-sidebar-slot').innerHTML = renderSidebarMarkup('home');
initAppShell();

const COURSE_KEY = 'devstart_course_progress';
const COURSE_STEPS = [
  'Comprendre le Web & HTTP',
  'Structurer avec HTML5',
  'Mettre en forme avec CSS Grid',
  'Interactivité JavaScript',
  'Éditeur, Git & Débogage',
  'Composants & UI moderne',
  'API & Données backend',
  'Publier sur DevStart',
];

async function hydrateDashboard() {
  const id = getCurrentAccountId();
  const acc = id ? await getAccount(id) : null;
  const greetEl = document.getElementById('dash-greeting');
  if (greetEl && acc) {
    greetEl.innerHTML = `Bonjour <span>@${escapeHtml(acc.id)}</span>, prêt à créer ?`;
  }

  // KPI: Sites
  const sites = acc ? await listSitesByOwner(acc.id) : [];
  document.getElementById('kpi-sites').textContent = String(sites.length);
  document.getElementById('kpi-sites-foot').textContent = sites.length
    ? `${sites.filter((s) => s.status !== 'paused').length} en ligne · ${sites.reduce((sum, s) => sum + (s.filesCount || 0), 0)} fichiers`
    : 'Crée ton premier site gratuit';

  // KPI: Memory & Skills
  const memCount = getMemory().filter((m) => m.active).length;
  const activeSkills = getActiveSkillIds();
  document.getElementById('kpi-skills').textContent = `${activeSkills.size}/${AI_SKILLS.length}`;
  document.getElementById('kpi-mem-foot').textContent = `${memCount} règles en mémoire IA`;

  // KPI: Assets
  document.getElementById('kpi-assets').textContent = String(CODE_SNIPPETS.length + SVG_ICONS_PACK.length + LOGO_TEMPLATES.length);

  // Skill pills on Engine card
  const pillsEl = document.getElementById('dash-skill-pills');
  pillsEl.innerHTML = AI_SKILLS.filter((s) => activeSkills.has(s.id)).slice(0, 5)
    .map((s) => `<span class="skill-mini-pill">${escapeHtml(s.name.split('&')[0].trim())}</span>`).join('');

  // Recent Sites Widget
  const sitesBox = document.getElementById('dash-recent-sites');
  if (!sites.length) {
    sitesBox.innerHTML = `
      <div class="empty-state" style="padding:18px">
        <strong>Aucun site publié pour l’instant</strong>
        <p style="font-size:12px;margin:4px 0 12px">Importe un fichier ZIP/HTML ou demande à l’Agent IA de générer ton premier site.</p>
        <div class="button-row" style="justify-content:center">
          <a class="button button-small button-dark" href="/publish/">${icon('plus')} Publier ZIP / HTML</a>
          <a class="button button-small button-acid" href="/agent/">${icon('bot')} Générer via IA</a>
        </div>
      </div>`;
  } else {
    sitesBox.innerHTML = sites.slice(0, 4).map((s) => `
      <div class="dash-site-row">
        <div>
          <strong>${escapeHtml(s.title)}</strong>
          <small>${escapeHtml(s.domain)} · v${s.version} · ${formatBytes(s.totalBytes)}</small>
        </div>
        <div class="button-row">
          <a class="button button-small button-light" href="/s/${escapeHtml(s.slug)}/" target="_blank" rel="noopener" style="min-height:30px;padding:0 9px">${icon('eye')} Voir</a>
          <a class="button button-small button-light" href="/publish/?edit=${encodeURIComponent(s.slug)}" style="min-height:30px;padding:0 9px">${icon('edit')} Éditer</a>
          <a class="button button-small button-acid" href="/agent/?site=${encodeURIComponent(s.slug)}" style="min-height:30px;padding:0 9px">${icon('bot')} IA</a>
        </div>
      </div>
    `).join('');
  }
}

// Featured Prompts
const featBox = document.getElementById('dash-featured-prompts');
featBox.innerHTML = originals.slice(0, 4).map((p) => `
  <button type="button" class="qa-tile" data-seed-idx="${escapeHtml(p.title)}" style="text-align:left;cursor:pointer">
    <strong style="display:flex;align-items:center;justify-content:space-between;width:100%">
      <span>${escapeHtml(p.title)}</span>
      <span style="font-size:10px;color:var(--green)">${escapeHtml(p.category)}</span>
    </strong>
    <small>${escapeHtml(p.description)}</small>
  </button>
`).join('');
featBox.querySelectorAll('[data-seed-idx]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const found = originals.find((p) => p.title === btn.dataset.seedIdx);
    if (found) {
      sessionStorage.setItem('devstart_agent_seed', found.content);
      window.location.href = '/agent/';
    }
  });
});

// Course Progress Widget
function renderCourseWidget() {
  let done = [];
  try { done = JSON.parse(localStorage.getItem(COURSE_KEY) || '[]'); } catch { done = []; }
  const set = new Set(done);
  const pct = Math.round((set.size / COURSE_STEPS.length) * 100);
  document.getElementById('kpi-course').textContent = `${set.size}/${COURSE_STEPS.length}`;
  document.getElementById('dash-course-pct').textContent = `${pct}%`;
  document.getElementById('dash-course-fill').style.width = `${pct}%`;

  const listEl = document.getElementById('dash-course-list');
  listEl.innerHTML = COURSE_STEPS.map((label, i) => {
    const id = `step-${i + 1}`;
    const checked = set.has(id);
    return `<label class="mem-row" style="align-items:center;cursor:pointer;padding:7px 10px">
      <span style="display:flex;align-items:center;gap:8px">
        <input type="checkbox" data-cstep="${id}" ${checked ? 'checked' : ''} style="accent-color:#15372e;width:15px;height:15px">
        <span style="font-size:12px;font-weight:700;${checked ? 'text-decoration:line-through;opacity:.6' : ''}">${String(i + 1).padStart(2, '0')}. ${escapeHtml(label)}</span>
      </span>
    </label>`;
  }).join('');

  listEl.querySelectorAll('[data-cstep]').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) set.add(cb.dataset.cstep);
      else set.delete(cb.dataset.cstep);
      localStorage.setItem(COURSE_KEY, JSON.stringify([...set]));
      renderCourseWidget();
    });
  });
}

// Vault Logos Mini Preview (strictly bounded inside dash-vault-grid)
const vaultPrev = document.getElementById('dash-vault-preview');
vaultPrev.innerHTML = LOGO_TEMPLATES.slice(0, 4).map((lg) => `
  <a href="/vault/#logos" class="dash-vault-tile" title="${escapeHtml(lg.name)}">
    ${lg.build('D', '#15372e', '#d1f580')}
  </a>
`).join('');

const vaultIcons = document.getElementById('dash-vault-icons');
if (vaultIcons) {
  vaultIcons.innerHTML = SVG_ICONS_PACK.slice(0, 6).map((ic) => `
    <a href="/vault/#icons" class="dash-vault-mini-ic" title="Icône ${escapeHtml(ic.name)}">${buildSvgIconMarkup(ic, 'currentColor', 16)}</a>
  `).join('') + `<a href="/vault/" style="font-size:11px;font-weight:800;color:var(--green);margin-left:auto">${SVG_ICONS_PACK.length} SVG · ${CODE_SNIPPETS.length} snippets →</a>`;
}

window.addEventListener('devstart:account-changed', hydrateDashboard);
renderCourseWidget();
hydrateDashboard();
