package com.smartbus.simulator;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartbus.kafka.KafkaTopics;
import com.smartbus.model.BusInfo;
import com.smartbus.model.PositionBus;
import com.smartbus.repository.LigneRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * PRODUCTEUR Kafka : simule des bus qui roulent le long de leur ligne.
 * Toutes les 2 secondes, chaque bus publie sa position dans le topic bus.positions.
 * Actif seulement si smartbus.simulator.enabled=true (application.yml).
 * Dans la vraie vie, ce rôle serait tenu par les boîtiers GPS des bus.
 */
@Component
@ConditionalOnProperty(name = "smartbus.simulator.enabled", havingValue = "true")
public class SimulateurBus {

    private static final Logger log = LoggerFactory.getLogger(SimulateurBus.class);

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;
    private final LigneRepository lignes;
    private final double vitesseKmh;

    private final Map<String, Trace> traces = new HashMap<>();
    private List<BusInfo> bus;
    private long debutNanos;
    private long debutEpoch;
    private boolean initialise = false;

    public SimulateurBus(KafkaTemplate<String, String> kafka,
                         ObjectMapper mapper,
                         LigneRepository lignes,
                         @Value("${smartbus.simulator.vitesse-kmh:50}") double vitesseKmh) {
        this.kafka = kafka;
        this.mapper = mapper;
        this.lignes = lignes;
        this.vitesseKmh = vitesseKmh;
    }

    /** Appelée automatiquement toutes les intervalle-ms millisecondes. */
    @Scheduled(fixedRateString = "${smartbus.simulator.intervalle-ms:2000}")
    public void emettre() {
        if (!initialiser()) {
            return;
        }
        double ecoule = (System.nanoTime() - debutNanos) / 1_000_000_000.0;
        double distance = ecoule * vitesseKmh / 3.6;     // km/h -> m/s

        for (int i = 0; i < bus.size(); i++) {
            BusInfo b = bus.get(i);
            Trace trace = traces.get(b.ligneCode());
            if (trace == null) {
                continue;
            }
            // Les bus sont décalés le long de la ligne pour ne pas rouler tous au même endroit.
            double decalage = (double) i / bus.size() * trace.longueur();
            Trace.Etat etat = trace.positionA(distance + decalage);

            // courseId = bus + démarrage + numéro de trajet : un identifiant par passage
            String courseId = b.ligneCode() + "-" + b.id() + "-" + debutEpoch + "-" + etat.trajet();
            PositionBus position = new PositionBus(b.id(), b.ligneCode(), courseId,
                    etat.lat(), etat.lon(), vitesseKmh, Instant.now());
            try {
                // clé = identifiant du bus : tous ses messages vont dans la même partition, donc dans l'ordre
                kafka.send(KafkaTopics.POSITIONS, String.valueOf(b.id()), mapper.writeValueAsString(position));
            } catch (Exception e) {
                log.warn("Envoi impossible pour le bus {} : {}", b.id(), e.getMessage());
            }
        }
    }

    /** Charge les bus et les tracés une seule fois, au premier passage. */
    private boolean initialiser() {
        if (initialise) {
            return true;
        }
        try {
            bus = lignes.listerBus();
            for (BusInfo b : bus) {
                if (!traces.containsKey(b.ligneCode())) {
                    traces.put(b.ligneCode(), new Trace(lignes.chargerTrace(b.ligneCode())));
                }
            }
            if (bus.isEmpty()) {
                log.warn("Simulateur : aucun bus en base (avez-vous lancé donnees_casablanca.sql ?)");
                return false;
            }
            debutNanos = System.nanoTime();
            debutEpoch = Instant.now().getEpochSecond();
            initialise = true;
            log.info("Simulateur démarré : {} bus, vitesse {} km/h, topic {}", bus.size(), vitesseKmh, KafkaTopics.POSITIONS);
            return true;
        } catch (Exception e) {
            log.warn("Simulateur : initialisation impossible ({})", e.getMessage());
            return false;
        }
    }
}
