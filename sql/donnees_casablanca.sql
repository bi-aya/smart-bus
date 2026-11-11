-- Remplace les données de démonstration par celles de Casablanca.
-- À lancer sur une base existante (les tables doivent déjà exister) :
--   psql -U postgres -d smartbus -f sql/donnees_casablanca.sql
-- ATTENTION : vide les tables de données (arrêts, lignes, bus, positions, suivis, notifications).

TRUNCATE notifications, suivis_arret, bus_position_historique, bus_position_actuelle,
         bus, ligne_arrets, arrets, lignes RESTART IDENTITY CASCADE;

-- ============================================================
-- Données de démonstration : Casablanca
-- Coordonnées en (longitude, latitude), WGS84 (SRID 4326).
-- Sources : gares Casa-Voyageurs, Casa-Port et Oasis = coordonnées publiées sur Wikipedia.
--           Autres lieux = positions approximatives (précision d'environ 100 à 300 m).
-- Ce sont des lieux repères de démonstration, pas les arrêts officiels.
-- ============================================================

INSERT INTO lignes (code, nom, trace) VALUES
 ('L1', 'Ligne 1 - Casa-Voyageurs / Mosquée Hassan II',
  ST_GeomFromText('LINESTRING(-7.590830 33.589556, -7.612700 33.594800, -7.618600 33.595300, -7.611875 33.599181, -7.632780 33.608060)', 4326));

INSERT INTO arrets (nom, position) VALUES
 ('Gare Casa-Voyageurs',     ST_SetSRID(ST_MakePoint(-7.590830, 33.589556), 4326)::geography),
 ('Marché Central',          ST_SetSRID(ST_MakePoint(-7.612700, 33.594800), 4326)::geography),
 ('Place des Nations Unies', ST_SetSRID(ST_MakePoint(-7.618600, 33.595300), 4326)::geography),
 ('Gare Casa-Port',          ST_SetSRID(ST_MakePoint(-7.611875, 33.599181), 4326)::geography),
 ('Mosquée Hassan II',       ST_SetSRID(ST_MakePoint(-7.632780, 33.608060), 4326)::geography),
 ('Gare Oasis',              ST_SetSRID(ST_MakePoint(-7.631389, 33.554444), 4326)::geography),
 ('Morocco Mall',            ST_SetSRID(ST_MakePoint(-7.701400, 33.576700), 4326)::geography);

-- Ordre des arrêts sur la ligne L1 (sens aller)
INSERT INTO ligne_arrets (ligne_id, arret_id, sens, ordre)
SELECT (SELECT id FROM lignes WHERE code = 'L1'), a.id, 1, v.ordre
FROM (VALUES
  ('Gare Casa-Voyageurs', 1),
  ('Marché Central', 2),
  ('Place des Nations Unies', 3),
  ('Gare Casa-Port', 4),
  ('Mosquée Hassan II', 5)
) AS v(nom, ordre)
JOIN arrets a ON a.nom = v.nom;

INSERT INTO bus (immatriculation, ligne_id)
SELECT v.immat, (SELECT id FROM lignes WHERE code = 'L1')
FROM (VALUES ('BUS-001'), ('BUS-002')) AS v(immat);
