package com.smartbus.model;

import java.time.Instant;

/** Notification envoyée au navigateur quand un bus approche d'un arrêt suivi. */
public record Alerte(String message,
                     int busId,
                     String ligne,
                     int arretId,
                     String arretNom,
                     double distanceM,
                     Instant at) {
}
