-- =====================================================================
--  MIGRATION 001 — Sécurisation du prix + idempotence des ventes
-- =====================================================================
--
--  À exécuter sur une base ecommerce_pos_db déjà créée par schema.sql.
--  Ne supprime aucune donnée, ne modifie aucune colonne existante.
--
--  1) Ajoute une colonne `idempotency_key` (nullable, UNIQUE) sur `commandes`.
--     - NULL autorisé (les commandes existantes ne sont pas affectées ;
--       MySQL/MariaDB autorise plusieurs NULL dans un index UNIQUE).
--     - UNIQUE garantit qu'une même clé ne peut jamais créer deux commandes,
--       y compris en cas de requêtes concurrentes (la garantie vient de
--       l'index, pas d'un simple "SELECT puis INSERT" côté application).
--
--  2) Recrée `sp_enregistrer_vente` (DROP + CREATE, ALTER PROCEDURE
--     n'existe pas en MySQL) pour :
--     - accepter la clé d'idempotence en paramètre et la stocker à la
--       création de la commande ;
--     - ne plus jamais utiliser p_prix_unitaire (fourni par le client,
--       non fiable) pour le calcul : le prix réel est relu depuis
--       `produits.prix` dans la même transaction que la vérification de
--       stock (FOR UPDATE), donc la source de vérité est garantie même si
--       un bug futur dans le code Node oublie de la revérifier lui-même.
--     - rejeter explicitement un produit inactif ou une quantité invalide.
--
-- =====================================================================

USE `ecommerce_pos_db`;

-- ---------------------------------------------------------------------
-- 1. Colonne d'idempotence
-- ---------------------------------------------------------------------
ALTER TABLE `commandes`
  ADD COLUMN `idempotency_key` VARCHAR(64) NULL UNIQUE AFTER `mode_paiement`;

-- ---------------------------------------------------------------------
-- 2. Procédure stockée sécurisée
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS `sp_enregistrer_vente`;

DELIMITER $$

CREATE PROCEDURE `sp_enregistrer_vente` (
  IN p_type_vente VARCHAR(10),
  IN p_client_nom VARCHAR(100),
  IN p_utilisateur_id INT,
  IN p_mode_paiement VARCHAR(20),
  IN p_produit_id INT,
  IN p_quantite INT,
  IN p_prix_unitaire DECIMAL(10,2), -- NON FIABLE (fourni par le client) : jamais utilisé pour le calcul, conservé pour compatibilité de signature.
  IN p_idempotency_key VARCHAR(64),
  INOUT p_commande_id INT
)
BEGIN
  DECLARE v_stock_dispo INT;
  DECLARE v_stock_avant INT;
  DECLARE v_prix_reel DECIMAL(10,2);
  DECLARE v_produit_actif TINYINT;

  -- Crée la commande si elle n'existe pas encore (premier passage de la boucle d'articles)
  IF p_commande_id IS NULL OR p_commande_id = 0 THEN
    INSERT INTO commandes (type_vente, client_nom, utilisateur_id, total_ttc, mode_paiement, status, idempotency_key)
    VALUES (p_type_vente, p_client_nom, p_utilisateur_id, 0, p_mode_paiement, 'COMPLETED', p_idempotency_key);
    SET p_commande_id = LAST_INSERT_ID();
  END IF;

  -- SOURCE DE VÉRITÉ DU PRIX ET DU STOCK : relus depuis `produits` dans la
  -- même transaction (FOR UPDATE), jamais depuis p_prix_unitaire.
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

DELIMITER ;
