package com.smartbus.model;

import java.time.Instant;

/**
 * Message publié dans Kafka (topic bus.positions) : une position GPS d'un bus à un instant donné.
 * courseId identifie un passage (un aller ou un retour) : il sert à n'envoyer qu'une notification par passage.
 */
public record PositionBus(int busId,
                          String ligneCode,
                          String courseId,
                          double lat,
                          double lon,
                          double vitesse,
                          Instant timestamp) {
}
