# SmartPOS & E-Commerce

Application de gestion de point de vente couplée à une boutique en ligne, développée dans le cadre d'un projet académique.

**Stack :** React (Vite) + Tailwind CSS côté client, Node.js / Express côté serveur, MySQL / MariaDB pour la persistance.

## Aperçu visuel

> Les images ci-dessous sont des **maquettes fidèles au design réel** (mêmes couleurs, mêmes composants), générées pour illustrer ce README — pas des captures d'écran de l'application en fonctionnement.

**Boutique en ligne**

**Caisse (POS)**

**Tableau de bord Admin**

---

## ✨ Fonctionnalités

- **Boutique en ligne (E-Commerce)** : catalogue avec recherche, filtres avancés (prix, disponibilité, tri), panier persistant, checkout avec choix du mode de paiement.
- **Caisse (POS)** : scan de code-barres, panier de caisse, encaissement, ticket imprimable, **fonctionne hors ligne** (file d'attente locale synchronisée automatiquement au retour du réseau).
- **Administration** : tableau de bord (chiffre d'affaires, top produits, alertes de stock bas, graphiques), CRUD complet des produits, catégories et fournisseurs, ajustement de stock tracé, historique des commandes, liste des clients.
- **Factures PDF** téléchargeables (admin et client, sur leurs propres commandes).
- **Authentification par rôle** (JWT) : `client` (inscription libre, historique de commandes), `caissier` (accès Caisse), `admin` (accès complet).
- **Mode hors ligne (PWA)** : l'application est installable, les assets sont mis en cache, les ventes de caisse effectuées hors connexion sont synchronisées automatiquement.

## 🗄️ Base de données — points forts SQL

Le schéma (`backend/sql/schema.sql`) va au-delà d'un simple CRUD. Diagramme complet (MCD/MLD) disponible dans `docs/MCD.md`.

- **7 tables** normalisées : `utilisateurs`, `fournisseurs`, `categories`, `produits`, `commandes`, `lignes_commande`, `mouvements_stock`.
- **6 index** sur les colonnes de recherche fréquentes.
- **5 vues** prêtes à l'emploi pour le reporting (`vue_ventes_du_jour`, `vue_produits_rupture_stock`, `vue_ca_par_categorie`, `vue_top_produits`, `vue_ventes_7_jours`).
- **2 triggers** pour garantir l'intégrité des données lors de la suppression de produits vendus.
- **3 procédures stockées** transactionnelles, réellement appelées par l'application :
  - `sp_enregistrer_vente` : enregistre une vente de bout en bout (commande + ligne + décrément de stock + traçabilité), avec vérification du stock disponible.
  - `sp_ajuster_stock` : ajuste manuellement le stock (inventaire, casse, etc.) avec motif.
  - `sp_reapprovisionner_stock` : enregistre une réception de marchandise fournisseur depuis l'écran « Ajuster le stock » de l'administration.

- **Contraintes CHECK** pour garantir la cohérence des prix, stocks et quantités.

## 🧪 Tests automatisés

Le projet inclut une vraie suite de tests, pas seulement des vérifications manuelles.

- **Backend** (`backend/tests/api.test.js`, Jest + Supertest) — **32 tests** d'intégration contre une vraie base MySQL : authentification, permissions par rôle, transactions de vente, protections de suppression, procédures stockées et encodage UTF-8.

```bash
cd backend
npm test
```

- **Frontend** (`frontend/src/utils/offlineQueue.test.js`, Vitest + fake-indexeddb) — **5 tests** validant la logique de file d'attente hors ligne (mise en cache, synchronisation, résilience réseau) sans nécessiter de navigateur.

```bash
cd frontend
npm test
```

## 🚀 Installation

### Prérequis

- Node.js 18+
- MySQL 8+ ou MariaDB 10.5+
- WAMP, MAMP ou XAMPP peuvent être utilisés pour fournir le serveur MySQL/MariaDB.
- **Aucun accès à la commande `mysql` n'est nécessaire pour l'initialisation automatique de la base.**

### 1. Base de données

Aucun import manuel n'est nécessaire dans phpMyAdmin.

Après avoir configuré les identifiants de connexion à la base dans `.env`, il suffit de démarrer le backend :

```bash
cd backend
npm install
npm start
```

Au démarrage, l'application vérifie automatiquement si la base est déjà initialisée en recherchant la présence de la table `produits`.

#### Base déjà initialisée

Si la table `produits` existe :

```text
Base déjà initialisée
        ↓
Aucune modification
        ↓
Pas de schema.sql
Pas de seed.sql
        ↓
Les données existantes sont conservées
```

Les données éventuellement modifiées par le correcteur ne sont donc pas écrasées par les données de démonstration.

#### Base absente ou non initialisée

Si la table `produits` n'existe pas :

```text
Base absente / non initialisée
        ↓
schema.sql
        ↓
seed.sql
        ↓
Base prête
```

L'application crée alors automatiquement le schéma puis insère les données de démonstration.

> **Prérequis :** WAMP/MAMP/XAMPP doit être lancé et le serveur MySQL/MariaDB doit être actif.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Ajustez si nécessaire les paramètres `DB_HOST`, `DB_USER`, `DB_PASS` et `DB_NAME` dans `.env`.

Puis :

```bash
npm start
```

ou, pour le développement avec rechargement automatique :

```bash
npm run dev
```

Le serveur démarre sur :

```text
http://localhost:5000
```

### 3. Frontend

Dans un autre terminal :

```bash
cd frontend
npm install
npm run dev
```

L'application est accessible sur :

```text
http://localhost:5173
```

## 🔑 Comptes de démonstration

| Rôle     | Email                                                 | Mot de passe |
| -------- | ----------------------------------------------------- | ------------ |
| Admin    | [admin@smartpos.com](mailto:admin@smartpos.com)       | admin123     |
| Caissier | [caissier@smartpos.com](mailto:caissier@smartpos.com) | caissier123  |
| Client   | [client@smartpos.com](mailto:client@smartpos.com)     | client123    |

La boutique en ligne reste accessible **sans connexion**.

N'importe quel visiteur peut également créer son propre compte client via le bouton « Créer un compte » de la page de connexion.

## 📁 Structure du projet

```text
backend/
  sql/                    → schéma et données de démonstration
  tests/                  → suite de tests Jest + Supertest
  src/
    config/db.js          → pool de connexion MySQL
    middleware/auth.js    → authentification JWT et contrôle des rôles
    controllers/          → logique métier, dont génération PDF
    routes/               → définition des routes Express

frontend/
  src/
    api/client.js         → client HTTP centralisé (JWT auto-injecté)
    context/              → état global (authentification, paniers)
    components/admin/     → gestion produits/catégories/fournisseurs/commandes/clients
    pages/                → Boutique, Panier, Caisse, Admin, Connexion, Inscription, Mes commandes
    utils/offlineQueue.js → file d'attente IndexedDB pour les ventes hors ligne
    utils/offlineQueue.test.js → tests de la logique hors ligne

docs/
  MCD.md                  → diagramme entité-association + procédures stockées
  screenshots/            → maquettes d'aperçu visuel
```

## 🛠️ Choix techniques notables

- Le stock ne se modifie **jamais par une simple `UPDATE` applicative** : toute variation passe par une procédure stockée, garantissant que `mouvements_stock` reste une source de vérité fiable pour l'audit.
- Les entrées de stock via fournisseur (`sp_reapprovisionner_stock`) sont distinguées des ajustements manuels (`sp_ajuster_stock`) dans l'historique.
- Les ventes (web ou caisse) sont **atomiques** : si le stock est insuffisant sur un seul article, toute la transaction est annulée (`ROLLBACK`), aucune vente partielle n'est enregistrée.
- Le token JWT est vérifié côté serveur sur **toutes les routes de modification**. Le rôle affiché côté client n'a aucune valeur de sécurité en soi.
- Un client ne peut consulter que ses propres commandes.
- L'application utilise `React.lazy` pour découper le code en chunks : la bibliothèque de graphiques (`recharts`, environ 450 Ko) n'est téléchargée que lorsqu'un utilisateur accède réellement à l'espace Admin.
- Le bundle initial de la boutique reste sous 350 Ko.
- L'initialisation de la base de données est effectuée automatiquement au démarrage du backend, sans dépendre du binaire `mysql` installé sur le système.
