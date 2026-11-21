package com.smartbus.model;

import java.util.List;

/** Une ligne et son tracé (liste de points {latitude, longitude}) pour l'afficher sur la carte. */
public record LigneInfo(String code, String nom, List<double[]> trace) {
}
