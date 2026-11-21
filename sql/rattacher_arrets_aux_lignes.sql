-- Rattache chaque arrêt aux lignes dont le tracé passe à moins de 400 m, dans l'ordre le long du tracé.
-- ST_DWithin (index GiST) trouve les arrêts proches du tracé ; ST_LineLocatePoint donne la position
-- de l'arrêt le long de la ligne (0 = début, 1 = fin), ce qui permet de les ordonner.
-- À relancer après tout import d'arrêts :
--   psql -U postgres -d smartbus -f sql/rattacher_arrets_aux_lignes.sql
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
