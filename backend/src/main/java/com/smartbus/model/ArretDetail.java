package com.smartbus.model;

import java.util.List;

/** Détail d'un arrêt : sa position et les codes des lignes qui le desservent. */
public record ArretDetail(int id, String nom, double lat, double lon, List<String> lignes) {
}
