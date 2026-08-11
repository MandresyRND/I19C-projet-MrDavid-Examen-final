# Modèle de données — SmartPOS & E-Commerce

Ce diagramme reflète exactement le schéma défini dans `backend/sql/schema.sql`. Il est au format [Mermaid](https://mermaid.js.org/), rendu automatiquement sur GitHub, GitLab, et dans VS Code avec l'extension "Markdown Preview Mermaid Support".

```mermaid
erDiagram
    UTILISATEURS ||--o{ COMMANDES : "passe"
    CATEGORIES ||--o{ PRODUITS : "classe"
    FOURNISSEURS ||--o{ PRODUITS : "fournit"
    PRODUITS ||--o{ LIGNES_COMMANDE : "concerne"
    COMMANDES ||--|{ LIGNES_COMMANDE : "contient"
    PRODUITS ||--o{ MOUVEMENTS_STOCK : "historise"
    COMMANDES ||--o{ MOUVEMENTS_STOCK : "génère"

    UTILISATEURS {
        int id PK
        varchar nom
        varchar email UK
        varchar mot_de_passe "hash bcrypt"
        enum role "admin | caissier | client"
        tinyint actif
        timestamp created_at
    }

    FOURNISSEURS {
        int id PK
        varchar nom
        varchar telephone
        varchar email
        varchar adresse
        timestamp created_at
    }

    CATEGORIES {
        int id PK
        varchar nom
        varchar icon
        timestamp created_at
    }

    PRODUITS {
        int id PK
        varchar nom
        text description
        decimal prix
        decimal prix_achat
        int stock
        int seuil_alerte
        varchar code_barres UK
        int categorie_id FK
        int fournisseur_id FK
        varchar image_url
        tinyint actif
        timestamp created_at
        timestamp updated_at
    }

    COMMANDES {
        int id PK
        enum type_vente "WEB | POS"
        varchar client_nom
        int utilisateur_id FK
        decimal total_ht
        decimal tva
        decimal total_ttc
        enum mode_paiement
        enum status
        timestamp created_at
    }

    LIGNES_COMMANDE {
        int id PK
        int commande_id FK
        int produit_id FK
        int quantite
        decimal prix_unitaire
        decimal sous_total
    }

    MOUVEMENTS_STOCK {
        int id PK
        int produit_id FK
        enum type_mouvement "ENTREE | SORTIE | AJUSTEMENT"
        int quantite
        int stock_avant
        int stock_apres
        varchar motif
        int commande_id FK
        timestamp created_at
    }
```

## Logique métier encapsulée en base (procédures stockées)

```mermaid
flowchart TD
    A["Vente (Web ou POS)"] --> B["sp_enregistrer_vente"]
    B --> C{"Stock suffisant ?"}
    C -->|Non| D["SIGNAL erreur 45000 → ROLLBACK complet"]
    C -->|Oui| E["INSERT commande + ligne_commande"]
    E --> F["UPDATE produits.stock"]
    F --> G["INSERT mouvements_stock (SORTIE)"]
    G --> H["UPDATE commandes.total_ttc"]

    I["Réception fournisseur"] --> J["sp_reapprovisionner_stock"]
    J --> K["UPDATE produits.stock (+)"]
    K --> L["INSERT mouvements_stock (ENTREE)"]

    M["Ajustement admin (casse, inventaire)"] --> N["sp_ajuster_stock"]
    N --> O{"Stock résultant négatif ?"}
    O -->|Oui| P["SIGNAL erreur 45000"]
    O -->|Non| Q["UPDATE produits.stock"]
    Q --> R["INSERT mouvements_stock (AJUSTEMENT)"]
```

## Vues SQL (reporting)

| Vue | Usage |
|---|---|
| `vue_ventes_du_jour` | CA et nombre de ventes du jour (dashboard) |
| `vue_produits_rupture_stock` | Produits sous leur seuil d'alerte |
| `vue_ca_par_categorie` | Répartition du CA par catégorie (graphique camembert) |
| `vue_top_produits` | Top 5 des produits les plus vendus |
| `vue_ventes_7_jours` | Historique des ventes sur 7 jours (graphique en barres) |
