package com.smartbus.repository;

import com.smartbus.model.Arret;
import com.smartbus.model.ArretDetail;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Accès à la table "arrets" : ici, on écrit directement du SQL PostGIS. */
@Repository
public class ArretRepository {

    private final JdbcTemplate jdbc;

    public ArretRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Arrêts situés dans un rayon (en mètres) autour d'un point, triés par distance.
     * ST_DWithin utilise l'index GiST de arrets.position.
     * Attention : ST_MakePoint attend (longitude, latitude), dans cet ordre.
     */
    public List<Arret> trouverProches(double lat, double lon, double rayonM, int limite) {
        String sql = """
                SELECT a.id,
                       a.nom,
                       ST_Y(a.position::geometry) AS lat,
                       ST_X(a.position::geometry) AS lon,
                       ST_Distance(a.position, p.pt) AS distance_m,
                       (SELECT COALESCE(string_agg(DISTINCT l.code, ',' ORDER BY l.code), '')
                        FROM ligne_arrets la JOIN lignes l ON l.id = la.ligne_id
                        WHERE la.arret_id = a.id) AS lignes
                FROM arrets a,
                     (SELECT ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography AS pt) p
                WHERE ST_DWithin(a.position, p.pt, ?)
                ORDER BY distance_m
                LIMIT ?
                """;
        return jdbc.query(sql,
                (rs, i) -> new Arret(
                        rs.getInt("id"),
                        rs.getString("nom"),
                        rs.getDouble("lat"),
                        rs.getDouble("lon"),
                        rs.getDouble("distance_m"),
                        parserLignes(rs.getString("lignes"))),
                lon, lat, rayonM, limite);
    }

    /** Détail d'un arrêt avec les codes des lignes qui le desservent (par exemple "L1"). */
    public Optional<ArretDetail> trouverParId(int id) {
        String sql = """
                SELECT a.id,
                       a.nom,
                       ST_Y(a.position::geometry) AS lat,
                       ST_X(a.position::geometry) AS lon,
                       COALESCE(string_agg(DISTINCT l.code, ',' ORDER BY l.code), '') AS lignes
                FROM arrets a
                LEFT JOIN ligne_arrets la ON la.arret_id = a.id
                LEFT JOIN lignes l ON l.id = la.ligne_id
                WHERE a.id = ?
                GROUP BY a.id
                """;
        List<ArretDetail> resultat = jdbc.query(sql, (rs, i) -> {
            String codes = rs.getString("lignes");
            List<String> lignes = (codes == null || codes.isBlank()) ? List.of() : List.of(codes.split(","));
            return new ArretDetail(rs.getInt("id"), rs.getString("nom"),
                    rs.getDouble("lat"), rs.getDouble("lon"), lignes);
        }, id);
        return resultat.stream().findFirst();
    }

    /** Distance en mètres entre un point (lat, lon) et un arrêt ; vide si l'arrêt n'existe pas. */
    public Optional<Double> distanceVersArret(double lat, double lon, int id) {
        String sql = """
                SELECT ST_Distance(a.position, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) AS d
                FROM arrets a
                WHERE a.id = ?
                """;
        List<Double> resultat = jdbc.query(sql, (rs, i) -> rs.getDouble("d"), lon, lat, id);
        return resultat.stream().findFirst();
    }

    /** Transforme "L1,L5" en liste ["L1", "L5"] (liste vide si l'arrêt n'est desservi par aucune ligne). */
    private static List<String> parserLignes(String codes) {
        return (codes == null || codes.isBlank()) ? List.of() : List.of(codes.split(","));
    }
}
