USE `ecommerce_pos_db`;
SET NAMES utf8mb4;

-- =====================================================================
--  COMPTES DE DÉMONSTRATION
--  admin@smartpos.com    / admin123
--  caissier@smartpos.com / caissier123
--  client@smartpos.com   / client123
-- =====================================================================
INSERT INTO `utilisateurs` (`nom`, `email`, `mot_de_passe`, `role`) VALUES
('Administrateur', 'admin@smartpos.com', '$2b$10$qggX3X7RFi.T8Y5y2fWbMOHL1mNIq6nDpChN09QiivDMDBdwksJ9q', 'admin'),
('Caissier Démo', 'caissier@smartpos.com', '$2b$10$i1rP6U42T8Hgw/SqvgvudO5TeHDZULzAZ67oKOWfS.aJuzE7Yucvm', 'caissier'),
('Client Démo', 'client@smartpos.com', '$2b$10$A.h.EUNkiYqcUVYCgvCRpO7JXefDXRFlkW5QKowee019x.J33AnE.', 'client');

-- =====================================================================
--  FOURNISSEURS
-- =====================================================================
INSERT INTO `fournisseurs` (`nom`, `telephone`, `email`, `adresse`) VALUES
('TechImport SARL', '+261 34 12 345 67', 'contact@techimport.mg', 'Antananarivo, Madagascar'),
('Global Electronics', '+261 33 98 765 43', 'sales@globalelec.com', 'Zone Industrielle, Antananarivo');

-- =====================================================================
--  CATÉGORIES
-- =====================================================================
INSERT INTO `categories` (`id`, `nom`, `icon`) VALUES
(1, 'Électronique', 'Smartphone'),
(2, 'Vêtements', 'Shirt'),
(3, 'Accessoires', 'Watch');

-- =====================================================================
--  PRODUITS (images hébergées localement dans /images/products)
-- =====================================================================
INSERT INTO `produits` (`id`, `nom`, `description`, `prix`, `prix_achat`, `stock`, `seuil_alerte`, `code_barres`, `categorie_id`, `fournisseur_id`, `image_url`) VALUES
(1, 'Casque Audio Sans Fil Pro', 'Casque audio haute fidélité avec réducteur de bruit actif et autonomie 30h.', 129.99, 75.00, 25, 8, '1000001', 1, 1, '/images/products/casque.svg'),
(2, 'Montre Connectée Sport', 'Suivi cardiaque, étanche 50m, écran AMOLED haute définition.', 89.50, 50.00, 40, 10, '1000002', 3, 2, '/images/products/montre.svg'),
(3, 'Clavier Mécanique RGB', 'Switches mécaniques silencieux, rétroéclairage RGB personnalisable.', 74.99, 42.00, 15, 5, '1000003', 1, 1, '/images/products/clavier.svg'),
(4, 'Sac à Dos Premium', 'Sac imperméable avec compartiment matelassé pour ordinateur 15 pouces.', 49.99, 25.00, 30, 8, '1000004', 3, 2, '/images/products/sac.svg'),
(5, 'Casque Audio Édition Studio', 'Version studio du casque phare, son neutre pour les professionnels.', 159.99, 95.00, 4, 5, '1000005', 1, 1, '/images/products/casque.svg');

-- =====================================================================
--  MOUVEMENTS DE STOCK INITIAUX (approvisionnement de départ)
-- =====================================================================
INSERT INTO `mouvements_stock` (`produit_id`, `type_mouvement`, `quantite`, `stock_avant`, `stock_apres`, `motif`) VALUES
(1, 'ENTREE', 25, 0, 25, 'Stock initial'),
(2, 'ENTREE', 40, 0, 40, 'Stock initial'),
(3, 'ENTREE', 15, 0, 15, 'Stock initial'),
(4, 'ENTREE', 30, 0, 30, 'Stock initial'),
(5, 'ENTREE', 4, 0, 4, 'Stock initial');

-- =====================================================================
--  QUELQUES VENTES DE DÉMONSTRATION (pour peupler le dashboard)
-- =====================================================================
SET @cmd1 = NULL;
CALL sp_enregistrer_vente('POS', 'Client Passage', 2, 'ESPECES', 2, 2, 89.50, 'SEED-CMD1', @cmd1);
CALL sp_enregistrer_vente('POS', 'Client Passage', 2, 'ESPECES', 4, 1, 49.99, 'SEED-CMD1', @cmd1);

SET @cmd2 = NULL;
CALL sp_enregistrer_vente('WEB', 'Jean Rakoto', 3, 'CARTE', 1, 1, 129.99, 'SEED-CMD2', @cmd2);

SET @cmd3 = NULL;
CALL sp_enregistrer_vente('WEB', 'Marie Rasoa', 3, 'MOBILE_MONEY', 3, 1, 74.99, 'SEED-CMD3', @cmd3);
CALL sp_enregistrer_vente('WEB', 'Marie Rasoa', 3, 'MOBILE_MONEY', 2, 1, 89.50, 'SEED-CMD3', @cmd3);
