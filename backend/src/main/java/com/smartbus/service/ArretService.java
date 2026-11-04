package com.smartbus.service;

import com.smartbus.model.Arret;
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
}
