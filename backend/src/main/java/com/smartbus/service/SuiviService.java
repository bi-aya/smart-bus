package com.smartbus.service;

import com.smartbus.repository.ArretRepository;
import com.smartbus.repository.SuiviRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Suivi d'arrêts : vérifie les paramètres puis enregistre. */
@Service
public class SuiviService {

    private static final int SEUIL_MIN_M = 50;
    private static final int SEUIL_MAX_M = 2000;

    private final SuiviRepository suivis;
    private final ArretRepository arrets;

    public SuiviService(SuiviRepository suivis, ArretRepository arrets) {
        this.suivis = suivis;
        this.arrets = arrets;
    }

    public int suivre(String sessionId, int arretId, int seuilM) {
        verifierSession(sessionId);
        if (seuilM < SEUIL_MIN_M || seuilM > SEUIL_MAX_M) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le seuil doit être compris entre " + SEUIL_MIN_M + " et " + SEUIL_MAX_M + " mètres");
        }
        /*arret existe? */
        if (arrets.trouverParId(arretId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Arrêt introuvable");
        }
        return suivis.creerOuMettreAJour(sessionId, arretId, seuilM);
    }

    public void arreter(String sessionId, int arretId) {
        verifierSession(sessionId);
        suivis.arreter(sessionId, arretId);
    }

    public List<Integer> arretsSuivis(String sessionId) {
        verifierSession(sessionId);
        return suivis.arretsSuivis(sessionId);
    }

    private void verifierSession(String sessionId) {
        if (sessionId == null || sessionId.isBlank() || sessionId.length() > 64) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sessionId invalide");
        }
    }
}
