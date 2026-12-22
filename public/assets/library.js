import { copyText, downloadText, escapeHtml, icon, makeDialog, notice } from './shared.js';

const pageSize = 6;
const FAV_KEY = 'devstart_prompt_favorites';
const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function getFavorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function saveFavorites(set) {
  localStorage.setItem(FAV_KEY, JSON.stringify([...set]));
}

export function initLibrary(prompts, groups, fileTitle) {
  const grid = document.querySelector('#prompt-grid');
  const search = document.querySelector('#prompt-search');
  const filters = document.querySelector('#prompt-filters');
  const count = document.querySelector('#prompt-count');
  const more = document.querySelector('#show-more');
  const downloadAll = document.querySelector('#export-library');
  if (!grid || !search || !filters || !count || !more || !downloadAll) return;

  const favorites = getFavorites();
  const viewer = makeDialog('prompt', `
    <p>Adapte les variables ou le texte à ton projet avant de copier, exporter ou envoyer vers DevStart Agent IA.</p>
    <div class="var-fillers" data-var-fillers hidden></div>
    <label for="prompt-content">Texte du prompt</label>
    <textarea class="prompt-editor" id="prompt-content" spellcheck="false"></textarea>
    <div class="button-row">
      <button class="button button-dark" type="button" data-copy>${icon('copy')} Copier</button>
      <button class="button button-acid" type="button" data-send-agent>${icon('bot')} Générer avec Agent IA</button>
      <button class="button button-light" type="button" data-download>${icon('download')} Télécharger TXT</button>
      <button class="text-button" type="button" data-restore>${icon('reset')} Restaurer</button>
    </div>
    <p class="dialog-status" role="status" data-dialog-status></p>
  `);

  const illustration = document.createElement('figure');
  illustration.className = 'prompt-visual';
  const preview = document.createElement('img');
  preview.width = 640;
  preview.height = 360;
  preview.decoding = 'async';
  const caption = document.createElement('figcaption');
  caption.textContent = 'Illustration d’inspiration';
  illustration.append(preview, caption);
  viewer.dialog.querySelector('.dialog-head').after(illustration);

  const editor = viewer.dialog.querySelector('#prompt-content');
  const varFillers = viewer.dialog.querySelector('[data-var-fillers]');
  const entries = prompts.map((prompt) => ({
    ...prompt,
    searchable: normalize(`${prompt.title} ${prompt.category} ${prompt.description} ${prompt.content}`),
  }));

  const extendedGroups = [
    ...groups,
    { label: 'Favoris', match: (_, prompt) => favorites.has(prompt.title) },
  ];

  let activeGroup = extendedGroups[0];
  let visibleCount = pageSize;
  let currentPrompt;

  function buildVarInputs(template) {
    const matches = [...new Set((template.match(/\[[^\]\n]{2,40}\]/g) || []))].slice(0, 6);
    if (!matches.length) {
      varFillers.hidden = true;
      varFillers.innerHTML = '';
      return;
    }
    varFillers.hidden = false;
    varFillers.innerHTML = matches.map((token, idx) => {
      const cleanLabel = token.slice(1, -1);
      return `<label>${escapeHtml(cleanLabel)}<input type="text" data-token="${escapeHtml(token)}" data-idx="${idx}" placeholder="${escapeHtml(cleanLabel)}"></label>`;
    }).join('');

    const values = {};
    varFillers.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        values[inp.dataset.token] = inp.value;
        let next = template;
        for (const [tok, val] of Object.entries(values)) {
          if (val && val.trim()) {
            next = next.split(tok).join(val.trim());
          }
        }
        editor.value = next;
      });
    });
  }

  function show(prompt) {
    currentPrompt = prompt;
    viewer.title.textContent = prompt.title;
    viewer.kicker.textContent = prompt.category;
    preview.src = `/assets/prompt-images/${prompt.image}.svg`;
    preview.alt = prompt.imageAlt || prompt.title;
    editor.value = prompt.content;
    editor.scrollTop = 0;
    buildVarInputs(prompt.content);
    viewer.dialog.querySelector('[data-dialog-status]').textContent = '';
    viewer.dialog.showModal();
  }

  function card(prompt) {
    const { glyphFor } = groups[0];
    const [glyph, tone] = glyphFor(prompt.category);
    const isFav = favorites.has(prompt.title);
    const article = document.createElement('article');
    article.className = 'prompt-card';
    article.innerHTML = `
      <div class="card-top"><span class="card-icon ${tone}">${icon(glyph)}</span><span class="card-tag"></span></div>
      <h3></h3>
      <p></p>
      <div class="card-actions">
        <button class="text-button" type="button">Voir le prompt ${icon('arrow')}</button>
        <div class="card-actions-right">
          <button class="icon-button ${isFav ? 'is-fav' : ''}" type="button" data-fav aria-pressed="${isFav}" aria-label="Ajouter aux favoris">${icon('heart')}</button>
          <button class="icon-button" type="button" data-dl>${icon('download')}</button>
        </div>
      </div>
    `;
    const thumbnail = document.createElement('button');
    thumbnail.type = 'button';
    thumbnail.className = 'prompt-thumbnail';
    thumbnail.setAttribute('aria-label', `Voir le prompt illustré : ${prompt.title}`);
    thumbnail.addEventListener('click', () => show(prompt));
    const image = document.createElement('img');
    image.src = `/assets/prompt-images/${prompt.image}.svg`;
    image.alt = prompt.imageAlt || prompt.title;
    image.width = 640;
    image.height = 360;
    image.loading = 'lazy';
    image.decoding = 'async';
    thumbnail.append(image);
    article.prepend(thumbnail);
    article.querySelector('.card-tag').textContent = prompt.category;
    article.querySelector('h3').textContent = prompt.title;
    article.querySelector('p').textContent = prompt.description;
    const open = article.querySelector('.text-button');
    open.setAttribute('aria-label', `Voir le prompt : ${prompt.title}`);
    open.addEventListener('click', () => show(prompt));

    const favBtn = article.querySelector('[data-fav]');
    favBtn.title = isFav ? 'Retirer des favoris' : 'Ajouter aux favoris';
    favBtn.addEventListener('click', () => {
      if (favorites.has(prompt.title)) favorites.delete(prompt.title);
      else favorites.add(prompt.title);
      saveFavorites(favorites);
      render();
    });

    const download = article.querySelector('[data-dl]');
    download.setAttribute('aria-label', `Télécharger le prompt : ${prompt.title}`);
    download.title = 'Télécharger en TXT';
    download.addEventListener('click', () => downloadText(prompt.title, prompt.content));
    return article;
  }

  const filterButtons = extendedGroups.map((group) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.textContent = group.label;
    button.addEventListener('click', () => { activeGroup = group; visibleCount = pageSize; render(); });
    filters.append(button);
    return button;
  });

  function render() {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const matching = entries.filter((prompt) => activeGroup.match(prompt.category, prompt) && words.every((word) => prompt.searchable.includes(word)));
    filterButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(extendedGroups[index] === activeGroup)));
    count.textContent = `${matching.length} ${matching.length === 1 ? 'prompt' : 'prompts'}${matching.length > visibleCount ? ` · ${visibleCount} affichés` : ''}`;
    more.hidden = matching.length <= visibleCount;
    grid.replaceChildren(...matching.slice(0, visibleCount).map(card));
    if (!matching.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = '<strong>Aucun prompt trouvé.</strong><p>Essaie un mot plus court ou élargis le filtre.</p><button class="text-button" type="button">Effacer les filtres</button>';
      empty.querySelector('button').addEventListener('click', () => {
        search.value = '';
        activeGroup = extendedGroups[0];
        visibleCount = pageSize;
        render();
        search.focus();
      });
      grid.append(empty);
    }
  }

  search.addEventListener('input', () => { visibleCount = pageSize; render(); });
  more.addEventListener('click', () => {
    const firstNewCard = visibleCount;
    visibleCount += pageSize;
    render();
    grid.children[firstNewCard]?.querySelector('button')?.focus();
  });
  downloadAll.disabled = false;
  downloadAll.addEventListener('click', () => {
    downloadText(fileTitle, prompts.map((prompt, index) => `${index + 1}. ${prompt.title} — ${prompt.category}\n\n${prompt.content}`).join('\n\n────────────────────────\n\n'));
  });
  viewer.dialog.querySelector('[data-copy]').addEventListener('click', async () => {
    if (!editor.value.trim()) return notice('Ajoute du texte avant de copier.');
    try {
      await copyText(editor.value);
      notice('Prompt copié.');
    } catch {
      notice('Copie indisponible. Sélectionne le texte ou télécharge le TXT.');
    }
  });
  viewer.dialog.querySelector('[data-send-agent]').addEventListener('click', () => {
    const txt = editor.value.trim();
    if (!txt) return notice('Ajoute du texte avant d’envoyer à l’Agent.');
    sessionStorage.setItem('devstart_agent_seed', txt);
    window.location.href = '/agent/';
  });
  viewer.dialog.querySelector('[data-download]').addEventListener('click', () => {
    if (!editor.value.trim()) return notice('Ajoute du texte avant de télécharger.');
    downloadText(currentPrompt.title, editor.value);
    notice('Téléchargement lancé.');
  });
  viewer.dialog.querySelector('[data-restore]').addEventListener('click', () => {
    editor.value = currentPrompt.content;
    buildVarInputs(currentPrompt.content);
    notice('Modèle d’origine restauré.');
  });
  render();
}
