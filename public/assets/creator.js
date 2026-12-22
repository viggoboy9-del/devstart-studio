import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import { initLibrary } from './library.js';
import originals from './prompts-visuels.js';
import { copyText, downloadBlob, downloadText, escapeHtml, notice } from './shared.js';

const slot = document.getElementById('app-sidebar-slot');
if (slot) {
  slot.innerHTML = renderSidebarMarkup('creator');
  initAppShell();
}

const symbols = {
  Identité: ['spark', 'mint'], Publicité: ['image', 'peach'], Web: ['browser', 'sky'],
  Personnage: ['people', 'sand'], 'UI / App': ['layers', 'lilac'], Produit: ['shop', 'mint'],
  Social: ['device', 'sky'], Éditorial: ['book', 'sand'], Campagne: ['layers', 'peach'],
};
const additions = [
  { title: 'Hero éditorial pour un portfolio', image: 'visual-portfolio-hero', imageAlt: 'Une composition de page d’accueil avec une arche et un espace pour le titre.', category: 'Web', description: 'Créer une composition de page d’accueil qui laisse la place au titre.', content: 'Compose une image hero pour [PORTFOLIO]. Place [SUJET] dans le tiers droit, avec une zone calme à gauche pour un titre ajouté dans le site. Utilise [PALETTE], une lumière douce et une profondeur discrète. Préserve la lisibilité en recadrage mobile. Livrable : paysage 16:9, sans texte, sans logo et sans watermark.' },
  { title: 'Affiche deux encres pour un atelier', image: 'visual-two-inks', imageAlt: 'Une affiche d’atelier avec un cercle et un triangle en deux encres.', category: 'Éditorial', description: 'Explorer une affiche imprimable avec formes et contrastes simples.', content: 'Crée une affiche pour [ATELIER] au format A4 portrait. Limite la palette à [COULEUR 1] et [COULEUR 2] plus la couleur du papier. Utilise des formes franches et réserve une zone ordonnée pour le titre, la date et le lieu. N’ajoute aucune information non fournie. Propose une version sans texte pour composer la typographie séparément.' },
  { title: 'Pictogrammes pour un parcours web', image: 'visual-pictograms', imageAlt: 'Une planche de six pictogrammes de lecture, de création et de validation.', category: 'UI / App', description: 'Dessiner un ensemble cohérent pour illustrer les étapes d’une formation.', content: 'Crée une planche de six pictogrammes pour [PARCOURS]. Chaque signe représente une action : lire, écrire, tester, corriger, publier, partager. Utilise une grille commune et un poids de trait constant. Chaque icône doit rester reconnaissable en petit et sans couleur. Fond uni, aucun texte, pas de logos existants.' },
  { title: 'Série photo pour une collection artisanale', image: 'visual-artisan', imageAlt: 'Une composition de tasse artisanale accompagnée d’une vue de face et d’un détail.', category: 'Produit', description: 'Planifier trois mises en scène cohérentes pour un même produit.', content: 'Prépare une direction photo pour [PRODUIT]. Décris trois vues : face sur fond neutre, détail matière et scène d’usage. Garde la forme, la couleur et les dimensions relatives du produit. Utilise la même température de lumière et une palette [PALETTE]. Prévois un recadrage 4:5 et n’ajoute aucun texte ni reflet artificiel.' },
];

initLibrary([...originals, ...additions], [
  { label: 'Tous les modèles', match: () => true, glyphFor: (category) => symbols[category] || ['image', 'sky'] },
  { label: 'Identité', match: (category) => category === 'Identité' },
  { label: 'Web & app', match: (category) => ['Web', 'UI / App'].includes(category) },
  { label: 'Campagnes', match: (category) => ['Publicité', 'Social', 'Campagne'].includes(category) },
  { label: 'Autres visuels', match: (category) => ['Produit', 'Personnage', 'Éditorial'].includes(category) },
], 'DevStart – Prompts visuels');

const brief = document.querySelector('#brief');
const output = document.querySelector('#brief-output');
const copy = document.querySelector('#copy-brief');
const save = document.querySelector('#export-brief');
const sendAgent = document.querySelector('#send-brief-agent');
const svgStage = document.querySelector('#creator-svg-stage');
const dlSvgBtn = document.querySelector('#download-svg-preview');
const dlPngBtn = document.querySelector('#download-png-preview');

function parseColors(input) {
  const hexes = input.match(/#[0-9a-fA-F]{3,8}/g) || [];
  const lower = input.toLowerCase();
  const named = [];
  if (lower.includes('vert')) named.push('#15372e', '#d1f580');
  if (lower.includes('bleu') || lower.includes('ciel')) named.push('#1e3a5f', '#7dd3fc');
  if (lower.includes('or') || lower.includes('doré') || lower.includes('jaune')) named.push('#1f2937', '#f5c451');
  if (lower.includes('rouge') || lower.includes('corail') || lower.includes('terracotta')) named.push('#3b1818', '#f28466');
  if (lower.includes('violet') || lower.includes('lilas')) named.push('#291c3a', '#c9b3f5');
  if (lower.includes('crème') || lower.includes('beige')) named.push('#f7f4ea');
  const pool = [...hexes, ...named];
  return {
    bg: pool[0] || '#15372e',
    accent: pool[1] || '#d1f580',
    soft: pool[2] || '#f6faf3',
  };
}

function getRatioDimensions(format) {
  if (format.includes('16:9')) return { w: 640, h: 360 };
  if (format.includes('9:16')) return { w: 320, h: 560 };
  if (format.includes('4:5')) return { w: 400, h: 500 };
  if (format.includes('A4')) return { w: 380, h: 538 };
  return { w: 460, h: 460 };
}

function renderLiveSvg(fields) {
  const brand = fields.get('brand')?.trim() || 'DevStart Studio';
  const kind = fields.get('kind') || 'Visuel';
  const text = fields.get('text')?.trim() || brand;
  const format = fields.get('format') || '1:1 carré';
  const colors = parseColors(fields.get('colors') || '');
  const { w, h } = getRatioDimensions(format);
  const cx = Math.round(w * 0.62);
  const cy = Math.round(h * 0.5);
  const r = Math.round(Math.min(w, h) * 0.24);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colors.bg}"/>
      <stop offset="100%" stop-color="#224c3c"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="20" fill="url(#g1)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${colors.accent}" opacity="0.92"/>
  <circle cx="${Math.round(cx - r * 0.55)}" cy="${Math.round(cy + r * 0.45)}" r="${Math.round(r * 0.52)}" fill="${colors.soft}" opacity="0.22"/>
  <rect x="28" y="28" width="${Math.min(220, w - 56)}" height="28" rx="14" fill="rgba(255,255,255,0.14)"/>
  <text x="42" y="47" fill="${colors.accent}" font-family="system-ui,sans-serif" font-size="11" font-weight="800" letter-spacing="1.4">${escapeHtml(kind.toUpperCase())}</text>
  <text x="30" y="${h - 56}" fill="#ffffff" font-family="system-ui,sans-serif" font-size="${w < 380 ? 22 : 28}" font-weight="800">${escapeHtml(text.slice(0, 26))}</text>
  <text x="30" y="${h - 28}" fill="rgba(255,255,255,0.72)" font-family="system-ui,sans-serif" font-size="12" font-weight="600">${escapeHtml(brand)} · ${escapeHtml(format)}</text>
</svg>`;
  if (svgStage) svgStage.innerHTML = svg;
  return svg;
}

let currentSvg = '';

function compose() {
  const fields = new FormData(brief);
  const value = (name, fallback = '') => fields.get(name)?.trim() || fallback;
  output.textContent = [
    'Agis comme un directeur artistique. Crée un visuel qui répond au brief suivant.',
    `OBJECTIF — ${value('kind')} pour ${value('brand', '[NOM DU PROJET]')}.`,
    `SUJET ET INTENTION — ${value('subject', '[DÉCRIS LE SUJET ET L’IMPRESSION RECHERCHÉE]')}`,
    `DIRECTION ARTISTIQUE — ${value('style', '[STYLE VISUEL]')}. Palette : ${value('colors', '[COULEURS]')}.`,
    `FORMAT — ${value('format')}.`,
    `TEXTE EXACT — ${value('text') ? `« ${value('text')} ». N’ajoute aucune autre inscription.` : 'Aucun texte, aucune lettre ni inscription.'}`,
    'COMPOSITION — Hiérarchie lisible, sujet clair, cadrage maîtrisé et espace négatif adapté au format.',
    `CONTRAINTES — ${value('details', 'Évite la surcharge, les logos tiers, le watermark et les informations inventées.')}`,
    'LIVRABLE — Un visuel final fidèle au brief, sans explication ni présentation de type mockup sauf demande explicite.',
  ].join('\n\n');
  currentSvg = renderLiveSvg(fields);
}

brief.addEventListener('input', compose);
brief.addEventListener('change', compose);
brief.addEventListener('submit', (event) => event.preventDefault());
brief.addEventListener('reset', () => queueMicrotask(compose));
document.querySelector('#fill-example').addEventListener('click', () => {
  const example = {
    kind: 'Image hero Web', brand: 'Atelier Rive Claire',
    subject: 'Une tasse en grès tournée à la main sur une table en bois clair. L’image doit évoquer le calme du matin.',
    style: 'Photographie éditoriale, lumière latérale douce, texture naturelle',
    colors: '#15372e, #d1f580, crème', format: '16:9 paysage',
    text: 'Rive Claire', details: 'Placer la tasse à droite. Garder le tiers gauche libre pour un titre ajouté sur le site.',
  };
  for (const [name, value] of Object.entries(example)) brief.elements.namedItem(name).value = value;
  compose();
  notice('Exemple chargé dans le brief.');
});
copy.addEventListener('click', async () => {
  try {
    await copyText(output.textContent);
    notice('Prompt visuel copié.');
  } catch {
    notice('Copie indisponible. Le téléchargement TXT reste disponible.');
  }
});
save.addEventListener('click', () => downloadText('DevStart – Mon prompt visuel', output.textContent));
sendAgent?.addEventListener('click', () => {
  sessionStorage.setItem('devstart_agent_seed', `Génère un visuel SVG et une proposition d'interface HTML/CSS à partir de ce brief DevStart Creator :\n\n${output.textContent}`);
  window.location.href = '/agent/';
});
dlSvgBtn?.addEventListener('click', () => {
  downloadBlob('devstart-maquette.svg', new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' }));
  notice('Maquette SVG téléchargée.');
});
dlPngBtn?.addEventListener('click', () => {
  const svgEl = svgStage?.querySelector('svg');
  if (!svgEl) return;
  const w = Number(svgEl.getAttribute('width') || 640);
  const h = Number(svgEl.getAttribute('height') || 360);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => {
      if (blob) downloadBlob('devstart-maquette.png', blob);
      notice('Maquette PNG téléchargée.');
    }, 'image/png');
  };
  img.src = url;
});

copy.disabled = false;
save.disabled = false;
if (sendAgent) sendAgent.disabled = false;
compose();
