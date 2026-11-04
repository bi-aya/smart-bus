package com.smartbus.model;

/**
 * Un arrêt de bus renvoyé par l'API.
 * distanceM = distance en mètres par rapport à la position de l'utilisateur.
 */
public record Arret(int id, String nom, double lat, double lon, double distanceM) {
}
