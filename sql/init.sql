-- Schéma Smart Bus (exécuté automatiquement au premier démarrage de PostGIS)
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE lignes (
    id      SERIAL PRIMARY KEY,
    code    VARCHAR(10)  NOT NULL UNIQUE,
    nom     VARCHAR(100) NOT NULL,
    trace   GEOMETRY(LineString, 4326)
);

CREATE TABLE arrets (
    id        SERIAL PRIMARY KEY,
    nom       VARCHAR(120) NOT NULL,
    position  GEOGRAPHY(Point, 4326) NOT NULL
);

CREATE TABLE ligne_arrets (
    ligne_id  INT NOT NULL REFERENCES lignes(id) ON DELETE CASCADE,
    arret_id  INT NOT NULL REFERENCES arrets(id) ON DELETE CASCADE,
    sens      SMALLINT NOT NULL DEFAULT 1,
    ordre     INT NOT NULL,
    PRIMARY KEY (ligne_id, sens, ordre)
);

CREATE TABLE bus (
    id               SERIAL PRIMARY KEY,
    immatriculation  VARCHAR(20) NOT NULL UNIQUE,
    ligne_id         INT NOT NULL REFERENCES lignes(id)
);

CREATE TABLE bus_position_actuelle (
    bus_id    INT PRIMARY KEY REFERENCES bus(id) ON DELETE CASCADE,
    position  GEOGRAPHY(Point, 4326) NOT NULL,
    vitesse   REAL,
    course_id VARCHAR(60),
    maj_le    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bus_position_historique (
    id           BIGSERIAL PRIMARY KEY,
    bus_id       INT NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    position     GEOGRAPHY(Point, 4326) NOT NULL,
    horodatage   TIMESTAMPTZ NOT NULL
);

CREATE TABLE suivis_arret (
    id          SERIAL PRIMARY KEY,
    session_id  VARCHAR(64) NOT NULL,
    arret_id    INT NOT NULL REFERENCES arrets(id) ON DELETE CASCADE,
    ligne_id    INT REFERENCES lignes(id),
    seuil_m     INT NOT NULL DEFAULT 300,
    actif       BOOLEAN NOT NULL DEFAULT TRUE,
    cree_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    suivi_id   INT NOT NULL REFERENCES suivis_arret(id) ON DELETE CASCADE,
    bus_id     INT NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    course_id  VARCHAR(60) NOT NULL,
    envoye_le  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (suivi_id, bus_id, course_id)
);

-- Index spatiaux GiST
CREATE INDEX idx_arrets_position      ON arrets                USING GIST (position);
CREATE INDEX idx_bus_pos_act_position ON bus_position_actuelle USING GIST (position);
CREATE INDEX idx_lignes_trace         ON lignes                USING GIST (trace);

-- Index classiques
CREATE INDEX idx_hist_bus_temps ON bus_position_historique (bus_id, horodatage DESC);
CREATE INDEX idx_suivis_arret   ON suivis_arret (arret_id) WHERE actif;

-- ============================================================
-- Données de démonstration : Casablanca et Mohammedia
-- Coordonnées en (longitude, latitude), WGS84 (SRID 4326).
-- Fiables (Wikipedia) : gares Casa-Voyageurs, Casa-Port, Oasis, Mohammedia.
-- Les autres lieux sont approximatifs (100 à 500 m) : vérifiez-les sur la carte.
-- Ce sont des lieux repères de démonstration, pas les arrêts officiels du réseau.
-- Pour des arrêts réels : tools/importer-osm.mjs (OpenStreetMap).
-- ============================================================

INSERT INTO lignes (code, nom, trace) VALUES
 ('L1', 'Ligne 1 - Casa-Voyageurs / Mosquée Hassan II', ST_GeomFromText('LINESTRING(-7.590830 33.589556, -7.612700 33.594800, -7.618600 33.595300, -7.611875 33.599181, -7.632780 33.608060)', 4326)),
 ('L2', 'Ligne 2 - Gare Oasis / Place des Nations Unies', ST_GeomFromText('LINESTRING(-7.631508 33.554527, -7.634000 33.587000, -7.620000 33.589500, -7.618600 33.595300)', 4326)),
 ('L3', 'Ligne 3 - Mosquée Hassan II / Morocco Mall (Corniche)', ST_GeomFromText('LINESTRING(-7.632780 33.608060, -7.674000 33.593000, -7.701400 33.576700)', 4326)),
 ('L4', 'Ligne 4 - Mohammedia : Gare / FST / Plage', ST_GeomFromText('LINESTRING(-7.387620 33.695400, -7.355000 33.705000, -7.362000 33.715000)', 4326)),
 ('L5', 'Ligne 5 - Casa-Voyageurs / Mohammedia (express)', ST_GeomFromText('LINESTRING(-7.590830 33.589556, -7.535000 33.607000, -7.387620 33.695400)', 4326));

INSERT INTO arrets (nom, position) VALUES
 ('Gare Casa-Voyageurs', ST_SetSRID(ST_MakePoint(-7.590830, 33.589556), 4326)::geography),
 ('Marché Central', ST_SetSRID(ST_MakePoint(-7.612700, 33.594800), 4326)::geography),
 ('Place des Nations Unies', ST_SetSRID(ST_MakePoint(-7.618600, 33.595300), 4326)::geography),
 ('Gare Casa-Port', ST_SetSRID(ST_MakePoint(-7.611875, 33.599181), 4326)::geography),
 ('Mosquée Hassan II', ST_SetSRID(ST_MakePoint(-7.632780, 33.608060), 4326)::geography),
 ('Gare Oasis', ST_SetSRID(ST_MakePoint(-7.631508, 33.554527), 4326)::geography),
 ('Maârif - Twin Center', ST_SetSRID(ST_MakePoint(-7.634000, 33.587000), 4326)::geography),
 ('Parc de la Ligue Arabe', ST_SetSRID(ST_MakePoint(-7.620000, 33.589500), 4326)::geography),
 ('Corniche - Aïn Diab', ST_SetSRID(ST_MakePoint(-7.674000, 33.593000), 4326)::geography),
 ('Morocco Mall', ST_SetSRID(ST_MakePoint(-7.701400, 33.576700), 4326)::geography),
 ('Aïn Sebaâ', ST_SetSRID(ST_MakePoint(-7.535000, 33.607000), 4326)::geography),
 ('Gare Mohammedia', ST_SetSRID(ST_MakePoint(-7.387620, 33.695400), 4326)::geography),
 ('FST Mohammedia', ST_SetSRID(ST_MakePoint(-7.355000, 33.705000), 4326)::geography),
 ('Plage de Mohammedia', ST_SetSRID(ST_MakePoint(-7.362000, 33.715000), 4326)::geography);

-- Bus de démonstration (le simulateur les fait rouler sur leur ligne)
INSERT INTO bus (immatriculation, ligne_id)
SELECT v.immat, l.id
FROM (VALUES ('BUS-001', 'L1'), ('BUS-002', 'L1'), ('BUS-003', 'L2'), ('BUS-004', 'L3'), ('BUS-005', 'L4'), ('BUS-006', 'L4'), ('BUS-007', 'L5'), ('BUS-008', 'L5')) AS v(immat, code)
JOIN lignes l ON l.code = v.code;

-- Rattachement des arrêts aux lignes (par proximité du tracé)

DELETE FROM ligne_arrets;

INSERT INTO ligne_arrets (ligne_id, arret_id, sens, ordre)
SELECT t.ligne_id, t.arret_id, 1,
       ROW_NUMBER() OVER (PARTITION BY t.ligne_id ORDER BY t.pos)
FROM (
    SELECT l.id AS ligne_id,
           a.id AS arret_id,
           ST_LineLocatePoint(l.trace, a.position::geometry) AS pos
    FROM lignes l
    JOIN arrets a ON ST_DWithin(l.trace::geography, a.position, 400)
) t;
