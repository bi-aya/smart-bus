package com.smartbus.service;

import com.smartbus.model.Arret;
import com.smartbus.model.ArretDetail;
import com.smartbus.model.Itineraire;
import com.smartbus.repository.ArretRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Logique métier : vérifie les paramètres puis interroge la base. */
@Service
public class ArretService {

    private static final int RAYON_MAX_M = 5000;
    private static final int NB_MAX = 20;

    private final ArretRepository repository;

    public ArretService(ArretRepository repository) {
        this.repository = repository;
    }

    public List<Arret> arretsProches(double lat, double lon, int rayonM) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coordonnées invalides");
        }
        if (rayonM < 1 || rayonM > RAYON_MAX_M) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le rayon doit être compris entre 1 et " + RAYON_MAX_M + " mètres");
        }
        return repository.trouverProches(lat, lon, rayonM, NB_MAX);
    }

    public ArretDetail detail(int id) {
        return repository.trouverParId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Arrêt introuvable"));
    }

    private static final double MARCHE_M_PAR_MIN = 5000.0 / 60.0;     // marche à 5 km/h

    /** Itinéraire simplifié : ligne droite jusqu'à l'arrêt et temps de marche estimé à 5 km/h. */
    public Itineraire itineraire(double lat, double lon, int arretId) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coordonnées invalides");
        }
        ArretDetail arret = detail(arretId);
        double distance = repository.distanceVersArret(lat, lon, arretId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Arrêt introuvable"));
        int minutes = (int) Math.max(1, Math.ceil(distance / MARCHE_M_PAR_MIN));
        return new Itineraire(distance, minutes, "vol_oiseau",
                List.of(new double[]{lat, lon}, new double[]{arret.lat(), arret.lon()}));
    }
}
