package com.smartbus.controller;

import com.smartbus.model.BusPosition;
import com.smartbus.service.BusService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Dernières positions des bus (fonctionnalité F3). Exemple : GET /api/buses */
@RestController
@RequestMapping("/api/buses")
public class BusController {

    private final BusService service;

    public BusController(BusService service) {
        this.service = service;
    }

    @GetMapping
    public List<BusPosition> positions() {
        return service.positions();
    }
}
