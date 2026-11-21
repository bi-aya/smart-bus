package com.smartbus.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/** Notifications déjà envoyées : la contrainte UNIQUE (suivi, bus, passage) empêche les doublons. */
@Repository
public class NotificationRepository {

    private final JdbcTemplate jdbc;

    public NotificationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Retourne true si la notification est NOUVELLE pour ce passage (donc à envoyer),
     * false si elle a déjà été envoyée (ON CONFLICT DO NOTHING ne renvoie alors aucune ligne).
     */
    public boolean enregistrer(int suiviId, int busId, String courseId) {
        List<Long> ids = jdbc.query("""
                INSERT INTO notifications (suivi_id, bus_id, course_id)
                VALUES (?, ?, ?)
                ON CONFLICT (suivi_id, bus_id, course_id) DO NOTHING
                RETURNING id
                """, (rs, i) -> rs.getLong(1), suiviId, busId, courseId);
        return !ids.isEmpty();
    }
}
