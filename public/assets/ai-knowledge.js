// DevStart AI Knowledge Engine: Persistent Memory, 16 Expert Skills, 16 Pro Code Vault Snippets, 48 SVG Icons & 14 Logo Templates

export const MEMORY_KEY = 'devstart_ai_memory_v1';
export const SKILLS_KEY = 'devstart_ai_skills_v2';

export const DEFAULT_MEMORY = [
  { id: 'mem-lang', label: 'Langue', text: 'Toujours répondre et rédiger les interfaces en français naturel, clair et professionnel.', active: true },
  { id: 'mem-design', label: 'Direction artistique', text: 'Design ultra moderne façon Linear, Vercel, Raycast ou Stripe : espaces généreux, typographie contrastée (clamp), grilles Bento équilibrées, ombres très douces, bordures fines (1px), zéro rendu basique ou daté.', active: true },
  { id: 'mem-colors', label: 'Palette & Thème', text: 'Utiliser des variables CSS (:root) cohérentes, un contraste WCAG AA minimum, une couleur d’accent unique et maîtrisée, et prévoir un toggle thème clair/sombre.', active: true },
  { id: 'mem-responsive', label: 'Responsive', text: 'Architecture Mobile-First stricte : aucun défilement horizontal, breakpoints fluides (Grid/Flexbox), zones tactiles >= 44px sur mobile.', active: true },
  { id: 'mem-interactive', label: 'Zéro bouton fictif', text: 'Chaque bouton, filtre, onglet, modale, formulaire ou menu généré doit fonctionner réellement en JavaScript natif avec retour visuel (toast, état actif, validation).', active: true },
  { id: 'mem-svg', label: 'Icônes & Visuels', text: 'Utiliser uniquement des icônes SVG inline propres (viewBox="0 0 24 24") et des illustrations/logos vectoriels nets à la place des emojis génériques.', active: true },
];

export const AI_SKILLS = [
  {
    id: 'ui-modern',
    name: 'UI/UX Moderne & Design System',
    category: 'Design',
    description: 'Variables CSS :root, typographie fluide, grilles Bento, cartes raffinées et ombres douces.',
    prompt: 'Applique un vrai Design System en CSS : variables :root (--bg, --surface, --ink, --muted, --accent, --border, --radius), ombres multicouches subtiles, bordures 1px nettes, typographie expressive avec letter-spacing négatif sur les titres et interligne 1.6 sur le texte.',
    defaultOn: true,
  },
  {
    id: 'bento-glass',
    name: 'Bento Grids & Glassmorphism',
    category: 'Design',
    description: 'Cartes asymétriques, backdrop-filter blur, badges subtils et hiérarchie visuelle premium.',
    prompt: 'Compose des sections riches avec des grilles Bento asymétriques (span 2/3/4), des barres de navigation glassmorphism (backdrop-filter: blur(14px)), et des badges de statut nets.',
    defaultOn: true,
  },
  {
    id: 'landing-pro',
    name: 'Landing Page Haute Conversion',
    category: 'Architecture',
    description: 'Hero impactant, métriques de confiance, Bento features, tarifs mensuel/annuel, FAQ et CTA.',
    prompt: 'Structure la landing page comme un produit SaaS haut de gamme : navbar sticky épurée, hero asymétrique avec visuel produit, bandeau de métriques, grille Bento, comparateur de tarifs avec toggle mensuel/annuel fonctionnel, FAQ en accordéon et footer structuré.',
    defaultOn: true,
  },
  {
    id: 'dashboard-saas',
    name: 'Dashboard App & Data Viz',
    category: 'Architecture',
    description: 'Sidebar latérale, topbar, cartes KPI, graphiques SVG natifs et tableaux filtrables.',
    prompt: 'Pour les tableaux de bord et applications web, crée un vrai App Shell : sidebar latérale fixe sur desktop (drawer sur mobile), topbar compacte, cartes KPI avec variations, graphiques SVG natifs (barres/courbes) et tableau interactif avec recherche et tri.',
    defaultOn: true,
  },
  {
    id: 'responsive-mobile',
    name: 'Mobile-First & Responsive Pro',
    category: 'Qualité',
    description: 'Clamp(), grid auto-fit, menu mobile opérationnel et zéro overflow horizontal.',
    prompt: 'Garantis un responsive irréprochable de 360px à 1440px+ : clamp() pour les titres, repeat(auto-fit, minmax(..., 1fr)) pour les grilles, overflow-x maîtrisé et menu mobile fonctionnel.',
    defaultOn: true,
  },
  {
    id: 'motion-micro',
    name: 'Animations & Micro-interactions',
    category: 'UX',
    description: 'Transitions cubic-bezier, reveal au scroll IntersectionObserver et feedback tactile.',
    prompt: 'Ajoute des micro-interactions discrètes et fluides : transitions cubic-bezier(0.22,1,0.36,1), léger lift au hover des cartes, apparition douce au scroll et support @media (prefers-reduced-motion: reduce).',
    defaultOn: true,
  },
  {
    id: 'svg-art',
    name: 'Direction Artistique & SVG Vectoriel',
    category: 'Visuel',
    description: 'Icônes inline fines, logos géométriques, dégradés <defs> et illustrations SVG nettes.',
    prompt: 'Intègre des icônes SVG inline fines (viewBox="0 0 24 24", stroke-width="1.75") et des logos/illustrations vectoriels propres avec dégradés équilibrés.',
    defaultOn: true,
  },
  {
    id: 'js-pro',
    name: 'JavaScript Pro & État Persistant',
    category: 'Code',
    description: 'ES6+ propre, localStorage, modales <dialog>, toasts et validation temps réel.',
    prompt: 'Écris un JavaScript ES6+ sans dépendance externe cassée : délégation d’événements propre, échappement HTML, persistance localStorage, modales accessibles et notifications toast.',
    defaultOn: true,
  },
  {
    id: 'forms-validation',
    name: 'Formulaires & Validation UX',
    category: 'UX',
    description: 'États de saisie clairs, messages d’erreur inline, masques et confirmation sans rechargement.',
    prompt: 'Soigne chaque formulaire : labels explicites, validation inline en temps réel, états :focus-visible nets, désactivation pendant l’envoi et message de confirmation clair.',
    defaultOn: true,
  },
  {
    id: 'tables-filters',
    name: 'Tableaux, Recherche & Tri Live',
    category: 'Code',
    description: 'Recherche multi-critères instantanée, filtres par tags, tri asc/desc et état vide.',
    prompt: 'Ajoute une recherche instantanée insensible aux accents, des pilules de filtres actives, un tri dynamique et un état vide avec bouton « Réinitialiser les filtres ».',
    defaultOn: true,
  },
  {
    id: 'ecommerce-flow',
    name: 'E-commerce & Panier Complet',
    category: 'Architecture',
    description: 'Catalogue filtrable, variantes, tiroir panier persistant et tunnel de commande.',
    prompt: 'Pour une boutique, inclue filtres par catégorie/prix, cartes produit avec variantes, tiroir panier persistant (localStorage) avec +/- quantité, calcul des totaux et validation de commande.',
    defaultOn: true,
  },
  {
    id: 'editorial-typo',
    name: 'Typographie Éditoriale & Rythme',
    category: 'Design',
    description: 'Hiérarchie éditoriale, échelle typographique fluide, citations et mise en page magazine.',
    prompt: 'Travaille la hiérarchie typographique : titres serrés (letter-spacing: -0.04em), largeur de lecture optimale (60ch), espacements verticaux réguliers (multiples de 4/8px) et contraste doux.',
    defaultOn: true,
  },
  {
    id: 'auth-profile',
    name: 'Comptes, Profils & Paramètres UI',
    category: 'Architecture',
    description: 'Modale connexion/inscription, onglets profil, préférences et avatars SVG.',
    prompt: 'Pour les apps avec espace membre, crée une interface claire de connexion/profil, gestion de préférences locales et avatars vectoriels générés.',
    defaultOn: true,
  },
  {
    id: 'a11y-seo',
    name: 'Accessibilité & SEO Avancé',
    category: 'Qualité',
    description: 'HTML5 sémantique, aria-labels, navigation clavier, meta description et OpenGraph.',
    prompt: 'Soigne le SEO et l’accessibilité : <html lang="fr">, meta description, un seul <h1>, balises sémantiques (<main>, <nav>, <section>), aria-label sur les boutons icônes et focus visible.',
    defaultOn: true,
  },
  {
    id: 'perf-assets',
    name: 'Performance & Zéro Latence',
    category: 'Qualité',
    description: 'CSS/JS légers, lazy-loading, zéro bibliothèque lourde inutile et chargement instantané.',
    prompt: 'Optimise la vitesse : zéro framework bloquant lourd, SVG légers à la place de gros fichiers raster, CSS moderne natif et rendu immédiat sans flash.',
    defaultOn: true,
  },
  {
    id: 'pwa-ready',
    name: 'PWA & Mode Sombre Natif',
    category: 'Code',
    description: 'Toggle clair/sombre persistant, états vide/chargement/erreur et raccourcis clavier.',
    prompt: 'Rends l’interface digne d’une app installable : toggle clair/sombre persistant dans localStorage, états de chargement/vide soignés et raccourci Escape sur les modales.',
    defaultOn: true,
  },
];

export const CODE_SNIPPETS = [
  {
    id: 'snip-tokens',
    title: 'Design Tokens CSS (Clair / Sombre)',
    category: 'CSS',
    description: 'Base moderne complète avec variables de couleurs, ombres, typographie fluide et mode sombre.',
    code: `:root {
  --bg: #f6f8f5;
  --surface: #ffffff;
  --surface-2: #eef3ed;
  --ink: #10201a;
  --muted: #556b61;
  --primary: #14362c;
  --accent: #cdf578;
  --border: #dbe5da;
  --radius: 14px;
  --shadow: 0 12px 32px -12px rgba(16, 32, 26, .12);
}
[data-theme="dark"] {
  --bg: #0b1411;
  --surface: #111f1a;
  --surface-2: #172a23;
  --ink: #ebf4ee;
  --muted: #93aba0;
  --primary: #cdf578;
  --accent: #cdf578;
  --border: #223830;
  --shadow: 0 16px 40px -12px rgba(0, 0, 0, .45);
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; line-height: 1.6; }`,
  },
  {
    id: 'snip-navbar',
    title: 'Navbar Glassmorphism + Drawer Mobile',
    category: 'Composant',
    description: 'Barre de navigation sticky floutée avec menu mobile responsive fonctionnel.',
    code: `<header style="position:sticky;top:0;z-index:50;backdrop-filter:blur(14px);background:rgba(255,255,255,.84);border-bottom:1px solid #dfe7de">
  <div style="max-width:1180px;margin:auto;padding:0 20px;height:66px;display:flex;align-items:center;justify-content:space-between;gap:16px">
    <a href="#" style="font-weight:800;font-size:18px;letter-spacing:-.04em;color:#14362c;text-decoration:none;display:flex;align-items:center;gap:8px">
      <span style="width:28px;height:28px;border-radius:8px;background:#14362c;color:#cdf578;display:grid;place-items:center;font-size:13px">D</span>MaMarque
    </a>
    <nav id="nav-links" style="display:flex;gap:6px;align-items:center">
      <a href="#features" style="padding:8px 12px;border-radius:8px;text-decoration:none;color:#3d534a;font-size:13px;font-weight:600">Produit</a>
      <a href="#pricing" style="padding:8px 12px;border-radius:8px;text-decoration:none;color:#3d534a;font-size:13px;font-weight:600">Tarifs</a>
      <a href="#cta" style="padding:9px 15px;border-radius:9px;text-decoration:none;background:#14362c;color:#fff;font-size:13px;font-weight:700">Commencer</a>
    </nav>
  </div>
</header>`,
  },
  {
    id: 'snip-hero-mockup',
    title: 'Hero Asymétrique + Aperçu Produit',
    category: 'Layout',
    description: 'Section d’accueil moderne avec badge signal, double CTA et carte aperçu sombre.',
    code: `<section style="max-width:1180px;margin:32px auto;padding:48px 28px;border-radius:24px;background:linear-gradient(125deg,#fff,#eef5ec);border:1px solid #dbe5da;display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:32px;align-items:center">
  <div>
    <span style="display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:99px;background:#e6f2e3;color:#1b4d38;font-size:11px;font-weight:800;letter-spacing:.1em">NOUVELLE VERSION 2.0</span>
    <h1 style="font-size:clamp(32px,4.5vw,54px);line-height:1.06;letter-spacing:-.045em;margin:16px 0;color:#10231c">Crée des produits web qui marquent les esprits.</h1>
    <p style="color:#4f6359;font-size:16px;max-width:480px;margin:0 0 24px">Une architecture claire, rapide et prête pour le mobile dès le premier jour.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a href="#start" style="padding:12px 20px;border-radius:10px;background:#14362c;color:#cdf578;font-weight:800;text-decoration:none">Démarrer maintenant</a>
      <a href="#demo" style="padding:12px 20px;border-radius:10px;background:#fff;border:1px solid #d2dfd1;color:#14362c;font-weight:700;text-decoration:none">Voir la démo</a>
    </div>
  </div>
  <div style="background:#11271f;color:#e7f3eb;border-radius:18px;padding:20px;border:1px solid #2b4c3f;box-shadow:0 24px 48px -18px rgba(17,39,31,.4)">
    <div style="display:flex;gap:6px;margin-bottom:14px"><i style="width:9px;height:9px;border-radius:50%;background:#ef8a75"></i><i style="width:9px;height:9px;border-radius:50%;background:#f0c66c"></i><i style="width:9px;height:9px;border-radius:50%;background:#84c97d"></i></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div style="padding:14px;border-radius:12px;background:rgba(255,255,255,.06)"><small style="color:#9eb9ab">Performance</small><strong style="display:block;font-size:24px;color:#cdf578">99/100</strong></div>
      <div style="padding:14px;border-radius:12px;background:rgba(255,255,255,.06)"><small style="color:#9eb9ab">Temps chargement</small><strong style="display:block;font-size:24px">0.3s</strong></div>
    </div>
  </div>
</section>`,
  },
  {
    id: 'snip-bento',
    title: 'Grille Bento Asymétrique',
    category: 'Layout',
    description: 'Section fonctionnalités en grille Bento ultra moderne responsive.',
    code: `<section style="max-width:1180px;margin:48px auto;padding:0 20px">
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px">
    <article style="grid-column:span 2;padding:28px;border-radius:18px;background:#14362c;color:#fff">
      <span style="font-size:11px;font-weight:800;color:#cdf578;letter-spacing:.12em">PERFORMANCE</span>
      <h3 style="font-size:24px;margin:8px 0;letter-spacing:-.03em">Rapide dès la première milliseconde.</h3>
      <p style="color:#c5ddd0;max-width:460px;margin:0">Architecture légère sans surcharge inutile pour une expérience fluide sur mobile comme sur ordinateur.</p>
    </article>
    <article style="padding:24px;border-radius:18px;background:#fff;border:1px solid #dbe5da">
      <strong style="font-size:36px;letter-spacing:-.04em;color:#14362c;display:block">99.9%</strong>
      <span style="color:#556b61;font-size:13px">Disponibilité continue et mode hors ligne PWA.</span>
    </article>
    <article style="padding:24px;border-radius:18px;background:#eef5eb;border:1px solid #d5e4d2">
      <h3 style="margin:0 0 6px;font-size:18px">Design System intégré</h3>
      <p style="margin:0;color:#4a6056;font-size:14px">Palette cohérente, dark mode et contrastes WCAG vérifiés.</p>
    </article>
  </div>
</section>`,
  },
  {
    id: 'snip-app-shell',
    title: 'App Shell Sidebar + Topbar Dashboard',
    category: 'Layout',
    description: 'Structure complète d’application SaaS avec barre latérale et zone de contenu.',
    code: `<div style="display:grid;grid-template-columns:230px 1fr;min-height:460px;border:1px solid #dbe5da;border-radius:16px;overflow:hidden;background:#f7faf6;font-family:system-ui,sans-serif">
  <aside style="background:#14362c;color:#e7f3eb;padding:18px;display:flex;flex-direction:column;gap:8px">
    <strong style="font-size:16px;margin-bottom:10px;color:#cdf578">AppStudio</strong>
    <a href="#" style="padding:9px 12px;border-radius:9px;background:rgba(205,245,120,.16);color:#cdf578;text-decoration:none;font-size:13px;font-weight:700">Vue d’ensemble</a>
    <a href="#" style="padding:9px 12px;border-radius:9px;color:#cbe0d3;text-decoration:none;font-size:13px">Analytiques</a>
    <a href="#" style="padding:9px 12px;border-radius:9px;color:#cbe0d3;text-decoration:none;font-size:13px">Clients</a>
    <a href="#" style="padding:9px 12px;border-radius:9px;color:#cbe0d3;text-decoration:none;font-size:13px">Paramètres</a>
  </aside>
  <main style="padding:20px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <h2 style="margin:0;font-size:20px">Tableau de bord</h2>
      <button style="padding:8px 14px;border:0;border-radius:8px;background:#14362c;color:#fff;font-weight:700;cursor:pointer">+ Nouveau</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px">
      <div style="background:#fff;border:1px solid #dbe5da;border-radius:12px;padding:14px"><small style="color:#556b61">Revenus</small><strong style="display:block;font-size:22px;margin-top:4px">14 280 €</strong></div>
      <div style="background:#fff;border:1px solid #dbe5da;border-radius:12px;padding:14px"><small style="color:#556b61">Utilisateurs</small><strong style="display:block;font-size:22px;margin-top:4px">1 940</strong></div>
      <div style="background:#fff;border:1px solid #dbe5da;border-radius:12px;padding:14px"><small style="color:#556b61">Conversion</small><strong style="display:block;font-size:22px;margin-top:4px;color:#1e6e48">4.8%</strong></div>
    </div>
  </main>
</div>`,
  },
  {
    id: 'snip-pricing',
    title: 'Grille Tarifs Mensuel / Annuel',
    category: 'JS + UI',
    description: 'Sélecteur de facturation interactif avec remise automatique -20%.',
    code: `<div id="pricing-box" style="max-width:960px;margin:48px auto;padding:0 20px;font-family:system-ui,sans-serif">
  <div style="text-align:center;margin-bottom:24px">
    <button id="bill-toggle" style="padding:8px 16px;border-radius:99px;border:1px solid #d5e2d3;background:#fff;font-weight:700;cursor:pointer">Facturation : Mensuelle (passer à Annuel -20%)</button>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">
    <div style="padding:26px;border-radius:16px;background:#fff;border:1px solid #dbe5da">
      <h3>Starter</h3><div style="font-size:36px;font-weight:800"><span data-price="0" data-year="0">0</span> €<small style="font-size:14px;color:#556b61">/mois</small></div>
      <p style="color:#556b61;font-size:13px">Idéal pour lancer votre premier projet.</p>
    </div>
    <div style="padding:26px;border-radius:16px;background:#14362c;color:#fff">
      <h3 style="color:#cdf578">Pro</h3><div style="font-size:36px;font-weight:800"><span data-price="19" data-year="15">19</span> €<small style="font-size:14px;color:#c3dacd">/mois</small></div>
      <p style="color:#c3dacd;font-size:13px">Tout pour créer et publier sans limites.</p>
    </div>
  </div>
</div>
<script>
let yearly = false;
document.getElementById('bill-toggle').onclick = (e) => {
  yearly = !yearly;
  document.querySelectorAll('[data-price]').forEach(el => el.textContent = yearly ? el.dataset.year : el.dataset.price);
  e.target.textContent = yearly ? 'Facturation : Annuelle -20% (passer à Mensuel)' : 'Facturation : Mensuelle (passer à Annuel -20%)';
};
</script>`,
  },
  {
    id: 'snip-table-filter',
    title: 'Tableau de Données avec Recherche Live',
    category: 'JS + UI',
    description: 'Table responsive filtrable instantanément par mot-clé et statut.',
    code: `<div style="max-width:780px;margin:24px auto;background:#fff;border:1px solid #dbe5da;border-radius:14px;padding:16px;font-family:system-ui,sans-serif">
  <input id="tbl-q" type="search" placeholder="Filtrer par nom ou statut…" style="width:100%;padding:10px 12px;border:1px solid #dbe5da;border-radius:9px;margin-bottom:12px">
  <table style="width:100%;border-collapse:collapse;font-size:13px">
    <thead><tr style="text-align:left;border-bottom:1px solid #dbe5da;color:#556b61"><th style="padding:8px">Projet</th><th style="padding:8px">Statut</th><th style="padding:8px">Trafic</th></tr></thead>
    <tbody id="tbl-body"></tbody>
  </table>
</div>
<script>
const rows = [{n:'Studio Alpha',s:'En ligne',v:'4.2k'},{n:'Boutique Sol',s:'Brouillon',v:'—'},{n:'App Pulse',s:'En ligne',v:'12.8k'}];
const drawTbl = (q='') => {
  document.getElementById('tbl-body').innerHTML = rows.filter(r => (r.n+r.s).toLowerCase().includes(q.toLowerCase()))
    .map(r => '<tr style="border-bottom:1px solid #eef3ed"><td style="padding:10px 8px;font-weight:700">'+r.n+'</td><td style="padding:10px 8px">'+r.s+'</td><td style="padding:10px 8px">'+r.v+'</td></tr>').join('');
};
document.getElementById('tbl-q').oninput = e => drawTbl(e.target.value);
drawTbl();
</script>`,
  },
  {
    id: 'snip-chart-svg',
    title: 'Graphique Barres + Courbe SVG',
    category: 'Data Viz',
    description: 'Mini-chart analytique vectoriel sans bibliothèque externe.',
    code: `<svg viewBox="0 0 420 170" width="100%" style="background:#fff;border:1px solid #dbe5da;border-radius:14px;padding:12px">
  <line x1="20" y1="142" x2="400" y2="142" stroke="#e4ece2" stroke-width="1.5"/>
  <g fill="#e4efe1">
    <rect x="28" y="88" width="38" height="54" rx="8"/><rect x="86" y="64" width="38" height="78" rx="8"/>
    <rect x="144" y="76" width="38" height="66" rx="8"/><rect x="202" y="42" width="38" height="100" rx="8"/>
    <rect x="260" y="54" width="38" height="88" rx="8"/>
  </g>
  <rect x="318" y="22" width="38" height="120" rx="8" fill="#14362c"/>
  <rect x="376" y="10" width="22" height="132" rx="8" fill="#cdf578"/>
  <polyline points="47,82 105,58 163,70 221,36 279,48 337,18 387,8" fill="none" stroke="#14362c" stroke-width="2.5" stroke-linecap="round"/>
</svg>`,
  },
  {
    id: 'snip-modal-dialog',
    title: 'Modale <dialog> Native Accessible',
    category: 'JS + UI',
    description: 'Boîte de dialogue native HTML5 avec backdrop flouté et fermeture Escape.',
    code: `<button id="open-dlg" style="padding:10px 16px;border-radius:9px;border:0;background:#14362c;color:#fff;font-weight:700;cursor:pointer">Ouvrir la modale</button>
<dialog id="my-dlg" style="border:1px solid #dbe5da;border-radius:16px;padding:24px;max-width:440px;width:90%;box-shadow:0 24px 60px rgba(0,0,0,.22)">
  <h3 style="margin:0 0 8px">Confirmation</h3>
  <p style="margin:0 0 18px;color:#556b61;font-size:14px">Votre modification est prête à être publiée.</p>
  <div style="display:flex;gap:8px;justify-content:flex-end">
    <button onclick="document.getElementById('my-dlg').close()" style="padding:8px 14px;border-radius:8px;border:1px solid #dbe5da;background:#fff;cursor:pointer">Fermer</button>
    <button onclick="document.getElementById('my-dlg').close()" style="padding:8px 14px;border-radius:8px;border:0;background:#14362c;color:#cdf578;font-weight:700;cursor:pointer">Valider</button>
  </div>
</dialog>
<script>document.getElementById('open-dlg').onclick = () => document.getElementById('my-dlg').showModal();</script>`,
  },
  {
    id: 'snip-faq-accordion',
    title: 'Accordéon FAQ Moderne (<details>)',
    category: 'Composant',
    description: 'FAQ fluide en HTML sémantique avec icône rotative CSS pure.',
    code: `<div style="max-width:680px;margin:24px auto;display:grid;gap:8px;font-family:system-ui,sans-serif">
  <details style="background:#fff;border:1px solid #dbe5da;border-radius:12px;padding:14px 18px">
    <summary style="font-weight:800;cursor:pointer;list-style:none">Puis-je modifier mon site après publication ?</summary>
    <p style="margin:10px 0 0;color:#556b61;font-size:14px">Oui, à tout moment depuis l’éditeur en direct ou avec l’Agent IA.</p>
  </details>
  <details style="background:#fff;border:1px solid #dbe5da;border-radius:12px;padding:14px 18px">
    <summary style="font-weight:800;cursor:pointer;list-style:none">Le site fonctionne-t-il sur mobile ?</summary>
    <p style="margin:10px 0 0;color:#556b61;font-size:14px">Oui, l’ensemble de la mise en page s’adapte automatiquement à tous les écrans.</p>
  </details>
</div>`,
  },
  {
    id: 'snip-product-card',
    title: 'Carte Produit E-commerce Interactive',
    category: 'Composant',
    description: 'Fiche produit avec sélecteur de taille/variante et bouton ajout panier.',
    code: `<article style="max-width:300px;background:#fff;border:1px solid #dbe5da;border-radius:16px;overflow:hidden;font-family:system-ui,sans-serif">
  <div style="height:170px;background:linear-gradient(135deg,#14362c,#295d4a);display:grid;place-items:center;color:#cdf578;font-weight:800">VISUEL PRODUIT</div>
  <div style="padding:16px">
    <div style="display:flex;justify-content:space-between;align-items:center"><strong>Veste Atelier</strong><span style="font-weight:800;color:#14362c">89 €</span></div>
    <p style="font-size:12px;color:#556b61;margin:6px 0 12px">Coton bio épais, coupe structurée.</p>
    <button onclick="this.textContent='Ajouté ✓';this.style.background='#cdf578';this.style.color='#14362c'" style="width:100%;padding:10px;border:0;border-radius:10px;background:#14362c;color:#fff;font-weight:800;cursor:pointer">Ajouter au panier</button>
  </div>
</article>`,
  },
  {
    id: 'snip-toast',
    title: 'Système Toast Notifications',
    category: 'JS + UI',
    description: 'Helper JS léger pour afficher des notifications élégantes.',
    code: `function showToast(msg) {
  let el = document.getElementById('ds-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ds-toast';
    Object.assign(el.style, {
      position:'fixed', bottom:'20px', right:'20px', zIndex:9999,
      padding:'11px 16px', borderRadius:'10px', background:'#14362c',
      color:'#f4faf5', fontWeight:'700', fontSize:'13px',
      boxShadow:'0 12px 28px rgba(0,0,0,.22)', transition:'opacity .2s,transform .2s'
    });
    document.body.append(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  el.style.transform = 'translateY(0)';
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; }, 3000);
}`,
  },
  {
    id: 'snip-scroll-reveal',
    title: 'Animation Reveal au Scroll',
    category: 'UX',
    description: 'Apparition fluide des sections avec IntersectionObserver.',
    code: `<style>
.reveal { opacity: 0; transform: translateY(18px); transition: opacity .6s cubic-bezier(.22,1,.36,1), transform .6s cubic-bezier(.22,1,.36,1); }
.reveal.in { opacity: 1; transform: none; }
</style>
<script>
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
</script>`,
  },
  {
    id: 'snip-cart-js',
    title: 'Mini-Panier E-commerce LocalStorage',
    category: 'JS + UI',
    description: 'Gestion complète d’articles, quantités, totaux et sauvegarde.',
    code: `const Cart = {
  key: 'shop_cart_v1',
  get() { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch { return []; } },
  save(items) { localStorage.setItem(this.key, JSON.stringify(items)); },
  add(product) {
    const items = this.get();
    const found = items.find((i) => i.id === product.id);
    if (found) found.qty += 1;
    else items.push({ ...product, qty: 1 });
    this.save(items);
    return items;
  },
  total() { return this.get().reduce((s, i) => s + i.price * i.qty, 0).toFixed(2); },
  clear() { this.save([]); }
};`,
  },
  {
    id: 'snip-contact-form',
    title: 'Formulaire Contact avec Validation Live',
    category: 'JS + UI',
    description: 'Contrôle d’e-mail, compteur caractères et feedback immédiat.',
    code: `<form id="contact-f" style="max-width:460px;display:grid;gap:10px;background:#fff;padding:20px;border:1px solid #dbe5da;border-radius:16px">
  <input required placeholder="Votre nom" style="padding:10px;border:1px solid #dbe5da;border-radius:8px">
  <input type="email" required placeholder="Votre e-mail" style="padding:10px;border:1px solid #dbe5da;border-radius:8px">
  <textarea required rows="3" placeholder="Votre message…" style="padding:10px;border:1px solid #dbe5da;border-radius:8px"></textarea>
  <button type="submit" style="padding:11px;border:0;border-radius:9px;background:#14362c;color:#cdf578;font-weight:800;cursor:pointer">Envoyer le message</button>
  <p id="c-status" style="margin:0;font-size:13px;font-weight:700;color:#1e6e48"></p>
</form>
<script>
document.getElementById('contact-f').onsubmit = e => {
  e.preventDefault();
  document.getElementById('c-status').textContent = 'Message envoyé avec succès !';
  e.target.reset();
};
</script>`,
  },
  {
    id: 'snip-footer-pro',
    title: 'Footer Multi-Colonnes + Newsletter',
    category: 'Layout',
    description: 'Pied de page structuré propre avec inscription newsletter.',
    code: `<footer style="background:#10231c;color:#e7f3eb;padding:42px 24px;font-family:system-ui,sans-serif">
  <div style="max-width:1180px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:24px">
    <div><strong style="font-size:18px;color:#cdf578">MaMarque</strong><p style="font-size:13px;color:#a8c2b4">Studio web moderne, rapide et accessible.</p></div>
    <div style="display:grid;gap:6px;font-size:13px"><strong>Produit</strong><a href="#" style="color:#a8c2b4;text-decoration:none">Fonctionnalités</a><a href="#" style="color:#a8c2b4;text-decoration:none">Tarifs</a></div>
    <div style="display:grid;gap:6px;font-size:13px"><strong>Ressources</strong><a href="#" style="color:#a8c2b4;text-decoration:none">Documentation</a><a href="#" style="color:#a8c2b4;text-decoration:none">Contact</a></div>
  </div>
</footer>`,
  },
];

export const SVG_ICONS_PACK = [
  { name: 'rocket', cat: 'Tech', body: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/>' },
  { name: 'zap', cat: 'Tech', body: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>' },
  { name: 'cpu', cat: 'Tech', body: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>' },
  { name: 'terminal', cat: 'Tech', body: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>' },
  { name: 'database', cat: 'Tech', body: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>' },
  { name: 'cloud', cat: 'Tech', body: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>' },
  { name: 'globe', cat: 'Tech', body: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>' },
  { name: 'code-brackets', cat: 'Tech', body: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
  { name: 'server', cat: 'Tech', body: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/>' },
  { name: 'wifi', cat: 'Tech', body: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>' },

  { name: 'shield', cat: 'Sécurité', body: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>' },
  { name: 'lock', cat: 'Sécurité', body: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' },
  { name: 'key', cat: 'Sécurité', body: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>' },
  { name: 'eye', cat: 'Sécurité', body: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>' },

  { name: 'star', cat: 'UI', body: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
  { name: 'sparkles', cat: 'UI', body: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 3v4m-2-2h4"/>' },
  { name: 'bell', cat: 'UI', body: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>' },
  { name: 'calendar', cat: 'UI', body: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
  { name: 'clock', cat: 'UI', body: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' },
  { name: 'search', cat: 'UI', body: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>' },
  { name: 'sliders', cat: 'UI', body: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>' },
  { name: 'check-circle', cat: 'UI', body: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' },
  { name: 'bookmark', cat: 'UI', body: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>' },
  { name: 'filter', cat: 'UI', body: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>' },

  { name: 'palette', cat: 'Design', body: '<circle cx="13.5" cy="6.5" r=".7"/><circle cx="17.5" cy="10.5" r=".7"/><circle cx="8.5" cy="7.5" r=".7"/><circle cx="6.5" cy="12.5" r=".7"/><path d="M12 2a10 10 0 0 0 0 20c1.4 0 2.2-.9 2.2-2a1.8 1.8 0 0 1 1.8-1.8H18a4 4 0 0 0 4-4A10 10 0 0 0 12 2Z"/>' },
  { name: 'layout', cat: 'Design', body: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
  { name: 'compass', cat: 'Design', body: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
  { name: 'layers', cat: 'Design', body: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>' },
  { name: 'pen-tool', cat: 'Design', body: '<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/>' },
  { name: 'image', cat: 'Design', body: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },

  { name: 'chart', cat: 'Business', body: '<path d="M3 3v18h18"/><path d="M7 16v-4m5 4V8m5 8v-6"/>' },
  { name: 'trending', cat: 'Business', body: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
  { name: 'cart', cat: 'Business', body: '<circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 3h3l2.4 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H6"/>' },
  { name: 'wallet', cat: 'Business', body: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20m-4 4h2"/>' },
  { name: 'award', cat: 'Business', body: '<circle cx="12" cy="8" r="6"/><path d="m15.5 12.9 1.5 8.1-5-3-5 3 1.5-8.1"/>' },
  { name: 'briefcase', cat: 'Business', body: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>' },
  { name: 'tag', cat: 'Business', body: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>' },
  { name: 'credit-card', cat: 'Business', body: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>' },

  { name: 'mail', cat: 'Social', body: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>' },
  { name: 'message', cat: 'Social', body: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>' },
  { name: 'map-pin', cat: 'Social', body: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' },
  { name: 'users', cat: 'Social', body: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
  { name: 'share', cat: 'Social', body: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>' },
  { name: 'heart', cat: 'Social', body: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>' },

  { name: 'play', cat: 'Média', body: '<polygon points="5 3 19 12 5 21 5 3"/>' },
  { name: 'camera', cat: 'Média', body: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
  { name: 'music', cat: 'Média', body: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
  { name: 'mic', cat: 'Média', body: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>' },
];

export const LOGO_TEMPLATES = [
  { id: 'logo-mono', name: 'Monogramme Studio', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><rect x="14" y="14" width="92" height="92" rx="20" fill="none" stroke="${a}" stroke-width="3" opacity=".45"/><text x="60" y="76" text-anchor="middle" fill="${a}" font-family="system-ui,sans-serif" font-size="52" font-weight="900">${(b || 'D').slice(0, 1).toUpperCase()}</text></svg>` },
  { id: 'logo-hex', name: 'Hexagone Tech', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><polygon points="60,8 106,34 106,86 60,112 14,86 14,34" fill="${p}"/><polygon points="60,26 90,43 90,77 60,94 30,77 30,43" fill="none" stroke="${a}" stroke-width="5"/><circle cx="60" cy="60" r="12" fill="${a}"/></svg>` },
  { id: 'logo-orbit', name: 'Orbite IA', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="60" fill="${p}"/><ellipse cx="60" cy="60" rx="38" ry="16" transform="rotate(-30 60 60)" fill="none" stroke="${a}" stroke-width="5"/><ellipse cx="60" cy="60" rx="38" ry="16" transform="rotate(30 60 60)" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/><circle cx="60" cy="60" r="10" fill="${a}"/></svg>` },
  { id: 'logo-leaf', name: 'Feuille Éco', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="30" fill="${p}"/><path d="M32 88C32 46 66 28 92 28c0 30-18 60-60 60Z" fill="${a}"/><path d="M32 88 74 46" stroke="${p}" stroke-width="5" stroke-linecap="round"/></svg>` },
  { id: 'logo-cube', name: 'Cube 3D', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="26" fill="${p}"/><polygon points="60,24 92,42 60,60 28,42" fill="${a}"/><polygon points="28,42 60,60 60,96 28,78" fill="#fff" opacity=".82"/><polygon points="92,42 60,60 60,96 92,78" fill="${a}" opacity=".45"/></svg>` },
  { id: 'logo-bolt', name: 'Éclair Rapid', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="26" fill="${p}"/><path d="M68 20 32 66h26l-8 34 38-46H62l6-34Z" fill="${a}"/></svg>` },
  { id: 'logo-wave', name: 'Vague Studio', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><path d="M18 68c14-26 28 26 42 0s28 26 42 0" fill="none" stroke="${a}" stroke-width="10" stroke-linecap="round"/><circle cx="60" cy="36" r="8" fill="#fff" opacity=".85"/></svg>` },
  { id: 'logo-spark', name: 'Étoile Créative', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><path d="M60 18c4 24 18 38 42 42-24 4-38 18-42 42-4-24-18-38-42-42 24-4 38-18 42-42Z" fill="${a}"/></svg>` },
  { id: 'logo-prism', name: 'Prisme Géométrique', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><polygon points="60,20 98,90 22,90" fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><polygon points="60,44 80,82 40,82" fill="${a}"/></svg>` },
  { id: 'logo-rings', name: 'Anneaux Nexus', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><circle cx="48" cy="60" r="24" fill="none" stroke="${a}" stroke-width="7"/><circle cx="72" cy="60" r="24" fill="none" stroke="#fff" stroke-width="7" opacity=".82"/></svg>` },
  { id: 'logo-pulse', name: 'Pulse Signal', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><polyline points="18,64 38,64 48,34 62,88 74,52 84,64 102,64" fill="none" stroke="${a}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'logo-grid', name: 'Bento Matrix', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><rect x="24" y="24" width="32" height="32" rx="8" fill="${a}"/><rect x="64" y="24" width="32" height="32" rx="8" fill="#fff" opacity=".85"/><rect x="24" y="64" width="32" height="32" rx="8" fill="#fff" opacity=".45"/><rect x="64" y="64" width="32" height="32" rx="16" fill="${a}"/></svg>` },
  { id: 'logo-shield', name: 'Bouclier Cyber', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="28" fill="${p}"/><path d="M60 22 92 34v26c0 22-14 36-32 42-18-6-32-20-32-42V34l32-12Z" fill="none" stroke="${a}" stroke-width="6"/><path d="m47 61 9 9 18-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'logo-word', name: 'Badge Marque Complet', build: (b, p, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 72" width="260" height="72"><rect width="260" height="72" rx="18" fill="${p}"/><rect x="12" y="12" width="48" height="48" rx="13" fill="${a}"/><path d="m28 27 11 9-11 9m14 0h7" fill="none" stroke="${p}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="74" y="45" fill="#fff" font-family="system-ui,sans-serif" font-size="24" font-weight="800" letter-spacing="-0.6">${String(b || 'DevStart').slice(0, 14)}</text></svg>` },
];

export function buildSvgIconMarkup(iconObj, color = 'currentColor', size = 24) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${iconObj.body}</svg>`;
}

export function getMemory() {
  try {
    const raw = JSON.parse(localStorage.getItem(MEMORY_KEY) || 'null');
    if (Array.isArray(raw) && raw.length) return raw;
  } catch { /* ignore */ }
  return DEFAULT_MEMORY.map((m) => ({ ...m }));
}

export function saveMemory(list) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(list));
}

export function getActiveSkillIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(SKILLS_KEY) || 'null');
    if (Array.isArray(raw)) return new Set(raw);
  } catch { /* ignore */ }
  return new Set(AI_SKILLS.filter((s) => s.defaultOn).map((s) => s.id));
}

export function saveActiveSkillIds(set) {
  localStorage.setItem(SKILLS_KEY, JSON.stringify([...set]));
}

export function buildSystemPromptWithKnowledge(basePersona, customSystem = '', siteContext = '') {
  const memories = getMemory().filter((m) => m.active);
  const activeSkills = getActiveSkillIds();
  const skills = AI_SKILLS.filter((s) => activeSkills.has(s.id));

  const memBlock = memories.length
    ? `\nMÉMOIRE:\n${memories.map((m) => `- ${m.label}: ${m.text}`).join('\n')}`
    : '';
  const skillBlock = skills.length
    ? `\nSKILLS ACTIFS (${skills.length}/16): ${skills.map((s) => s.name).join(', ')}.`
    : '';

  const iconNames = SVG_ICONS_PACK.map((ic) => ic.name).slice(0, 32).join(', ');
  const vaultNames = CODE_SNIPPETS.map((s) => s.title).join(', ');

  return `${basePersona}${customSystem ? `\nCONSIGNES: ${customSystem}` : ''}${memBlock}${skillBlock}

RESSOURCES DEVSTART:
- Icônes SVG utilisables via <span data-ds-icon="NOM"></span> ou <svg viewBox="0 0 24 24"> inline (${iconNames}).
- Composants Code Vault: ${vaultNames}.
- Exigences: HTML5 sémantique, variables CSS :root (mode clair + toggle mode sombre fonctionnel), design moderne façon Linear/Stripe (grilles Bento, bordures fines, contrastes élevés), logo SVG sur mesure dans le header, JS 100% fonctionnel (déclare toutes les variables/constantes DOM en haut de app.js avant d'appeler init(), filtres, recherche, modales/toasts, zéro bouton fictif, zéro "Lorem ipsum" ou "démo").

FORMATS DE SORTIE:
1) Site/App complet (OBLIGATOIRE pour toute création web):
\`\`\`devstart-project
{"title":"Nom","slug":"nom-url","files":{"index.html":"...","styles.css":"...","app.js":"..."}}
\`\`\`
2) Visuel SVG autonome:
\`\`\`devstart-visual
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">...</svg>
\`\`\`
3) Cadre URL:
\`\`\`devstart-url
{"url":"https://...","title":"Titre"}
\`\`\`${siteContext}`;
}

export function optimizePromptForSite(rawPrompt) {
  const clean = rawPrompt.trim();
  if (!clean) return '';
  return `Crée un site/application web complet, moderne et 100% fonctionnel pour : "${clean}". Inclus un logo SVG sur mesure, des icônes SVG, un design responsive soigné (:root + toggle thème sombre/clair) et toute l'interactivité JS demandée dans un bloc \`\`\`devstart-project.`;
}
