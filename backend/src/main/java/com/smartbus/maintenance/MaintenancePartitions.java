package com.smartbus.maintenance;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneOffset;

/**
 * Maintenance de la base Smart Bus :
 *  - au démarrage et chaque nuit : crée les partitions des prochains jours de l'historique ;
 *  - chaque nuit : supprime les partitions plus anciennes que la durée de conservation ;
 *  - chaque nuit : réorganise la table arrets (CLUSTER) selon idx_arrets_position puis recalcule ses statistiques.
 */
@Component
public class MaintenancePartitions {

    private static final Logger log = LoggerFactory.getLogger(MaintenancePartitions.class);
    private static final int JOURS_A_VENIR = 2;
    private static final int JOURS_CONSERVES = 90;

    private final JdbcTemplate jdbc;

    public MaintenancePartitions(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Au démarrage, avant les premières insertions du simulateur. */
    @EventListener(ApplicationReadyEvent.class)
    public void auDemarrage() {
        creerPartitions();
    }

    /** Chaque jour à 00h05 UTC : partitions futures et purge des anciennes. */
    @Scheduled(cron = "0 5 0 * * *", zone = "UTC")
    public void chaqueNuit() {
        creerPartitions();
        LocalDate limite = LocalDate.now(ZoneOffset.UTC).minusDays(JOURS_CONSERVES);
        try {
            jdbc.execute("SELECT purger_partitions_avant('" + limite + "'::date)");
            log.info("Partitions antérieures au {} purgées", limite);
        } catch (Exception e) {
            log.warn("Purge des partitions impossible : {}", e.getMessage());
        }
    }

  
    @Scheduled(cron = "0 0 0 * * *", zone = "UTC")
    public void clusteringArrets() {
        try {
            jdbc.execute("CLUSTER arrets USING idx_arrets_position");
            jdbc.execute("ANALYZE arrets");
            log.info("CLUSTER arrets USING idx_arrets_position et ANALYZE arrets terminés");
        } catch (Exception e) {
            log.warn("Clustering de arrets impossible : {}", e.getMessage());
        }
    }

    private void creerPartitions() {
        try {
            jdbc.execute("SELECT creer_partitions_jour((now() AT TIME ZONE 'UTC')::date, " + JOURS_A_VENIR + ")");
        } catch (Exception e) {
            log.warn("Création des partitions impossible : {}", e.getMessage());
        }
    }
}
