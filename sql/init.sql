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

-- Données de démonstration (coordonnées d'exemple : longitude, latitude -> à remplacer par votre ville)
INSERT INTO lignes (code, nom, trace) VALUES
 ('L1', 'Ligne 1 - Centre / Gare',
  ST_GeomFromText('LINESTRING(2.3400 48.8500, 2.3450 48.8530, 2.3500 48.8560, 2.3550 48.8590)', 4326));

INSERT INTO arrets (nom, position) VALUES
 ('Centre',     ST_SetSRID(ST_MakePoint(2.3400, 48.8500), 4326)::geography),
 ('Marche',     ST_SetSRID(ST_MakePoint(2.3450, 48.8530), 4326)::geography),
 ('Universite', ST_SetSRID(ST_MakePoint(2.3500, 48.8560), 4326)::geography),
 ('Gare',       ST_SetSRID(ST_MakePoint(2.3550, 48.8590), 4326)::geography);

INSERT INTO ligne_arrets (ligne_id, arret_id, sens, ordre) VALUES
 (1, 1, 1, 1), (1, 2, 1, 2), (1, 3, 1, 3), (1, 4, 1, 4);

INSERT INTO bus (immatriculation, ligne_id) VALUES ('BUS-001', 1), ('BUS-002', 1);
