package com.smartbus.controller;

import com.smartbus.model.SuiviRequete;
import com.smartbus.service.SuiviService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Suivi d'un arrêt pour être prévenu quand un bus approche (fonctionnalité F4). */
@RestController
@RequestMapping("/api/follows")
public class FollowController {

    private final SuiviService service;

    public FollowController(SuiviService service) {
        this.service = service;
    }

    /** POST /api/follows  corps : {"sessionId":"...","stopId":3,"thresholdM":500} */
    @PostMapping
    public Map<String, Object> suivre(@RequestBody SuiviRequete requete) {
        int id = service.suivre(requete.sessionId(), requete.stopId(), requete.thresholdM());
        return Map.of("id", id, "stopId", requete.stopId(), "thresholdM", requete.thresholdM());
    }

    /** DELETE /api/follows?sessionId=...&stopId=3 */
    @DeleteMapping
    public void arreter(@RequestParam String sessionId, @RequestParam int stopId) {
        service.arreter(sessionId, stopId);
    }

    /** GET /api/follows?sessionId=... : identifiants des arrêts suivis par cette session */
    @GetMapping
    public List<Integer> lister(@RequestParam String sessionId) {
        return service.arretsSuivis(sessionId);
    }
}
