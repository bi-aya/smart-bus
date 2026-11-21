package com.smartbus.model;

/**
 * Un suivi d'arrêt dont le bus est à portée (distance inférieure au seuil choisi).
 * distancePrecedenteM = distance du bus à l'arrêt à sa position précédente (null au tout premier message).
 */
public record SuiviProche(int suiviId,
                          String sessionId,
                          int arretId,
                          String arretNom,
                          double distanceM,
                          Double distancePrecedenteM) {

    /** Le bus se dirige vers l'arrêt si sa distance a diminué depuis la position précédente. */
    public boolean seRapproche() {
        return distancePrecedenteM != null && distanceM < distancePrecedenteM;
    }
}
