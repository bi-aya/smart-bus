package com.smartbus.controller;

import com.smartbus.model.Arret;
import com.smartbus.service.ArretService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Endpoints REST liés aux arrêts (fonctionnalité F1). */
@RestController
@RequestMapping("/api/stops")
public class ArretController {

    private final ArretService service;

    public ArretController(ArretService service) {
        this.service = service;
    }

    /** Exemple : GET /api/stops/nearby?lat=48.853&lon=2.345&radius=500 */
    @GetMapping("/nearby")
    public List<Arret> proches(@RequestParam double lat,
                               @RequestParam double lon,
                               @RequestParam(defaultValue = "500") int radius) {
        return service.arretsProches(lat, lon, radius);
    }
}
