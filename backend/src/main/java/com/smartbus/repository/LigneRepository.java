package com.smartbus.repository;

import com.smartbus.model.BusInfo;
import com.smartbus.model.LigneInfo;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;

/** Lecture des lignes et des bus (utilisée par le simulateur). */
@Repository
public class LigneRepository {

    private final JdbcTemplate jdbc;

    public LigneRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Points du tracé d'une ligne, dans l'ordre : chaque élément est {latitude, longitude}. */
    public List<double[]> chargerTrace(String codeLigne) {
        String sql = """
                SELECT ST_Y(dp.geom) AS lat, ST_X(dp.geom) AS lon
                FROM lignes l, LATERAL ST_DumpPoints(l.trace) AS dp
                WHERE l.code = ?
                ORDER BY dp.path[1]
                """;
        return jdbc.query(sql,
                (rs, i) -> new double[]{rs.getDouble("lat"), rs.getDouble("lon")},
                codeLigne);
    }

    public List<BusInfo> listerBus() {
        String sql = """
                SELECT b.id, b.immatriculation, l.code AS ligne_code
                FROM bus b
                JOIN lignes l ON l.id = b.ligne_id
                ORDER BY b.id
                """;
        return jdbc.query(sql, (rs, i) -> new BusInfo(
                rs.getInt("id"),
                rs.getString("immatriculation"),
                rs.getString("ligne_code")));
    }

    /** Toutes les lignes avec leur tracé (pour les dessiner sur la carte). */
    public List<LigneInfo> listerLignes() {
        List<String[]> bases = jdbc.query("SELECT code, nom FROM lignes ORDER BY code",
                (rs, i) -> new String[]{rs.getString("code"), rs.getString("nom")});
        List<LigneInfo> resultat = new ArrayList<>();
        for (String[] b : bases) {
            resultat.add(new LigneInfo(b[0], b[1], chargerTrace(b[0])));
        }
        return resultat;
    }
}
