import { applySavedTheme, icon, makeDialog, notice } from './shared.js';
import { getAccount, getCurrentAccountId, listLocalAccounts, registerOrLoginAccount, setCurrentAccountId } from './storage.js';

const standalone = window.matchMedia('(display-mode: standalone)');
let installPrompt;
let installHelp;
let accountDialog;
let installed = standalone.matches || window.navigator.standalone === true;
let registration;
let applyingUpdate = false;
let globalsBound = false;

function updateInstallButtons() {
  document.querySelectorAll('[data-install]').forEach((button) => {
    button.hidden = installed;
    button.title = 'Installer DevStart (PWA)';
  });
}

function showInstallHelp() {
  if (!installHelp) {
    installHelp = makeDialog('install', `
      <p data-install-status></p>
      <ol class="install-steps">
        <li><strong>Sur ordinateur (Chrome / Edge) :</strong> clique sur l’icône d’installation dans la barre d’adresse (à droite) ou menu <strong>⋮ → Installer DevStart</strong>.</li>
        <li><strong>Sur Android :</strong> ouvre le menu du navigateur, puis choisis <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
        <li><strong>Sur iPhone ou iPad :</strong> ouvre cette page dans Safari, touche <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.</li>
      </ol>
      <p>L’application est prête pour fonctionner hors ligne grâce au Service Worker et au stockage IndexedDB.</p>
    `);
    installHelp.kicker.textContent = 'DEVSTART SUR TON APPAREIL';
    installHelp.title.textContent = 'Installer DevStart (PWA)';
  }
  const status = installHelp.dialog.querySelector('[data-install-status]');
  status.textContent = navigator.serviceWorker?.controller
    ? 'Le cache hors ligne est actif sur cet appareil.'
    : 'Le Service Worker prépare le mode hors ligne pour cet appareil.';
  installHelp.dialog.showModal();
}

function updateConnection() {
  document.querySelectorAll('[data-connection]').forEach((connection) => {
    connection.dataset.offline = String(!navigator.onLine);
    if (connection.lastElementChild) {
      connection.lastElementChild.textContent = navigator.onLine ? 'En ligne' : 'Hors ligne';
    }
  });
}

function syncAllThemeButtons() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.innerHTML = icon(isDark ? 'sun' : 'moon');
    btn.title = isDark ? 'Passer au thème clair' : 'Passer au thème sombre';
  });
}

async function refreshAccountPills() {
  const id = getCurrentAccountId();
  const acc = id ? await getAccount(id) : null;
  document.querySelectorAll('[data-account-pill]').forEach((el) => {
    const isCompact = el.closest('.app-mobile-bar');
    if (acc) {
      el.innerHTML = `${icon('user')}<span class="side-label">@${acc.id}</span>`;
      el.classList.add('is-logged');
    } else {
      el.innerHTML = `${icon('user')}<span class="side-label">${isCompact ? 'ID' : 'Compte ID'}</span>`;
      el.classList.remove('is-logged');
    }
  });
}

async function openQuickAccountModal() {
  if (!accountDialog) {
    accountDialog = makeDialog('quick-account', `
      <p>Connecte-toi ou crée un compte avec ton identifiant unique pour publier, retrouver et modifier tes sites.</p>
      <form class="account-quick-form" data-quick-account-form>
        <div class="fields">
          <label>ID utilisateur *<input name="id" required minlength="3" maxlength="32" placeholder="ex. alex-dev" autocomplete="username"></label>
          <label>Nom affiché<input name="displayName" maxlength="60" placeholder="Alex Martin"></label>
          <label>Code PIN (optionnel)<input name="pin" type="password" maxlength="24" placeholder="Pour protéger ton ID"></label>
          <label>E-mail (optionnel)<input name="email" type="email" placeholder="alex@exemple.fr"></label>
        </div>
        <div class="button-row" style="margin-top:14px">
          <button class="button button-dark" type="submit">${icon('check')} Activer ce compte</button>
          <button class="button button-light" type="button" data-logout-btn hidden>Se déconnecter</button>
        </div>
        <p class="dialog-status" role="status" data-dialog-status></p>
      </form>
      <div class="saved-accounts-box" data-saved-accounts></div>
    `);
    accountDialog.kicker.textContent = 'COMPTE CRÉATEUR DEVSTART';
    accountDialog.title.textContent = 'Mon identifiant';
    const form = accountDialog.dialog.querySelector('[data-quick-account-form]');
    const logoutBtn = accountDialog.dialog.querySelector('[data-logout-btn]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        const res = await registerOrLoginAccount({
          id: fd.get('id'),
          displayName: fd.get('displayName'),
          email: fd.get('email'),
          pin: fd.get('pin'),
        });
        notice(res.isNew ? `Compte @${res.account.id} créé !` : `Connecté à @${res.account.id}.`);
        await refreshAccountPills();
        accountDialog.dialog.close();
      } catch (err) {
        accountDialog.dialog.querySelector('[data-dialog-status]').textContent = err.message;
      }
    });

    logoutBtn.addEventListener('click', async () => {
      setCurrentAccountId('');
      await refreshAccountPills();
      notice('Session déconnectée.');
      accountDialog.dialog.close();
    });
  }

  const currentId = getCurrentAccountId();
  const logoutBtn = accountDialog.dialog.querySelector('[data-logout-btn]');
  logoutBtn.hidden = !currentId;
  const form = accountDialog.dialog.querySelector('[data-quick-account-form]');
  if (currentId) {
    const acc = await getAccount(currentId);
    if (acc) {
      form.elements.id.value = acc.id;
      form.elements.displayName.value = acc.displayName || '';
      form.elements.email.value = acc.email || '';
    }
  }
  const savedBox = accountDialog.dialog.querySelector('[data-saved-accounts]');
  const accounts = await listLocalAccounts();
  if (accounts.length) {
    savedBox.innerHTML = `<p class="eyebrow" style="margin:14px 0 8px">COMPTES SUR CET APPAREIL</p><div class="button-row">${accounts.map((a) => `<button type="button" class="button button-small button-light" data-switch-acc="${a.id}">@${a.id}</button>`).join('')}</div>`;
    savedBox.querySelectorAll('[data-switch-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        form.elements.id.value = btn.dataset.switchAcc;
        form.elements.pin.focus();
      });
    });
  } else {
    savedBox.innerHTML = '';
  }
  accountDialog.dialog.querySelector('[data-dialog-status]').textContent = '';
  accountDialog.dialog.showModal();
}

function showUpdate(worker) {
  if (document.querySelector('.update-notice')) return;
  const banner = document.createElement('div');
  banner.className = 'update-notice';
  banner.innerHTML = `<span role="status">Nouvelle version hors ligne prête.</span><button class="button button-dark button-small" type="button">Actualiser</button><button class="icon-button" type="button" aria-label="Plus tard">${icon('close')}</button>`;
  banner.querySelector('.button').addEventListener('click', () => {
    if (worker.state === 'activated') return window.location.reload();
    applyingUpdate = true;
    worker.postMessage({ type: 'APPLY_UPDATE' });
    banner.querySelector('.button').disabled = true;
  });
  banner.querySelector('.icon-button').addEventListener('click', () => banner.remove());
  document.body.append(banner);
}

export function initPwaControls() {
  if (!globalsBound) {
    globalsBound = true;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      installPrompt = event;
    });
    window.addEventListener('appinstalled', () => {
      installed = true;
      installPrompt = undefined;
      updateInstallButtons();
      notice('DevStart a été installé.');
    });
    standalone.addEventListener('change', () => {
      installed = standalone.matches || window.navigator.standalone === true;
      updateInstallButtons();
    });
    window.addEventListener('online', () => {
      updateConnection();
      registration?.update().catch(() => {});
    });
    window.addEventListener('offline', updateConnection);
    window.addEventListener('devstart:account-changed', refreshAccountPills);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (applyingUpdate) window.location.reload();
      });
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((ready) => {
        registration = ready;
        if (ready.waiting) showUpdate(ready.waiting);
        const watch = (worker) => {
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker);
          });
        };
        watch(ready.installing);
        ready.addEventListener('updatefound', () => watch(ready.installing));
      }).catch(() => {});
    }
  }

  document.querySelectorAll('[data-install]').forEach((button) => {
    if (button.dataset.pwaBound) return;
    button.dataset.pwaBound = '1';
    button.addEventListener('click', async () => {
      const pending = installPrompt;
      if (!pending) return showInstallHelp();
      installPrompt = undefined;
      try {
        await pending.prompt();
      } catch {
        showInstallHelp();
      }
    });
  });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.dataset.pwaBound) return;
    btn.dataset.pwaBound = '1';
    btn.addEventListener('click', () => {
      const prefs = JSON.parse(localStorage.getItem('devstart_ui_prefs') || '{}');
      prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('devstart_ui_prefs', JSON.stringify(prefs));
      applySavedTheme();
      syncAllThemeButtons();
      notice(prefs.theme === 'dark' ? 'Thème sombre activé.' : 'Thème clair activé.');
    });
  });

  document.querySelectorAll('[data-account-pill]').forEach((el) => {
    if (el.dataset.pwaBound) return;
    el.dataset.pwaBound = '1';
    el.addEventListener('click', openQuickAccountModal);
  });

  updateInstallButtons();
  updateConnection();
  syncAllThemeButtons();
  refreshAccountPills();
}

initPwaControls();
