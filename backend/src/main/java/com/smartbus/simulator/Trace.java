package com.smartbus.simulator;

import java.util.List;

/**
 * Tracé d'une ligne (suite de points GPS). Permet de calculer où se trouve un bus
 * après avoir parcouru une certaine distance. Le bus fait des allers-retours : aller, retour, aller...
 */
public class Trace {

    /** Position calculée : coordonnées + numéro du trajet (0 = premier aller, 1 = premier retour, ...). */
    public record Etat(double lat, double lon, int trajet) {
    }

    private final double[] lat;
    private final double[] lon;
    private final double[] cumul;   // cumul[i] = distance (m) depuis le début du tracé jusqu'au point i

    public Trace(List<double[]> points) {
        if (points.size() < 2) {
            throw new IllegalArgumentException("Un tracé doit contenir au moins 2 points");
        }
        int n = points.size();
        lat = new double[n];
        lon = new double[n];
        cumul = new double[n];
        for (int i = 0; i < n; i++) {
            lat[i] = points.get(i)[0];
            lon[i] = points.get(i)[1];
            if (i > 0) {
                cumul[i] = cumul[i - 1] + distanceM(lat[i - 1], lon[i - 1], lat[i], lon[i]);
            }
        }
    }

    public double longueur() {
        return cumul[cumul.length - 1];
    }

    /** Position après avoir parcouru "distance" mètres depuis le départ (allers-retours inclus). */
    public Etat positionA(double distance) {
        double total = longueur();
        int trajet = (int) Math.floor(distance / total);
        double reste = distance - trajet * total;                    // entre 0 et total
        double d = (trajet % 2 == 0) ? reste : total - reste;        // aller, puis retour en sens inverse

        int i = 1;
        while (i < cumul.length - 1 && cumul[i] < d) {
            i++;
        }
        double longueurSegment = cumul[i] - cumul[i - 1];
        double f = longueurSegment == 0 ? 0 : (d - cumul[i - 1]) / longueurSegment;
        return new Etat(
                lat[i - 1] + f * (lat[i] - lat[i - 1]),
                lon[i - 1] + f * (lon[i] - lon[i - 1]),
                trajet);
    }

    /** Distance entre deux points GPS, en mètres (formule de haversine). */
    static double distanceM(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371000;
        double p1 = Math.toRadians(lat1);
        double p2 = Math.toRadians(lat2);
        double dp = Math.toRadians(lat2 - lat1);
        double dl = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dp / 2) * Math.sin(dp / 2)
                + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
        return 2 * r * Math.asin(Math.sqrt(a));
    }
}
