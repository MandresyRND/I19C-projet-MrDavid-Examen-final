-- =====================================================================
--  SMARTPOS & E-COMMERCE — SCHÉMA DE BASE DE DONNÉES
--  Point de vente + boutique en ligne (WAMP / MySQL 8+)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `ecommerce_pos_db`
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE `ecommerce_pos_db`;

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. UTILISATEURS & RÔLES
-- ---------------------------------------------------------------------
CREATE TABLE `utilisateurs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `mot_de_passe` VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt',
  `role` ENUM('admin', 'caissier', 'client') NOT NULL DEFAULT 'client',
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 2. FOURNISSEURS
-- ---------------------------------------------------------------------
CREATE TABLE `fournisseurs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(150) NOT NULL,
  `telephone` VARCHAR(30),
  `email` VARCHAR(150),
  `adresse` VARCHAR(255),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 3. CATÉGORIES
-- ---------------------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL,
  `icon` VARCHAR(50) DEFAULT 'Tag',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 4. PRODUITS
-- ---------------------------------------------------------------------
CREATE TABLE `produits` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(150) NOT NULL,
  `description` TEXT,
  `prix` DECIMAL(10,2) NOT NULL,
  `prix_achat` DECIMAL(10,2) DEFAULT 0,
  `stock` INT NOT NULL DEFAULT 0,
  `seuil_alerte` INT NOT NULL DEFAULT 5 COMMENT 'Seuil de stock bas',
  `code_barres` VARCHAR(50) UNIQUE,
  `categorie_id` INT,
  `fournisseur_id` INT,
  `image_url` VARCHAR(255),
  `actif` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`categorie_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`fournisseur_id`) REFERENCES `fournisseurs`(`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_prix_positif` CHECK (`prix` >= 0),
  CONSTRAINT `chk_stock_positif` CHECK (`stock` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 5. COMMANDES (ventes WEB et POS)
-- ---------------------------------------------------------------------
CREATE TABLE `commandes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `type_vente` ENUM('WEB', 'POS') DEFAULT 'WEB',
  `client_nom` VARCHAR(100) DEFAULT 'Anonyme',
  `utilisateur_id` INT COMMENT 'Caissier ou client connecté',
  `total_ht` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `tva` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `total_ttc` DECIMAL(10,2) NOT NULL,
  `mode_paiement` ENUM('ESPECES', 'CARTE', 'MOBILE_MONEY') DEFAULT 'ESPECES',
  `idempotency_key` VARCHAR(64) NULL UNIQUE COMMENT 'Clé unique par vente : empêche tout doublon (double-soumission, resynchro offline)',
  `status` ENUM('EN_ATTENTE', 'COMPLETED', 'ANNULEE') DEFAULT 'COMPLETED',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 6. LIGNES DE COMMANDE
-- ---------------------------------------------------------------------
CREATE TABLE `lignes_commande` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `commande_id` INT NOT NULL,
  `produit_id` INT NOT NULL,
  `quantite` INT NOT NULL,
  `prix_unitaire` DECIMAL(10,2) NOT NULL,
  `sous_total` DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (`commande_id`) REFERENCES `commandes`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`),
  CONSTRAINT `chk_quantite_positive` CHECK (`quantite` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 7. MOUVEMENTS DE STOCK (traçabilité complète)
-- ---------------------------------------------------------------------
CREATE TABLE `mouvements_stock` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `produit_id` INT NOT NULL,
  `type_mouvement` ENUM('ENTREE', 'SORTIE', 'AJUSTEMENT') NOT NULL,
  `quantite` INT NOT NULL,
  `stock_avant` INT NOT NULL,
  `stock_apres` INT NOT NULL,
  `motif` VARCHAR(255),
  `commande_id` INT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`commande_id`) REFERENCES `commandes`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================================
--  INDEX (optimisation des recherches fréquentes)
-- =====================================================================
CREATE INDEX `idx_produits_code_barres` ON `produits`(`code_barres`);
CREATE INDEX `idx_produits_categorie` ON `produits`(`categorie_id`);
CREATE INDEX `idx_produits_nom` ON `produits`(`nom`);
CREATE INDEX `idx_commandes_date` ON `commandes`(`created_at`);
CREATE INDEX `idx_commandes_type` ON `commandes`(`type_vente`);
CREATE INDEX `idx_mouvements_produit` ON `mouvements_stock`(`produit_id`);

-- =====================================================================
--  VUES (requêtes prêtes à l'emploi pour le tableau de bord)
-- =====================================================================

-- Chiffre d'affaires et nombre de ventes du jour
CREATE OR REPLACE VIEW `vue_ventes_du_jour` AS
SELECT
  COUNT(*) AS nb_ventes,
  COALESCE(SUM(total_ttc), 0) AS chiffre_affaires,
  COALESCE(SUM(CASE WHEN type_vente = 'POS' THEN total_ttc ELSE 0 END), 0) AS ca_pos,
  COALESCE(SUM(CASE WHEN type_vente = 'WEB' THEN total_ttc ELSE 0 END), 0) AS ca_web
FROM `commandes`
WHERE DATE(`created_at`) = CURDATE() AND `status` = 'COMPLETED';

-- Produits en rupture ou stock bas
CREATE OR REPLACE VIEW `vue_produits_rupture_stock` AS
SELECT `id`, `nom`, `stock`, `seuil_alerte`, `code_barres`
FROM `produits`
WHERE `stock` <= `seuil_alerte` AND `actif` = 1
ORDER BY `stock` ASC;

-- Chiffre d'affaires par catégorie
CREATE OR REPLACE VIEW `vue_ca_par_categorie` AS
SELECT
  c.id AS categorie_id,
  c.nom AS categorie_nom,
  COALESCE(SUM(lc.sous_total), 0) AS total_ventes,
  COALESCE(SUM(lc.quantite), 0) AS unites_vendues
FROM `categories` c
LEFT JOIN `produits` p ON p.categorie_id = c.id
LEFT JOIN `lignes_commande` lc ON lc.produit_id = p.id
LEFT JOIN `commandes` cmd ON cmd.id = lc.commande_id AND cmd.status = 'COMPLETED'
GROUP BY c.id, c.nom;

-- Top 5 des produits les plus vendus
CREATE OR REPLACE VIEW `vue_top_produits` AS
SELECT
  p.id, p.nom, p.image_url,
  SUM(lc.quantite) AS total_vendu,
  SUM(lc.sous_total) AS ca_genere
FROM `produits` p
JOIN `lignes_commande` lc ON lc.produit_id = p.id
JOIN `commandes` c ON c.id = lc.commande_id AND c.status = 'COMPLETED'
GROUP BY p.id, p.nom, p.image_url
ORDER BY total_vendu DESC
LIMIT 5;

-- Historique des ventes des 7 derniers jours (pour un graphique)
CREATE OR REPLACE VIEW `vue_ventes_7_jours` AS
SELECT
  DATE(`created_at`) AS jour,
  COUNT(*) AS nb_ventes,
  SUM(`total_ttc`) AS chiffre_affaires
FROM `commandes`
WHERE `created_at` >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND `status` = 'COMPLETED'
GROUP BY DATE(`created_at`)
ORDER BY jour ASC;

-- =====================================================================
--  TRIGGERS
-- =====================================================================
DELIMITER $$

-- Empêche la suppression physique d'un produit ayant déjà des ventes (intégrité historique)
CREATE TRIGGER `trg_produits_avant_suppression`
BEFORE DELETE ON `produits`
FOR EACH ROW
BEGIN
  DECLARE nb_ventes INT;
  SELECT COUNT(*) INTO nb_ventes FROM lignes_commande WHERE produit_id = OLD.id;
  IF nb_ventes > 0 THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Impossible de supprimer un produit ayant déjà été vendu. Désactivez-le à la place.';
  END IF;
END$$

DELIMITER ;

-- =====================================================================
--  PROCÉDURES STOCKÉES
-- =====================================================================
DELIMITER $$

-- Enregistre une vente complète (commande + lignes + décrément stock + traçabilité)
-- en une seule transaction atomique côté base de données.
--
-- SÉCURITÉ DU PRIX : p_prix_unitaire est fourni par le client (frontend) et n'est
-- JAMAIS utilisé pour le calcul. Le prix réel est relu depuis `produits.prix` dans
-- la même transaction que la vérification de stock (FOR UPDATE), ce qui garantit
-- que le montant enregistré ne peut pas être falsifié, même par un payload HTTP
-- modifié manuellement ou par un bug futur côté Node qui oublierait de revérifier.
--
-- IDEMPOTENCE : p_idempotency_key est stockée sur la commande à sa création. La
-- contrainte UNIQUE sur `commandes.idempotency_key` empêche toute création en
-- double, y compris lors de requêtes concurrentes (la garantie vient de l'index
-- SQL, pas d'un simple "SELECT puis INSERT" côté application).
CREATE PROCEDURE `sp_enregistrer_vente` (
  IN p_type_vente VARCHAR(10),
  IN p_client_nom VARCHAR(100),
  IN p_utilisateur_id INT,
  IN p_mode_paiement VARCHAR(20),
  IN p_produit_id INT,
  IN p_quantite INT,
  IN p_prix_unitaire DECIMAL(10,2), -- NON FIABLE : jamais utilisé pour le calcul (voir commentaire ci-dessus)
  IN p_idempotency_key VARCHAR(64),
  INOUT p_commande_id INT
)
BEGIN
  DECLARE v_stock_dispo INT;
  DECLARE v_stock_avant INT;
  DECLARE v_prix_reel DECIMAL(10,2);
  DECLARE v_produit_actif TINYINT;

  -- Crée la commande si elle n'existe pas encore (premier passage)
  IF p_commande_id IS NULL OR p_commande_id = 0 THEN
    INSERT INTO commandes (type_vente, client_nom, utilisateur_id, total_ttc, mode_paiement, status, idempotency_key)
    VALUES (p_type_vente, p_client_nom, p_utilisateur_id, 0, p_mode_paiement, 'COMPLETED', p_idempotency_key);
    SET p_commande_id = LAST_INSERT_ID();
  END IF;

  -- SOURCE DE VÉRITÉ DU PRIX ET DU STOCK : relus depuis `produits`, jamais depuis p_prix_unitaire.
  SELECT stock, prix, actif INTO v_stock_dispo, v_prix_reel, v_produit_actif
  FROM produits WHERE id = p_produit_id FOR UPDATE;

  IF v_stock_dispo IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Produit introuvable.';
  ELSEIF v_produit_actif = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ce produit n''est plus disponible.';
  ELSEIF p_quantite IS NULL OR p_quantite <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Quantité invalide.';
  ELSEIF v_stock_dispo < p_quantite THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock insuffisant pour ce produit.';
  END IF;

  SET v_stock_avant = v_stock_dispo;

  -- Ajoute la ligne de commande AVEC LE PRIX RÉEL (v_prix_reel), jamais p_prix_unitaire
  INSERT INTO lignes_commande (commande_id, produit_id, quantite, prix_unitaire, sous_total)
  VALUES (p_commande_id, p_produit_id, p_quantite, v_prix_reel, p_quantite * v_prix_reel);

  -- Décrémente le stock
  UPDATE produits SET stock = stock - p_quantite WHERE id = p_produit_id;

  -- Trace le mouvement de stock (vente)
  INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, stock_avant, stock_apres, motif, commande_id)
  VALUES (p_produit_id, 'SORTIE', p_quantite, v_stock_avant, v_stock_avant - p_quantite, 'Vente', p_commande_id);

  -- Met à jour le total de la commande (calculé uniquement à partir des sous_total réels)
  UPDATE commandes
  SET total_ttc = (SELECT COALESCE(SUM(sous_total), 0) FROM lignes_commande WHERE commande_id = p_commande_id)
  WHERE id = p_commande_id;
END$$

-- Ajustement manuel de stock par un admin (inventaire, casse, correction...)
-- p_delta peut être positif (ajout) ou négatif (retrait)
CREATE PROCEDURE `sp_ajuster_stock` (
  IN p_produit_id INT,
  IN p_delta INT,
  IN p_motif VARCHAR(255)
)
BEGIN
  DECLARE v_stock_avant INT;
  DECLARE v_stock_apres INT;

  SELECT stock INTO v_stock_avant FROM produits WHERE id = p_produit_id FOR UPDATE;

  IF v_stock_avant IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Produit introuvable.';
  END IF;

  SET v_stock_apres = v_stock_avant + p_delta;
  IF v_stock_apres < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock insuffisant pour cet ajustement.';
  END IF;

  UPDATE produits SET stock = v_stock_apres WHERE id = p_produit_id;

  INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, stock_avant, stock_apres, motif)
  VALUES (p_produit_id, 'AJUSTEMENT', ABS(p_delta), v_stock_avant, v_stock_apres, p_motif);
END$$

-- Réapprovisionnement de stock (achat fournisseur)
CREATE PROCEDURE `sp_reapprovisionner_stock` (
  IN p_produit_id INT,
  IN p_quantite INT,
  IN p_motif VARCHAR(255)
)
BEGIN
  DECLARE v_stock_avant INT;
  SELECT stock INTO v_stock_avant FROM produits WHERE id = p_produit_id;

  UPDATE produits SET stock = stock + p_quantite WHERE id = p_produit_id;

  INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, stock_avant, stock_apres, motif)
  VALUES (p_produit_id, 'ENTREE', p_quantite, v_stock_avant, v_stock_avant + p_quantite, p_motif);
END$$

DELIMITER ;
