package com.smartbus.service;

import com.smartbus.model.Alerte;
import com.smartbus.model.PositionBus;
import com.smartbus.model.SuiviProche;
import com.smartbus.repository.NotificationRepository;
import com.smartbus.repository.SuiviRepository;
import com.smartbus.stream.SseHub;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;

/**
 * Fonctionnalité F4 : décide s'il faut prévenir un utilisateur.
 * Conditions : (1) le bus est à moins du seuil de l'arrêt suivi, (2) il se rapproche,
 * (3) aucune notification n'a déjà été envoyée pour CE passage (courseId).
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final SuiviRepository suivis;
    private final NotificationRepository notifications;
    private final SseHub hub;

    public NotificationService(SuiviRepository suivis, NotificationRepository notifications, SseHub hub) {
        this.suivis = suivis;
        this.notifications = notifications;
        this.hub = hub;
    }

    public void traiter(PositionBus position) {
        try {
            for (SuiviProche s : suivis.trouverProches(position)) {
                if (!s.seRapproche()) {
                    continue;
                }
                if (notifications.enregistrer(s.suiviId(), position.busId(), position.courseId())) {
                    String message = "Le bus de la ligne " + position.ligneCode()
                            + " approche de votre arrêt « " + s.arretNom() + " » (à "
                            + Math.round(s.distanceM()) + " m)";
                    hub.envoyerAlerte(s.sessionId(), new Alerte(message, position.busId(), position.ligneCode(),
                            s.arretId(), s.arretNom(), s.distanceM(), Instant.now()));
                    log.info("Notification envoyée : {}", message);
                }
            }
        } catch (Exception e) {
            log.warn("Calcul des notifications impossible : {}", e.getMessage());
        }
    }
}
