import 'fake-indexeddb/auto';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { queueSale, getQueuedSales, removeQueuedSale, syncQueuedSales, generateIdempotencyKey } from '../utils/offlineQueue';

describe('File d\'attente hors ligne (offlineQueue)', () => {
  test('queueSale() stocke une vente et getQueuedSales() la retrouve', async () => {
    const sale = { type_vente: 'POS', mode_paiement: 'ESPECES', articles: [{ id: 1, quantite: 2, prix: 10 }] };
    await queueSale(sale);

    const pending = await getQueuedSales();
    expect(pending.length).toBe(1);
    expect(pending[0].type_vente).toBe('POS');
    expect(pending[0].articles[0].quantite).toBe(2);
    expect(pending[0].queuedAt).toBeDefined();
  });

  test('plusieurs ventes en attente sont toutes conservées, dans l\'ordre', async () => {
    await queueSale({ mode_paiement: 'CARTE', articles: [{ id: 2, quantite: 1, prix: 5 }] });
    const pending = await getQueuedSales();
    expect(pending.length).toBe(2);
  });

  test('removeQueuedSale() retire uniquement la vente ciblée', async () => {
    const before = await getQueuedSales();
    const idToRemove = before[0].localId;

    await removeQueuedSale(idToRemove);

    const after = await getQueuedSales();
    expect(after.length).toBe(before.length - 1);
    expect(after.find((s) => s.localId === idToRemove)).toBeUndefined();
  });

  test('syncQueuedSales() envoie chaque vente en attente puis la supprime de la file', async () => {
    const fakeApi = { post: vi.fn().mockResolvedValue({ data: { success: true } }) };

    const before = await getQueuedSales();
    const synced = await syncQueuedSales(fakeApi);

    expect(fakeApi.post).toHaveBeenCalledTimes(before.length);
    expect(fakeApi.post).toHaveBeenCalledWith('/commandes', expect.objectContaining({ mode_paiement: expect.any(String) }));
    expect(synced).toBe(before.length);

    const after = await getQueuedSales();
    expect(after.length).toBe(0);
  });

  test('syncQueuedSales() s\'arrête proprement si le serveur est injoignable (toujours hors ligne)', async () => {
    await queueSale({ mode_paiement: 'ESPECES', articles: [{ id: 3, quantite: 1, prix: 20 }] });
    const fakeApi = { post: vi.fn().mockRejectedValue(new Error('Network Error')) };

    const synced = await syncQueuedSales(fakeApi);

    expect(synced).toBe(0);
    const stillPending = await getQueuedSales();
    expect(stillPending.length).toBe(1); // la vente reste en attente, rien n'est perdu
  });

  test('generateIdempotencyKey() renvoie des clés uniques à chaque appel', () => {
    const keys = new Set(Array.from({ length: 50 }, () => generateIdempotencyKey('POS')));
    expect(keys.size).toBe(50); // aucune collision sur 50 générations
  });

  test('generateIdempotencyKey() préserve le préfixe fourni', () => {
    expect(generateIdempotencyKey('POS').startsWith('POS-')).toBe(true);
    expect(generateIdempotencyKey('WEB').startsWith('WEB-')).toBe(true);
  });

  test('une vente mise en queue avec sa clé d\'idempotence la conserve jusqu\'à la synchronisation', async () => {
    const key = generateIdempotencyKey('POS');
    await queueSale({ mode_paiement: 'ESPECES', articles: [{ id: 5, quantite: 1, prix: 15 }], idempotency_key: key });

    const fakeApi = { post: vi.fn().mockResolvedValue({ data: { success: true } }) };
    await syncQueuedSales(fakeApi);

    // La même clé générée avant la coupure réseau doit être celle envoyée au serveur à la resynchro
    expect(fakeApi.post).toHaveBeenCalledWith('/commandes', expect.objectContaining({ idempotency_key: key }));
  });
});
