package com.smartbus.repository;

import com.smartbus.model.PositionBus;
import com.smartbus.model.SuiviProche;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/** Suivis d'arrêts (table suivis_arret) et recherche des suivis concernés par un bus. */
@Repository
public class SuiviRepository {

    private final JdbcTemplate jdbc;

    public SuiviRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Suit un arrêt (ou met à jour le seuil si la session le suit déjà). Retourne l'identifiant du suivi. */
    public int creerOuMettreAJour(String sessionId, int arretId, int seuilM) {
        List<Integer> maj = jdbc.query(
                "UPDATE suivis_arret SET seuil_m = ? WHERE session_id = ? AND arret_id = ? AND actif RETURNING id",
                (rs, i) -> rs.getInt(1), seuilM, sessionId, arretId);
        if (!maj.isEmpty()) {
            return maj.get(0);
        }
        List<Integer> cree = jdbc.query(
                "INSERT INTO suivis_arret (session_id, arret_id, seuil_m) VALUES (?, ?, ?) RETURNING id",
                (rs, i) -> rs.getInt(1), sessionId, arretId, seuilM);
        return cree.get(0);
    }

    public void arreter(String sessionId, int arretId) {
        jdbc.update("UPDATE suivis_arret SET actif = FALSE WHERE session_id = ? AND arret_id = ?", sessionId, arretId);
    }

    /** Identifiants des arrêts actuellement suivis par une session. */
    public List<Integer> arretsSuivis(String sessionId) {
        return jdbc.query(
                "SELECT arret_id FROM suivis_arret WHERE session_id = ? AND actif ORDER BY arret_id",
                (rs, i) -> rs.getInt(1), sessionId);
    }

    /**
     * Suivis actifs dont l'arrêt est à portée du bus (ST_DWithin avec le seuil du suivi, index GiST),
     * et dont l'arrêt est desservi par la ligne du bus.
     * La distance précédente vient de bus_position_actuelle, qui contient encore l'ANCIENNE position
     * (on l'interroge avant de la mettre à jour). Elle sert à savoir si le bus se rapproche.
     */
    public List<SuiviProche> trouverProches(PositionBus p) {
        String sql = """
                SELECT s.id AS suivi_id,
                       s.session_id,
                       a.id AS arret_id,
                       a.nom AS arret_nom,
                       ST_Distance(a.position, pt.pt) AS distance_m,
                       ST_Distance(a.position, pa.position) AS distance_precedente_m
                FROM suivis_arret s
                JOIN arrets a ON a.id = s.arret_id
                JOIN bus b ON b.id = ?
                LEFT JOIN bus_position_actuelle pa ON pa.bus_id = b.id
                CROSS JOIN (SELECT ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography AS pt) pt
                WHERE s.actif
                  AND ST_DWithin(a.position, pt.pt, s.seuil_m)
                  AND EXISTS (SELECT 1 FROM ligne_arrets la
                              WHERE la.arret_id = a.id AND la.ligne_id = b.ligne_id)
                """;
        return jdbc.query(sql, (rs, i) -> {
            double precedente = rs.getDouble("distance_precedente_m");
            Double distancePrecedente = rs.wasNull() ? null : precedente;
            return new SuiviProche(
                    rs.getInt("suivi_id"),
                    rs.getString("session_id"),
                    rs.getInt("arret_id"),
                    rs.getString("arret_nom"),
                    rs.getDouble("distance_m"),
                    distancePrecedente);
        }, p.busId(), p.lon(), p.lat());
    }
}
