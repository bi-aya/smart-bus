package com.smartbus.model;

import java.util.List;

/**
 * Itinéraire à pied vers un arrêt.
 */
public record Itineraire(double distanceM, int dureeMin, String mode, List<double[]> trace) {
}
