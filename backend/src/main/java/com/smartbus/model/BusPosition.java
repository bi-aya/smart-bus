package com.smartbus.model;

import java.time.Instant;

/** Dernière position connue d'un bus, renvoyée par l'API. fraicheur = "recente" ou "ancienne" (plus de 30 s). */
public record BusPosition(int id,
                          String immatriculation,
                          String ligne,
                          double lat,
                          double lon,
                          double vitesse,
                          Instant majLe,
                          long ageS,
                          String fraicheur) {
}
