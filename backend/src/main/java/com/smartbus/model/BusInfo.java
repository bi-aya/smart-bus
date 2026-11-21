package com.smartbus.model;

/** Un bus et la ligne sur laquelle il circule (utilisé par le simulateur). */
public record BusInfo(int id, String immatriculation, String ligneCode) {
}
