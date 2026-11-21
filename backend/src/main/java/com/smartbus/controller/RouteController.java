package com.smartbus.controller;

import com.smartbus.model.Itineraire;
import com.smartbus.service.ArretService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Itinéraire à pied vers un arrêt (fonctionnalité F2, version simple). */
@RestController
@RequestMapping("/api/route")
public class RouteController {

    private final ArretService service;

    public RouteController(ArretService service) {
        this.service = service;
    }

    /** Exemple : GET /api/route?fromLat=33.595&fromLon=-7.618&stopId=3 */
    @GetMapping
    public Itineraire itineraire(@RequestParam double fromLat,
                                 @RequestParam double fromLon,
                                 @RequestParam int stopId) {
        return service.itineraire(fromLat, fromLon, stopId);
    }
}
