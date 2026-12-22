import { escapeHtml } from './shared.js';

const templates = {
  portfolio: {
    headline: 'Des idées qui prennent vie',
    intro: 'Découvre une sélection de projets et les idées qui les ont inspirés.',
    section: 'Projets sélectionnés',
    cards: ['Projet créatif', 'Étude de design', 'Collection récente'],
  },
  evenement: {
    headline: 'Un rendez-vous à partager',
    intro: 'Retrouve le programme, les intervenants et les moments forts de notre événement.',
    section: 'Au programme',
    cards: ['Accueil', 'Session principale', 'Rencontres'],
  },
  boutique: {
    headline: 'Une sélection qui te ressemble',
    intro: 'Explore notre collection et découvre les produits du moment.',
    section: 'Notre collection',
    cards: ['Nouveautés', 'Collection essentielle', 'Édition spéciale'],
  },
};

export function createSiteTemplate(kind, name) {
  const template = templates[kind];
  if (!template) throw new Error('Modèle inconnu.');
  const title = escapeHtml(name.trim() || 'Mon nouveau projet');
  const cards = template.cards.map((card, index) =>
    `<article><span>0${index + 1}</span><h3>${card}</h3><p>Ajoute ici ta présentation.</p></article>`).join('');
  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${template.intro}">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header><strong>${title}</strong><a href="#contenu">Explorer</a></header>
  <main>
    <section class="hero"><p class="eyebrow">Bienvenue</p><h1>${template.headline}</h1>
      <p>${template.intro}</p><a class="cta" href="#contenu">Découvrir</a></section>
    <section id="contenu"><h2>${template.section}</h2><div class="cards">${cards}</div></section>
  </main>
  <footer>${title}</footer>
</body>
</html>`;
  const css = `:root{font-family:system-ui,sans-serif;color:#17352c;background:#f7faf4}
*{box-sizing:border-box}body{margin:0}header,main,footer{width:min(1080px,calc(100% - 40px));margin:auto}
header{display:flex;justify-content:space-between;align-items:center;padding:24px 0;gap:16px}
a{color:inherit;text-decoration:none}.hero{padding:clamp(48px,9vw,110px) 0}
.eyebrow{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700}
h1{font-size:clamp(2.5rem,7vw,5.5rem);line-height:1.02;max-width:850px;margin:16px 0}
p{line-height:1.65;max-width:620px}.cta{display:inline-block;background:#17352c;color:white;padding:13px 20px;border-radius:10px;margin-top:14px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
article{background:white;border:1px solid #d6e4d4;border-radius:18px;padding:24px}article span{color:#487358;font-weight:700}
footer{padding:48px 0 24px}`;
  return Object.fromEntries([['index.html', html, 'text/html; charset=utf-8'], ['style.css', css, 'text/css; charset=utf-8']]
    .map(([path, text, mime]) => [path, { text, mime, base64: null, size: new TextEncoder().encode(text).length }]));
}
