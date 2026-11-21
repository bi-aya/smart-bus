package com.smartbus.repository;

import com.smartbus.model.BusPosition;
import com.smartbus.model.PositionBus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

/** Positions des bus : dernière position (une ligne par bus) et historique. */
@Repository
public class PositionRepository {

    private final JdbcTemplate jdbc;

    public PositionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Met à jour la dernière position du bus (upsert : insère ou remplace). */
    public void mettreAJourActuelle(PositionBus p) {
        String sql = """
                INSERT INTO bus_position_actuelle (bus_id, position, vitesse, course_id, maj_le)
                VALUES (?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?, ?, ?)
                ON CONFLICT (bus_id) DO UPDATE
                SET position  = EXCLUDED.position,
                    vitesse   = EXCLUDED.vitesse,
                    course_id = EXCLUDED.course_id,
                    maj_le    = EXCLUDED.maj_le
                """;
        jdbc.update(sql, p.busId(), p.lon(), p.lat(), p.vitesse(), p.courseId(), horodatage(p));
    }

    /** Ajoute la position à l'historique (sert plus tard à calculer la direction du bus). */
    public void ajouterHistorique(PositionBus p) {
        String sql = """
                INSERT INTO bus_position_historique (bus_id, position, horodatage)
                VALUES (?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)
                """;
        jdbc.update(sql, p.busId(), p.lon(), p.lat(), horodatage(p));
    }

    /** Dernières positions de tous les bus, avec leur état de fraîcheur (récente si moins de 30 s). */
    public List<BusPosition> dernieresPositions() {
        String sql = """
                SELECT b.id,
                       b.immatriculation,
                       l.code AS ligne,
                       ST_Y(p.position::geometry) AS lat,
                       ST_X(p.position::geometry) AS lon,
                       COALESCE(p.vitesse, 0) AS vitesse,
                       p.maj_le,
                       EXTRACT(EPOCH FROM (now() - p.maj_le))::bigint AS age_s,
                       CASE WHEN now() - p.maj_le < INTERVAL '30 seconds'
                            THEN 'recente' ELSE 'ancienne' END AS fraicheur
                FROM bus_position_actuelle p
                JOIN bus b    ON b.id = p.bus_id
                JOIN lignes l ON l.id = b.ligne_id
                ORDER BY b.id
                """;
        return jdbc.query(sql, (rs, i) -> new BusPosition(
                rs.getInt("id"),
                rs.getString("immatriculation"),
                rs.getString("ligne"),
                rs.getDouble("lat"),
                rs.getDouble("lon"),
                rs.getDouble("vitesse"),
                rs.getObject("maj_le", OffsetDateTime.class).toInstant(),
                rs.getLong("age_s"),
                rs.getString("fraicheur")));
    }

    private OffsetDateTime horodatage(PositionBus p) {
        return OffsetDateTime.ofInstant(p.timestamp(), ZoneOffset.UTC);
    }
}
