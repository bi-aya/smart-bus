package com.smartbus.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Vérifie que le backend démarre ET qu'il joint PostGIS */
@RestController
@RequestMapping("/api")
public class HealthController {

    private final JdbcTemplate jdbc;

    public HealthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/health")
    public Map<String, String> sante() {
        try {
            String version = jdbc.queryForObject("SELECT PostGIS_Version()", String.class);
            return Map.of("status", "ok", "postgis", String.valueOf(version));
        } catch (Exception e) {
            return Map.of("status", "erreur", "detail", String.valueOf(e.getMessage()));
        }
    }
}
