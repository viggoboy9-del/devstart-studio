const databaseName = 'devstart_editor_drafts';
let databasePromise;

function openDraftDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts', { keyPath: 'slug' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return databasePromise;
}

async function draftTransaction(mode, operation) {
  const db = await openDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('drafts', mode);
    const request = operation(transaction.objectStore('drafts'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Sauvegarde interrompue.'));
  });
}

export const readDraft = (slug) => draftTransaction('readonly', (store) => store.get(slug));
export const writeDraft = (slug, files) => draftTransaction('readwrite', (store) =>
  store.put({ slug, files, updatedAt: Date.now() }));
export const removeDraft = (slug) => draftTransaction('readwrite', (store) => store.delete(slug));

export function compareFiles(before, after) {
  const added = [];
  const changed = [];
  const removed = [];
  for (const [path, file] of Object.entries(after)) {
    const previous = before[path];
    if (!previous) added.push(path);
    else if (previous.text !== file.text || previous.base64 !== file.base64 || previous.mime !== file.mime) changed.push(path);
  }
  for (const path of Object.keys(before)) if (!after[path]) removed.push(path);
  return { added, changed, removed };
}
