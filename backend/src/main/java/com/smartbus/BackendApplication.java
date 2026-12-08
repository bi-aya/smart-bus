package com.smartbus;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Point d'entrée de l'application. @EnableScheduling active le simulateur de bus (tâche répétée). */
@SpringBootApplication
@EnableScheduling /** autorise les méthodes annotées @Scheduled pour simulateur */
public class BackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }
}
