
--faire un partitionnement physic par jour ds bus_position_historique 
-- Historique des positions partitionné PAR JOUR (bornes en UTC).
-- ATTENTION : supprime la table bus_position_historique existante.
DROP TABLE IF EXISTS bus_position_historique;

CREATE TABLE bus_position_historique (
    id          BIGSERIAL,
    bus_id      INT NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    position    GEOGRAPHY(Point, 4326) NOT NULL,
    horodatage  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (id, horodatage)          -- la clé de partition doit faire partie de la clé primaire
) PARTITION BY RANGE (horodatage);

-- Index créés sur la table mère : PostgreSQL les ajoute automatiquement à chaque partition
CREATE INDEX idx_hist_bus_temps ON bus_position_historique (bus_id, horodatage DESC);
CREATE INDEX idx_hist_position  ON bus_position_historique USING GIST (position);

-- Filet de sécurité : reçoit les lignes d'un jour sans partition
CREATE TABLE bus_position_historique_defaut PARTITION OF bus_position_historique DEFAULT;

-- Crée une partition par jour, pour 'nb' jours à partir de 'debut'. Sans effet si elle existe déjà.
CREATE OR REPLACE FUNCTION creer_partitions_jour(debut date, nb integer) RETURNS void AS $$
DECLARE
    j date;
BEGIN
    FOR i IN 0 .. nb - 1 LOOP
        j := debut + i;
        EXECUTE format(
            'CREATE TABLE IF NOT EXISTS %I PARTITION OF bus_position_historique FOR VALUES FROM (%L) TO (%L)',
            'bus_position_historique_' || to_char(j, 'YYYYMMDD'),
            j::text || ' 00:00:00+00',
            (j + 1)::text || ' 00:00:00+00');
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Supprime les partitions de jours antérieurs à 'limite' (DETACH + DROP : instantané)
CREATE OR REPLACE FUNCTION purger_partitions_avant(limite date) RETURNS void AS $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT c.relname
        FROM pg_inherits h
        JOIN pg_class c ON c.oid = h.inhrelid
        WHERE h.inhparent = 'bus_position_historique'::regclass
          AND c.relname ~ '^bus_position_historique_[0-9]{8}$'
    LOOP
        IF to_date(right(r.relname, 8), 'YYYYMMDD') < limite THEN
            EXECUTE format('ALTER TABLE bus_position_historique DETACH PARTITION %I', r.relname);
            EXECUTE format('DROP TABLE %I', r.relname);
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Partitions des 14 prochains jours (UTC)
SELECT creer_partitions_jour((now() AT TIME ZONE 'UTC')::date, 14);