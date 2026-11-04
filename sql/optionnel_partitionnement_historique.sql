-- OPTIONNEL : partitionnement de l'historique des positions par mois.
-- Ce fichier N'EST PAS exécuté automatiquement par Docker.
-- À lancer à la main, une seule fois, quand l'historique est encore vide :
--   docker exec -i smartbus-postgis psql -U smartbus -d smartbus < sql/optionnel_partitionnement_historique.sql
--
-- Pourquoi : l'historique grossit sans arrêt (un point toutes les 2 s par bus).
--  - les requêtes sur une période ne lisent que les partitions concernées ("partition pruning")
--  - supprimer les vieilles données = supprimer une partition entière (instantané, sans VACUUM)

DROP TABLE IF EXISTS bus_position_historique;

CREATE TABLE bus_position_historique (
    id          BIGSERIAL,
    bus_id      INT NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    position    GEOGRAPHY(Point, 4326) NOT NULL,
    horodatage  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (id, horodatage)          -- la clé de partition doit faire partie de la clé primaire
) PARTITION BY RANGE (horodatage);

-- Une partition par mois (à créer à l'avance ; ajouter les mois suivants quand nécessaire)
CREATE TABLE bus_position_historique_2026_11 PARTITION OF bus_position_historique
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE bus_position_historique_2026_12 PARTITION OF bus_position_historique
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

-- Filet de sécurité : reçoit les lignes qui ne correspondent à aucun mois créé
CREATE TABLE bus_position_historique_defaut PARTITION OF bus_position_historique DEFAULT;

-- Les index créés sur la table mère sont créés automatiquement sur chaque partition
CREATE INDEX idx_hist_bus_temps ON bus_position_historique (bus_id, horodatage DESC);
CREATE INDEX idx_hist_position  ON bus_position_historique USING GIST (position);

-- Purger un vieux mois :
--   ALTER TABLE bus_position_historique DETACH PARTITION bus_position_historique_2026_11;
--   DROP TABLE bus_position_historique_2026_11;

-- Voir le "partition pruning" en action (une seule partition doit apparaître dans le plan) :
--   EXPLAIN SELECT * FROM bus_position_historique
--   WHERE horodatage >= '2026-11-10' AND horodatage < '2026-11-11';
