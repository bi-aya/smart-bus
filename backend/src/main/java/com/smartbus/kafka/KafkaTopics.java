package com.smartbus.kafka;

/** Noms des topics Kafka (créés par le service kafka-init de docker-compose.yml). */
public final class KafkaTopics {

    public static final String POSITIONS = "bus.positions";

    private KafkaTopics() {
    }
}
