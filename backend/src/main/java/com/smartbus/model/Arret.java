package com.smartbus.model;

import java.util.List;

/**
 * Un arrêt de bus renvoyé par l'API.
*/
public record Arret(int id, String nom, double lat, double lon, double distanceM, List<String> lignes) {
}
