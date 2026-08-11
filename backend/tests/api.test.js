const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

let adminToken, caissierToken, clientToken;

// Connexion aux 3 comptes de démo avant tous les tests
beforeAll(async () => {
  const loginAs = async (email, mot_de_passe) => {
    const res = await request(app).post('/api/auth/login').send({ email, mot_de_passe });
    return res.body.token;
  };
  adminToken = await loginAs('admin@smartpos.com', 'admin123');
  caissierToken = await loginAs('caissier@smartpos.com', 'caissier123');
});

afterAll(async () => {
  await pool.end();
});

describe('Santé de l\'API', () => {
  test('GET /api/health répond 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Authentification', () => {
  test('Connexion admin réussie retourne un token', () => {
    expect(adminToken).toBeDefined();
    expect(typeof adminToken).toBe('string');
  });

  test('Connexion avec mauvais mot de passe -> 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@smartpos.com', mot_de_passe: 'faux' });
    expect(res.status).toBe(401);
  });

  test('Inscription client réussie -> 201 avec token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nom: 'Jest Client', email: `jest-${Date.now()}@test.com`, mot_de_passe: 'test123',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('client');
    clientToken = res.body.token;
  });

  test('Inscription avec email déjà existant -> 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nom: 'Doublon', email: 'admin@smartpos.com', mot_de_passe: 'test123',
    });
    expect(res.status).toBe(409);
  });

  test('Inscription avec mot de passe trop court -> 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nom: 'Test', email: `short-${Date.now()}@test.com`, mot_de_passe: '123',
    });
    expect(res.status).toBe(400);
  });

  test('Inscription avec email au format invalide -> 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nom: 'Test', email: 'pas-un-email', mot_de_passe: 'test123',
    });
    expect(res.status).toBe(400);
  });

  test('Inscription avec nom vide (espaces uniquement) -> 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nom: '   ', email: `blank-${Date.now()}@test.com`, mot_de_passe: 'test123',
    });
    expect(res.status).toBe(400);
  });

  test('Connexion avec token JWT falsifié -> 401', async () => {
    const res = await request(app).get('/api/stats/dashboard').set('Authorization', 'Bearer token.invalide.falsifie');
    expect(res.status).toBe(401);
  });

  test('Connexion avec token malformé (sans "Bearer ") -> 401', async () => {
    const res = await request(app).get('/api/stats/dashboard').set('Authorization', adminToken);
    expect(res.status).toBe(401);
  });

  test('Route protégée sans token -> 401', async () => {
    const res = await request(app).get('/api/stats/dashboard');
    expect(res.status).toBe(401);
  });
});

describe('Produits (lecture publique)', () => {
  test('GET /api/produits accessible sans authentification', async () => {
    const res = await request(app).get('/api/produits');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('Recherche par nom filtre correctement', async () => {
    const res = await request(app).get('/api/produits').query({ search: 'Casque' });
    expect(res.status).toBe(200);
    expect(res.body.every((p) => p.nom.toLowerCase().includes('casque'))).toBe(true);
  });

  test('Scan code-barres retourne le bon produit', async () => {
    const res = await request(app).get('/api/produits/scan/1000001');
    expect(res.status).toBe(200);
    expect(res.body.code_barres).toBe('1000001');
  });

  test('Scan code-barres inconnu -> 404', async () => {
    const res = await request(app).get('/api/produits/scan/0000000');
    expect(res.status).toBe(404);
  });
});

describe('Produits (écriture, réservée admin)', () => {
  let createdId;

  test('Création produit sans token -> 401', async () => {
    const res = await request(app).post('/api/produits').send({ nom: 'X', prix: 10, stock: 5 });
    expect(res.status).toBe(401);
  });

  test('Création produit avec token caissier -> 403', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${caissierToken}`).send({ nom: 'X', prix: 10, stock: 5 });
    expect(res.status).toBe(403);
  });

  test('Création produit avec prix négatif -> 400', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'X', prix: -5, stock: 5 });
    expect(res.status).toBe(400);
  });

  test('Création produit avec prix texte (non numérique) -> 400', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'X', prix: 'gratuit', stock: 5 });
    expect(res.status).toBe(400);
  });

  test('Création produit avec stock texte (non numérique) -> 400', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'X', prix: 10, stock: 'beaucoup' });
    expect(res.status).toBe(400);
  });

  test('Création produit avec stock négatif -> 400', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'X', prix: 10, stock: -3 });
    expect(res.status).toBe(400);
  });

  test('Création produit sans nom -> 400', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ prix: 10, stock: 5 });
    expect(res.status).toBe(400);
  });

  test('Création produit avec catégorie inexistante -> 400, message clair (pas une erreur SQL brute)', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Categorie Invalide', prix: 10, stock: 5, categorie_id: 999999,
    });
    expect(res.status).toBe(400);
    expect(res.body.message).not.toMatch(/SQL|ER_NO_REFERENCED/i);
  });

  test('Création produit valide par admin -> 201', async () => {
    const res = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Jest', prix: 25.5, stock: 20, seuil_alerte: 5,
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    createdId = res.body.id;
  });

  test('Modification du produit créé -> 200', async () => {
    const res = await request(app).put(`/api/produits/${createdId}`).set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Jest Modifié', prix: 30,
    });
    expect(res.status).toBe(200);
    expect(res.body.nom).toBe('Produit Jest Modifié');
  });

  test('Désactivation (soft delete) du produit -> 200, invisible ensuite', async () => {
    const del = await request(app).delete(`/api/produits/${createdId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);

    const list = await request(app).get('/api/produits');
    expect(list.body.find((p) => p.id === createdId)).toBeUndefined();
  });
});

describe('Catégories', () => {
  let catId;

  test('Création catégorie par admin -> 201', async () => {
    const res = await request(app).post('/api/categories').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'Catégorie Jest', icon: 'Tag' });
    expect(res.status).toBe(201);
    catId = res.body.id;
  });

  test('Suppression bloquée si un produit utilise la catégorie -> 409', async () => {
    await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'Produit lié', prix: 5, stock: 1, categorie_id: catId });
    const res = await request(app).delete(`/api/categories/${catId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
  });
});

describe('Fournisseurs et réapprovisionnement (procédure stockée)', () => {
  let supplierId, productId;

  test('Création fournisseur -> 201', async () => {
    const res = await request(app).post('/api/fournisseurs').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'Fournisseur Jest' });
    expect(res.status).toBe(201);
    supplierId = res.body.id;
  });

  test('Réapprovisionnement via sp_reapprovisionner_stock augmente bien le stock', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Stock Jest', prix: 10, stock: 5, fournisseur_id: supplierId,
    });
    productId = create.body.id;

    const restock = await request(app).post(`/api/produits/${productId}/restock`).set('Authorization', `Bearer ${adminToken}`).send({ quantite: 15, motif: 'Test Jest' });
    expect(restock.status).toBe(200);
    expect(restock.body.stock).toBe(20);
  });

  test('Le mouvement de stock est bien tracé comme ENTREE', async () => {
    const [rows] = await pool.query('SELECT type_mouvement FROM mouvements_stock WHERE produit_id = ? ORDER BY id DESC LIMIT 1', [productId]);
    expect(rows[0].type_mouvement).toBe('ENTREE');
  });

  test('Suppression fournisseur utilisé -> 409', async () => {
    const res = await request(app).delete(`/api/fournisseurs/${supplierId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
  });
});

describe('Commandes / ventes', () => {
  test('Achat anonyme (WEB) réussi -> 201', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', client_nom: 'Anonyme Jest', mode_paiement: 'CARTE',
      articles: [{ id: 2, quantite: 1, prix: 89.5 }],
    });
    expect(res.status).toBe(201);
    expect(res.body.commandeId).toBeDefined();
  });

  test('Type de vente invalide -> 400', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'AUTRE_CHOSE', articles: [{ id: 2, quantite: 1, prix: 89.5 }],
    });
    expect(res.status).toBe(400);
  });

  test('Mode de paiement invalide -> 400', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', mode_paiement: 'BITCOIN', articles: [{ id: 2, quantite: 1, prix: 89.5 }],
    });
    expect(res.status).toBe(400);
  });

  test('Vente POS sans authentification -> 403', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'POS', articles: [{ id: 1, quantite: 1, prix: 129.99 }],
    });
    expect(res.status).toBe(403);
  });

  test('Vente POS par caissier authentifié -> 201', async () => {
    const res = await request(app).post('/api/commandes').set('Authorization', `Bearer ${caissierToken}`).send({
      type_vente: 'POS', mode_paiement: 'ESPECES', articles: [{ id: 1, quantite: 1, prix: 129.99 }],
    });
    expect(res.status).toBe(201);
  });

  test('Vente avec stock insuffisant -> 400, aucune commande partielle créée', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({ nom: 'Stock Faible Jest', prix: 10, stock: 2 });
    const produitId = create.body.id;

    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 999, prix: 10 }],
    });
    expect(res.status).toBe(400);

    const check = await request(app).get(`/api/produits/${produitId}`);
    expect(check.body.stock).toBe(2); // stock inchangé -> transaction bien annulée
  });

  test('Client connecté retrouve sa propre commande via /commandes/mine', async () => {
    await request(app).post('/api/commandes').set('Authorization', `Bearer ${clientToken}`).send({
      type_vente: 'WEB', mode_paiement: 'CARTE', articles: [{ id: 3, quantite: 1, prix: 74.99 }],
    });
    const res = await request(app).get('/api/commandes/mine').set('Authorization', `Bearer ${clientToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('Client ne peut pas voir la liste admin des commandes -> 403', async () => {
    const res = await request(app).get('/api/commandes').set('Authorization', `Bearer ${clientToken}`);
    expect(res.status).toBe(403);
  });

  test('Un client ne peut pas consulter la commande d\'un autre utilisateur -> 403', async () => {
    const mine = await request(app).get('/api/commandes/mine').set('Authorization', `Bearer ${clientToken}`);
    const orderId = mine.body[0].id;

    const asOther = await request(app).post('/api/auth/register').send({
      nom: 'Autre Client', email: `autre-${Date.now()}@test.com`, mot_de_passe: 'test123',
    });
    const res = await request(app).get(`/api/commandes/${orderId}`).set('Authorization', `Bearer ${asOther.body.token}`);
    expect(res.status).toBe(403);
  });
});

describe('Sécurité du prix (le serveur ne fait jamais confiance au prix du client)', () => {
  test('Prix falsifié à 0.01 -> le serveur utilise le vrai prix de la base, jamais 0.01', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Prix Test Jest', prix: 129.99, stock: 10,
    });
    const produitId = create.body.id;

    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB',
      articles: [{ id: produitId, quantite: 1, prix: 0.01 }], // prix falsifié dans le payload
    });
    expect(res.status).toBe(201);

    const detail = await request(app).get(`/api/commandes/${res.body.commandeId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(Number(detail.body.lignes[0].prix_unitaire)).toBe(129.99); // et non 0.01
    expect(Number(detail.body.total_ttc)).toBe(129.99);
  });

  test('Prix négatif envoyé par le client -> ignoré, prix réel utilisé', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Prix Negatif Jest', prix: 50, stock: 10,
    });
    const produitId = create.body.id;

    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 1, prix: -999 }],
    });
    expect(res.status).toBe(201);
    const detail = await request(app).get(`/api/commandes/${res.body.commandeId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(Number(detail.body.total_ttc)).toBe(50);
  });

  test('Prix absent du payload -> vente acceptée quand même, prix réel utilisé', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Sans Prix Jest', prix: 33.33, stock: 10,
    });
    const produitId = create.body.id;

    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 1 }],
    });
    expect(res.status).toBe(201);
    const detail = await request(app).get(`/api/commandes/${res.body.commandeId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(Number(detail.body.total_ttc)).toBe(33.33);
  });

  test('Produit inexistant -> 400, message clair', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: 999999, quantite: 1, prix: 10 }],
    });
    expect(res.status).toBe(400);
  });

  test('Quantité négative -> 400 avant même d\'atteindre la base', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: 1, quantite: -5, prix: 10 }],
    });
    expect(res.status).toBe(400);
  });

  test('Quantité décimale -> 400', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: 1, quantite: 1.5, prix: 10 }],
    });
    expect(res.status).toBe(400);
  });

  test('Quantité = 0 -> 400', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: 1, quantite: 0, prix: 10 }],
    });
    expect(res.status).toBe(400);
  });

  test('Produit désactivé -> vente refusée', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Inactif Jest', prix: 20, stock: 10,
    });
    const produitId = create.body.id;
    await request(app).delete(`/api/produits/${produitId}`).set('Authorization', `Bearer ${adminToken}`);

    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 1, prix: 20 }],
    });
    expect(res.status).toBe(400);
  });
});

describe('Idempotence des ventes (une vente = une seule opération métier)', () => {
  test('Même idempotency_key renvoyée deux fois -> une seule commande créée', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Idempotence Jest', prix: 15, stock: 10,
    });
    const produitId = create.body.id;
    const key = `TEST-IDEMPOTENCE-${Date.now()}`;

    const first = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 1, prix: 15 }], idempotency_key: key,
    });
    expect(first.status).toBe(201);

    const second = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: produitId, quantite: 1, prix: 15 }], idempotency_key: key,
    });
    expect(second.status).toBe(200);
    expect(second.body.alreadyProcessed).toBe(true);
    expect(second.body.commandeId).toBe(first.body.commandeId); // même commande, pas une nouvelle

    // Le stock n'a été décrémenté qu'une seule fois (10 -> 9, pas 8)
    const produit = await request(app).get(`/api/produits/${produitId}`);
    expect(produit.body.stock).toBe(9);
  });

  test('Requêtes concurrentes avec la même clé -> une seule commande créée (pas de doublon)', async () => {
    const create = await request(app).post('/api/produits').set('Authorization', `Bearer ${adminToken}`).send({
      nom: 'Produit Concurrence Jest', prix: 25, stock: 50,
    });
    const produitId = create.body.id;
    const key = `TEST-CONCURRENCE-${Date.now()}`;

    const payload = { type_vente: 'WEB', articles: [{ id: produitId, quantite: 1, prix: 25 }], idempotency_key: key };

    const [r1, r2, r3] = await Promise.all([
      request(app).post('/api/commandes').send(payload),
      request(app).post('/api/commandes').send(payload),
      request(app).post('/api/commandes').send(payload),
    ]);

    const statuses = [r1.status, r2.status, r3.status].sort();
    // Exactement une 201 (création) et deux réponses idempotentes (200)
    expect(statuses).toEqual([200, 200, 201]);

    const produit = await request(app).get(`/api/produits/${produitId}`);
    expect(produit.body.stock).toBe(49); // décrémenté une seule fois, pas trois
  });

  test('Sans idempotency_key -> comportement inchangé (compatibilité ascendante)', async () => {
    const res = await request(app).post('/api/commandes').send({
      type_vente: 'WEB', articles: [{ id: 2, quantite: 1, prix: 89.5 }],
    });
    expect(res.status).toBe(201);
  });
});

describe('Tableau de bord (vues SQL)', () => {
  test('GET /api/stats/dashboard retourne toutes les sections attendues', async () => {
    const res = await request(app).get('/api/stats/dashboard').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    ['ventesDuJour', 'ruptureStock', 'caParCategorie', 'topProduits', 'ventes7Jours', 'nb_produits', 'nb_clients']
      .forEach((key) => expect(res.body).toHaveProperty(key));
  });
});

describe('Encodage', () => {
  test('Les accents (UTF-8) sont correctement préservés', async () => {
    const res = await request(app).get('/api/categories');
    const electronique = res.body.find((c) => c.nom.includes('lectronique'));
    expect(electronique.nom).toBe('Électronique');
  });
});
