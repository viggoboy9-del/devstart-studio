import './pwa.js';
import { initAppShell, renderSidebarMarkup } from './app-shell.js';
import { initLibrary } from './library.js';
import originals from './prompts-web.js';
import { makeDialog, notice } from './shared.js';

const slot = document.getElementById('app-sidebar-slot');
if (slot) {
  slot.innerHTML = renderSidebarMarkup('library');
  initAppShell();
}

const CUSTOM_KEY = 'devstart_custom_web_prompts';
const siteCategories = ['Restaurant', 'Commerce', 'Portfolio', 'Immobilier', 'Site web'];
const appCategories = ['SaaS', 'Communauté', 'Éducation', 'Finance', 'Logistique', 'Marketplace', 'Application'];
const symbols = {
  Restaurant: ['food', 'peach'], Commerce: ['shop', 'mint'], SaaS: ['layers', 'lilac'],
  Communauté: ['people', 'sky'], Portfolio: ['briefcase', 'sand'], Immobilier: ['home', 'mint'],
  Éducation: ['book', 'sand'], PWA: ['device', 'mint'], Universel: ['code', 'lilac'],
  'Site web': ['browser', 'sky'], Application: ['layers', 'peach'], Personnel: ['spark', 'mint'],
};

const extraPrompts = [
  { title: 'Portfolio de premier projet', image: 'web-case-study', imageAlt: 'Une étude de cas de portfolio avec un visuel de projet géométrique.', category: 'Site web', description: 'Raconter un projet avec une étude de cas et une galerie légère.', content: 'Crée un portfolio en HTML, CSS et JavaScript pour [NOM]. Présente une étude de cas pour [PROJET] : le problème, les choix de conception, un aperçu et les prochaines étapes.' },
  { title: 'Site d’atelier associatif', image: 'web-workshop', imageAlt: 'Un site d’atelier avec une affiche illustrée et un programme de sessions.', category: 'Site web', description: 'Présenter un programme local avec horaires, accès et liste du matériel.', content: 'Crée un site pour [ATELIER] à [VILLE]. Affiche les prochaines sessions, le niveau requis, les horaires et les informations d’accès.' },
  { title: 'Carnet de lecture hors ligne', image: 'web-reading', imageAlt: 'Une bibliothèque numérique avec trois couvertures de livres.', category: 'PWA', description: 'Imaginer un carnet léger avec catégories et export des lectures.', content: 'Conçois une PWA de lecture pour [PUBLIC]. L’écran principal distingue À lire, En cours et Terminé avec recherche par titre et export JSON.' },
  { title: 'Mini quiz d’accessibilité', image: 'web-quiz', imageAlt: 'Un quiz avec une barre de progression et trois choix de réponse.', category: 'Application', description: 'Apprendre les bases du contraste, du clavier et du HTML sémantique.', content: 'Construis un quiz de huit questions sur [THÈME ACCESSIBILITÉ]. Explique chaque réponse et affiche un exemple HTML/CSS court.' },
  { title: 'Tableau de bord de jardin partagé', image: 'web-garden', imageAlt: 'Un planning de jardin partagé avec des tâches et une pousse illustrée.', category: 'Application', description: 'Organiser les plantations, les tâches et le calendrier de saison.', content: 'Propose une application pour [JARDIN] avec calendrier saisonnier, fiches plantes et vue des tâches.' },
  { title: 'Page Link-in-Bio Créateur', image: 'web-links', imageAlt: 'Page de liens créateur.', category: 'Site web', description: 'Créer une carte de visite digitale mobile-first ultra rapide.', content: 'Crée une page Link-in-Bio moderne pour [CRÉATEUR] dans [DOMAINE] avec avatar, bio, liens prioritaires, bouton partage et thème [COULEURS].' },
  { title: 'Landing Page Lancement SaaS & Tarifs', image: 'web-saas', imageAlt: 'Page SaaS avec tarifs et FAQ.', category: 'SaaS', description: 'Page produit à forte conversion avec grille tarifaire et démo interactive.', content: 'Crée une landing page pour [PRODUIT SAAS] destiné à [PUBLIC]. Inclus hero avec aperçu, 3 avantages, grille tarifaire mensuel/annuel, FAQ et formulaire liste d’attente.' },
];

function getCustomPrompts() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
  } catch {
    return [];
  }
}

const allPrompts = [...getCustomPrompts(), ...originals, ...extraPrompts];

initLibrary(allPrompts, [
  { label: 'Tous les prompts', match: () => true, glyphFor: (category) => symbols[category] || ['browser', 'sky'] },
  { label: 'Sites web', match: (category) => siteCategories.includes(category) },
  { label: 'Applications', match: (category) => appCategories.includes(category) },
  { label: 'PWA', match: (category) => category === 'PWA' },
  { label: 'Universel', match: (category) => category === 'Universel' },
  { label: 'Mes prompts', match: (category) => category === 'Personnel' },
], 'DevStart – Bibliothèque Web complète');

const addBtn = document.querySelector('#add-custom-prompt');
if (addBtn) {
  let dlg;
  addBtn.addEventListener('click', () => {
    if (!dlg) {
      dlg = makeDialog('custom-prompt', `
        <form data-custom-form>
          <div class="fields">
            <label class="field-wide">Titre du projet *<input name="title" required maxlength="80" placeholder="Ex. Studio photo minimaliste"></label>
            <label class="field-wide">Courte description *<input name="description" required maxlength="140" placeholder="Ex. Galerie photo avec prise de rendez-vous"></label>
            <label class="field-wide">Prompt complet *<textarea name="content" required rows="5" placeholder="Utilise [VAR] pour créer des champs dynamiques..."></textarea></label>
          </div>
          <div class="button-row" style="margin-top:12px">
            <button class="button button-dark" type="submit">Enregistrer dans ma bibliothèque</button>
          </div>
        </form>
      `);
      dlg.kicker.textContent = 'BIBLIOTHÈQUE PERSONNELLE';
      dlg.title.textContent = 'Nouveau prompt web';
      dlg.dialog.querySelector('[data-custom-form]').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const list = getCustomPrompts();
        list.unshift({
          title: fd.get('title').trim(),
          description: fd.get('description').trim(),
          content: fd.get('content').trim(),
          category: 'Personnel',
          image: 'web-universal',
          imageAlt: 'Prompt personnalisé DevStart',
        });
        localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
        notice('Prompt ajouté ! Rechargement…');
        setTimeout(() => window.location.reload(), 450);
      });
    }
    dlg.dialog.showModal();
  });
}
