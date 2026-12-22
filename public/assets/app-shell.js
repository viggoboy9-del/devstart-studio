import { icon, makeDialog, escapeHtml, notice } from './shared.js';
import { initPwaControls } from './pwa.js';
import { getCurrentAccountId, listSitesByOwner } from './storage.js';
import { CODE_SNIPPETS, AI_SKILLS } from './ai-knowledge.js';

const SIDEBAR_COLLAPSED_KEY = 'devstart_sidebar_collapsed';

export function initAppShell() {
  initPwaControls();
  const sidebar = document.querySelector('.app-sidebar');
  const toggleBtn = document.querySelector('[data-sidebar-toggle]');
  const mobileMenuBtn = document.querySelector('[data-mobile-drawer-open]');
  const backdrop = document.querySelector('.app-drawer-backdrop');

  if (sidebar) {
    if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1' && window.innerWidth > 960) {
      sidebar.classList.add('is-collapsed');
      document.body.classList.add('sidebar-collapsed');
    }
    toggleBtn?.addEventListener('click', () => {
      const next = !sidebar.classList.contains('is-collapsed');
      sidebar.classList.toggle('is-collapsed', next);
      document.body.classList.toggle('sidebar-collapsed', next);
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
    });

    mobileMenuBtn?.addEventListener('click', () => {
      sidebar.classList.add('is-mobile-open');
      if (backdrop) backdrop.hidden = false;
    });
    backdrop?.addEventListener('click', () => {
      sidebar.classList.remove('is-mobile-open');
      backdrop.hidden = true;
    });
  }

  // Update sidebar published site badge count
  const refreshCounts = async () => {
    const id = getCurrentAccountId();
    const sites = id ? await listSitesByOwner(id) : [];
    document.querySelectorAll('[data-nav-sites-count]').forEach((el) => {
      el.textContent = String(sites.length);
      el.hidden = sites.length === 0;
    });
  };
  window.addEventListener('devstart:account-changed', refreshCounts);
  refreshCounts();

  // Global Ctrl+K Command Palette
  let paletteDlg;
  const openPalette = async () => {
    if (!paletteDlg) {
      paletteDlg = makeDialog('cmd-palette', `
        <div class="cmd-search-wrap">
          ${icon('search')}
          <input id="cmd-input" type="search" placeholder="Chercher une page, un site, un snippet ou une action… (Échap pour fermer)" autocomplete="off">
        </div>
        <div id="cmd-results" class="cmd-results"></div>
      `);
      paletteDlg.kicker.textContent = 'PALETTE DE COMMANDES · CTRL+K';
      paletteDlg.title.textContent = 'Navigation rapide';
    }

    const id = getCurrentAccountId();
    const sites = id ? await listSitesByOwner(id) : [];
    const actions = [
      { group: 'Navigation', label: 'Tableau de bord (Accueil)', sub: 'Vue d’ensemble & activité', href: '/', ic: 'home' },
      { group: 'Navigation', label: 'DevStart Agent IA', sub: 'Chat autonome, visuels SVG & aperçu live', href: '/agent/', ic: 'bot' },
      { group: 'Navigation', label: 'Publier un site (+)', sub: 'Importer ZIP/HTML & domaine gratuit', href: '/publish/', ic: 'upload' },
      { group: 'Navigation', label: 'Mes Sites publiés', sub: 'Éditeur live, versions & ZIP', href: '/publish/?tab=sites', ic: 'globe' },
      { group: 'Navigation', label: 'La Bibliothèque Web', sub: 'Prompts, favoris & variables', href: '/library/', ic: 'layers' },
      { group: 'Navigation', label: 'DevStart Creator', sub: 'Brief visuel & maquettes SVG', href: '/creator/', ic: 'spark' },
      { group: 'Navigation', label: 'Coffre Code, Icônes & Logos', sub: 'Snippets modernes, pack SVG & logos', href: '/vault/', ic: 'code' },
      ...sites.map((s) => ({
        group: 'Mes Sites',
        label: s.title,
        sub: `${s.domain} · v${s.version}`,
        href: `/s/${s.slug}/`,
        ic: 'diagonal',
      })),
      ...CODE_SNIPPETS.slice(0, 4).map((sn) => ({
        group: 'Code Vault',
        label: sn.title,
        sub: sn.category,
        href: `/vault/#${sn.id}`,
        ic: 'code',
      })),
      ...AI_SKILLS.slice(0, 3).map((sk) => ({
        group: 'Skills IA',
        label: sk.name,
        sub: sk.description,
        href: '/agent/?panel=skills',
        ic: 'spark',
      })),
    ];

    const inp = paletteDlg.dialog.querySelector('#cmd-input');
    const resEl = paletteDlg.dialog.querySelector('#cmd-results');

    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const filtered = actions.filter((a) => !q || `${a.label} ${a.sub} ${a.group}`.toLowerCase().includes(q));
      if (!filtered.length) {
        resEl.innerHTML = '<div class="empty-state" style="padding:18px">Aucun résultat.</div>';
        return;
      }
      resEl.innerHTML = filtered.slice(0, 14).map((a) => `
        <a href="${escapeHtml(a.href)}" class="cmd-item">
          <span class="cmd-item-icon">${icon(a.ic)}</span>
          <span class="cmd-item-copy"><strong>${escapeHtml(a.label)}</strong><small>${escapeHtml(a.sub)}</small></span>
          <span class="cmd-group-tag">${escapeHtml(a.group)}</span>
        </a>
      `).join('');
    };

    inp.value = '';
    inp.oninput = draw;
    draw();
    paletteDlg.dialog.showModal();
    setTimeout(() => inp.focus(), 40);
  };

  document.querySelectorAll('[data-open-palette]').forEach((btn) => {
    btn.addEventListener('click', openPalette);
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openPalette();
    }
  });
}

export function renderSidebarMarkup(activeRoute = 'home') {
  const navItem = (id, href, ic, label, badgeHtml = '') => `
    <a class="side-link ${activeRoute === id ? 'is-active' : ''}" href="${href}" ${activeRoute === id ? 'aria-current="page"' : ''} title="${label}">
      <span class="side-ic">${icon(ic)}</span>
      <span class="side-label">${label}</span>
      ${badgeHtml}
    </a>`;

  return `
  <aside class="app-sidebar" aria-label="Navigation latérale de l’application">
    <div class="side-head">
      <a class="brand side-brand" href="/" aria-label="DevStart">
        <img width="32" height="32" src="/assets/mark.svg" alt="">
        <span class="side-label">Dev<span>Start</span></span>
      </a>
      <button type="button" class="icon-button side-collapse-btn" data-sidebar-toggle title="Réduire le menu" aria-label="Réduire ou agrandir le menu">
        ${icon('layout')}
      </button>
    </div>

    <button type="button" class="side-search-btn" data-open-palette>
      ${icon('search')}
      <span class="side-label">Rechercher…</span>
      <kbd class="side-label">Ctrl K</kbd>
    </button>

    <div class="side-group">
      <p class="side-group-title side-label">APPLICATION</p>
      ${navItem('home', '/', 'home', 'Tableau de bord')}
      ${navItem('agent', '/agent/', 'bot', 'DevStart Agent', '<span class="side-badge accent side-label">IA</span>')}
      ${navItem('publish', '/publish/', 'plus', 'Publier un site')}
      ${navItem('sites', '/publish/?tab=sites', 'globe', 'Mes Sites', '<span class="side-badge side-label" data-nav-sites-count hidden>0</span>')}
    </div>

    <div class="side-group">
      <p class="side-group-title side-label">RESSOURCES &amp; STUDIO</p>
      ${navItem('library', '/library/', 'layers', 'Bibliothèque Web')}
      ${navItem('creator', '/creator/', 'spark', 'DevStart Creator')}
      ${navItem('vault', '/vault/', 'code', 'Code, SVG &amp; Logos', '<span class="side-badge side-label">Pro</span>')}
    </div>

    <div class="side-footer">
      <button type="button" class="side-account-btn" data-account-pill>
        ${icon('user')}
        <span class="side-label">Compte ID</span>
      </button>
      <div class="side-footer-row side-label">
        <span class="connection" data-connection aria-live="polite"><span class="signal-dot"></span><span>En ligne</span></span>
        <button class="icon-button" type="button" data-theme-toggle aria-label="Changer de thème">${icon('moon')}</button>
      </div>
      <button class="button button-small button-light side-install-btn side-label" type="button" data-install style="width:100%">${icon('download')} Installer la PWA</button>
    </div>
  </aside>
  <div class="app-drawer-backdrop" hidden></div>`;
}
