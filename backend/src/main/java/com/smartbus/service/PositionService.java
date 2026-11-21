package com.smartbus.service;

import com.smartbus.model.PositionBus;
import com.smartbus.repository.PositionRepository;
import com.smartbus.stream.SseHub;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Traite une position reçue de Kafka : notifications, enregistrement, diffusion aux navigateurs. */
@Service
public class PositionService {

    private final PositionRepository repository;
    private final NotificationService notifications;
    private final SseHub hub;

    public PositionService(PositionRepository repository, NotificationService notifications, SseHub hub) {
        this.repository = repository;
        this.notifications = notifications;
        this.hub = hub;
    }

    @Transactional
    public void enregistrer(PositionBus position) {
        // 1. Notifications D'ABORD : on compare avec la position précédente, encore en base.
        notifications.traiter(position);
        // 2. Enregistrement de la nouvelle position et de l'historique.
        repository.mettreAJourActuelle(position);
        repository.ajouterHistorique(position);
        // 3. Diffusion en temps réel aux navigateurs connectés.
        hub.diffuserPosition(position);
    }
}
