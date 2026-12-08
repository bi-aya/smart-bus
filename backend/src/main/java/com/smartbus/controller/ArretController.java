package com.smartbus.controller;

import com.smartbus.model.Arret;
import com.smartbus.model.ArretDetail;
import com.smartbus.service.ArretService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Endpoints REST liés aux arrêts . */
@RestController
@RequestMapping("/api/stops")
public class ArretController {

    private final ArretService service;

    public ArretController(ArretService service) {
        this.service = service;
    }


    @GetMapping("/nearby")
    public List<Arret> proches(@RequestParam double lat,
                               @RequestParam double lon,
                               @RequestParam(defaultValue = "500") int radius) {
        return service.arretsProches(lat, lon, radius);
    }

    
    @GetMapping("/{id}")
    public ArretDetail detail(@PathVariable int id) {
        return service.detail(id);
    }
}
