package com.smartbus.controller;

import com.smartbus.model.LigneInfo;
import com.smartbus.service.LigneService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Lignes et leur tracé, pour les dessiner sur la carte. Exemple : GET /api/lines */
@RestController
@RequestMapping("/api/lines")
public class LigneController {

    private final LigneService service;

    public LigneController(LigneService service) {
        this.service = service;
    }

    @GetMapping
    public List<LigneInfo> lignes() {
        return service.lignes();
    }
}
