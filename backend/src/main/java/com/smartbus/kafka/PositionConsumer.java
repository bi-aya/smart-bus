package com.smartbus.kafka;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartbus.model.PositionBus;
import com.smartbus.service.PositionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * CONSOMMATEUR Kafka : Spring appelle recevoir(...) à chaque nouveau message du topic bus.positions.
 * Le message est du JSON : on le transforme en objet PositionBus puis on le confie au service.
 */
@Component
public class PositionConsumer {

    private static final Logger log = LoggerFactory.getLogger(PositionConsumer.class);

    private final ObjectMapper mapper;
    private final PositionService service;

    public PositionConsumer(ObjectMapper mapper, PositionService service) {
        this.mapper = mapper;
        this.service = service;
    }

    @KafkaListener(topics = KafkaTopics.POSITIONS)
    public void recevoir(String message) {
        try {
            PositionBus position = mapper.readValue(message, PositionBus.class);
            service.enregistrer(position);
        } catch (Exception e) {
            // Un message invalide ne doit pas bloquer les suivants : on le signale et on continue.
            log.warn("Message ignoré ({}) : {}", e.getMessage(), message);
        }
    }
}
