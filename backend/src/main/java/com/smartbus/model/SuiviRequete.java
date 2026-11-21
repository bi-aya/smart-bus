package com.smartbus.model;

/** Corps JSON de POST /api/follows : { "sessionId": "...", "stopId": 3, "thresholdM": 500 } */
public record SuiviRequete(String sessionId, int stopId, int thresholdM) {
}
