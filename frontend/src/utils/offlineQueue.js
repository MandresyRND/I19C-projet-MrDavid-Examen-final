const DB_NAME = 'smartpos_offline';
const STORE_NAME = 'pending_sales';
const DB_VERSION = 1;

/**
 * Génère une clé d'idempotence unique pour une vente.
 * Doit être générée UNE SEULE FOIS par vente et réutilisée pour toute tentative
 * de renvoi (retry réseau, mise en queue offline puis synchro) afin que le
 * serveur puisse reconnaître qu'il s'agit de la même opération métier et ne
 * jamais l'enregistrer deux fois.
 */
export function generateIdempotencyKey(prefix = 'VENTE') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${datePart}-${randomPart}`;
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'localId', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function queueSale(saleData) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).add({ ...saleData, queuedAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getQueuedSales() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function removeQueuedSale(localId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(localId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Tente de renvoyer toutes les ventes en attente vers le serveur.
 * À appeler au retour de connexion (événement 'online') ou au démarrage de l'app.
 */
export async function syncQueuedSales(api) {
  const pending = await getQueuedSales();
  let synced = 0;
  for (const sale of pending) {
    try {
      const { localId, queuedAt, ...payload } = sale;
      await api.post('/commandes', payload);
      await removeQueuedSale(localId);
      synced++;
    } catch (err) {
      // On arrête au premier échec (ex: toujours hors ligne) pour réessayer plus tard
      break;
    }
  }
  return synced;
}
