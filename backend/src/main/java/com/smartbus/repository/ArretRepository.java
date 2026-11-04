package com.smartbus.repository;

import com.smartbus.model.Arret;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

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
                       ST_Distance(a.position, p.pt) AS distance_m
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
                        rs.getDouble("distance_m")),
                lon, lat, rayonM, limite);
    }
}
