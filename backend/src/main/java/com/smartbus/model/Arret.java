package com.smartbus.model;

import java.util.List;

/**
 * Un arrêt de bus renvoyé par l'API.
 * distanceM = distance en mètres par rapport à la position de l'utilisateur ;
 * lignes = codes des lignes qui desservent l'arrêt (par exemple ["L1", "L5"]).
 */
public record Arret(int id, String nom, double lat, double lon, double distanceM, List<String> lignes) {
}
