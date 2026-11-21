package com.smartbus.controller;

import com.smartbus.stream.SseHub;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Connexion temps réel : GET /api/stream?sessionId=... (le navigateur utilise EventSource). */
@RestController
@RequestMapping("/api")
public class StreamController {

    private final SseHub hub;

    public StreamController(SseHub hub) {
        this.hub = hub;
    }

    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter flux(@RequestParam String sessionId) {
        return hub.abonner(sessionId);
    }
}
