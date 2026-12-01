-- ============================================================================
-- BENCHMARK DE L'INDEX GiST (PostGIS) : avec et sans index
-- ----------------------------------------------------------------------------
-- Ce script utilise sa PROPRE table (arrets_bench) : il ne touche pas aux données de l'application.
-- Dans pgAdmin : Query Tool ouvert sur la base smartbus. Exécutez le script ÉTAPE PAR ÉTAPE :
-- sélectionnez les lignes d'une étape avec la souris, puis appuyez sur F5 (sans sélection, F5 lance
-- tout le fichier et vous ne verrez que le dernier résultat).
-- Les résultats des EXPLAIN apparaissent dans l'onglet "Data Output" (colonne QUERY PLAN) ;
-- les durées moyennes (RAISE NOTICE) dans l'onglet "Messages".
-- Point de recherche : Place des Nations Unies (longitude -7.6186, latitude 33.5953).
-- ============================================================================


-- ÉTAPE 1 : créer la table de test et la remplir de points aléatoires (zone Casablanca + Mohammedia)
-- Pour changer la taille : modifiez 200000 (essayez 10000, 50000, 200000, 1000000).
DROP TABLE IF EXISTS arrets_bench;
CREATE TABLE arrets_bench (
    id        SERIAL PRIMARY KEY,
    nom       TEXT,
    position  GEOGRAPHY(Point, 4326) NOT NULL
);

SELECT setseed(0.42);   -- mêmes points à chaque exécution (résultats reproductibles)
INSERT INTO arrets_bench (nom, position)
SELECT 'Arret test ' || g,
       ST_SetSRID(ST_MakePoint(-7.75 + random() * 0.50, 33.50 + random() * 0.26), 4326)::geography
FROM generate_series(1, 200000) AS g;

ANALYZE arrets_bench;
SELECT count(*) AS nombre_de_points FROM arrets_bench;


-- ÉTAPE 2 : s'assurer qu'il n'y a PAS d'index spatial
DROP INDEX IF EXISTS idx_bench_position;


-- ÉTAPE 3 : plan d'exécution SANS index, recherche des points dans un rayon de 500 m
-- À regarder : "Seq Scan" (lecture de toute la table), "Rows Removed by Filter", "Execution Time".
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM arrets_bench
WHERE ST_DWithin(position, ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography, 500);


-- ÉTAPE 4 : durée moyenne SANS index (20 exécutions)
DO $$
DECLARE t0 timestamptz; i int;
BEGIN
    t0 := clock_timestamp();
    FOR i IN 1..20 LOOP
        PERFORM count(*) FROM arrets_bench
        WHERE ST_DWithin(position, ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography, 500);
    END LOOP;
    RAISE NOTICE 'SANS index, rayon 500 m : % ms en moyenne',
        round((extract(epoch FROM clock_timestamp() - t0) * 1000 / 20)::numeric, 2);
END $$;


-- ÉTAPE 5 : plus proches voisins SANS index (les 10 points les plus proches)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM arrets_bench
ORDER BY position <-> ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography
LIMIT 10;


-- ÉTAPE 6 : CRÉER L'INDEX GiST
CREATE INDEX idx_bench_position ON arrets_bench USING GIST (position);
ANALYZE arrets_bench;


-- ÉTAPE 7 : plan d'exécution AVEC index (même requête qu'à l'étape 3)
-- À regarder : "Index Scan" ou "Bitmap Index Scan on idx_bench_position", et "Execution Time" bien plus faible.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM arrets_bench
WHERE ST_DWithin(position, ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography, 500);


-- ÉTAPE 8 : durée moyenne AVEC index (20 exécutions)
DO $$
DECLARE t0 timestamptz; i int;
BEGIN
    t0 := clock_timestamp();
    FOR i IN 1..20 LOOP
        PERFORM count(*) FROM arrets_bench
        WHERE ST_DWithin(position, ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography, 500);
    END LOOP;
    RAISE NOTICE 'AVEC index, rayon 500 m : % ms en moyenne',
        round((extract(epoch FROM clock_timestamp() - t0) * 1000 / 20)::numeric, 2);
END $$;


-- ÉTAPE 9 : plus proches voisins AVEC index (même requête qu'à l'étape 5)
-- À regarder : "Index Scan using idx_bench_position" avec un "Order By" sur la distance.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM arrets_bench
ORDER BY position <-> ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography
LIMIT 10;


-- ÉTAPE 10 : le piège. ST_Distance(...) < 500 NE PEUT PAS utiliser l'index, alors que ST_DWithin le peut.
-- L'index est présent, pourtant le plan montre un "Seq Scan" : c'est la raison pour laquelle le projet
-- utilise ST_DWithin pour chercher les arrêts proches.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM arrets_bench
WHERE ST_Distance(position, ST_SetSRID(ST_MakePoint(-7.6186, 33.5953), 4326)::geography) < 500;


-- ÉTAPE 11 : taille de l'index et de la table (coût de l'index en espace disque)
SELECT pg_size_pretty(pg_relation_size('arrets_bench'))     AS taille_table,
       pg_size_pretty(pg_relation_size('idx_bench_position')) AS taille_index_gist;


-- ÉTAPE 12 (facultatif) : nettoyage
-- DROP TABLE arrets_bench;
