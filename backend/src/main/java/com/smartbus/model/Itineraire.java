package com.smartbus.model;

import java.util.List;

/**
 * Itinéraire à pied vers un arrêt.
 * mode = "vol_oiseau" : ligne droite (version simple). Un vrai itinéraire (OpenRouteService, pgRouting)
 * pourra remplacer le calcul sans changer ce format. trace = liste de points {latitude, longitude}.
 */
public record Itineraire(double distanceM, int dureeMin, String mode, List<double[]> trace) {
}
