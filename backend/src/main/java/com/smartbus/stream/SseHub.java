package com.smartbus.stream;

import com.smartbus.model.Alerte;
import com.smartbus.model.PositionBus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Envoie des événements en temps réel aux navigateurs (Server-Sent Events).
 * Chaque navigateur ouvre une connexion GET /api/stream?sessionId=... et reçoit :
 *  - "bus"   : la nouvelle position d'un bus (pour tout le monde)
 *  - "alert" : une notification (seulement pour la session concernée)
 * SSE = le serveur pousse, le navigateur écoute (EventSource). Plus simple qu'un WebSocket pour ce besoin.
 */
@Component
public class SseHub {

    private record Abonne(String sessionId, SseEmitter emitter) {
    }

    private final List<Abonne> abonnes = new CopyOnWriteArrayList<>();

    public SseEmitter abonner(String sessionId) {
        SseEmitter emitter = new SseEmitter(0L);          // 0 = pas de délai d'expiration
        Abonne abonne = new Abonne(sessionId, emitter);
        abonnes.add(abonne);
        emitter.onCompletion(() -> abonnes.remove(abonne));
        emitter.onTimeout(() -> abonnes.remove(abonne));
        emitter.onError(e -> abonnes.remove(abonne));
        envoyer(abonne, "connecte", Map.of("sessionId", sessionId));
        return emitter;
    }

    public void diffuserPosition(PositionBus position) {
        for (Abonne a : abonnes) {
            envoyer(a, "bus", position);
        }
    }

    public void envoyerAlerte(String sessionId, Alerte alerte) {
        for (Abonne a : abonnes) {
            if (a.sessionId().equals(sessionId)) {
                envoyer(a, "alert", alerte);
            }
        }
    }

    private void envoyer(Abonne abonne, String nom, Object donnees) {
        try {
            // Plusieurs threads Kafka peuvent écrire en même temps : on protège chaque connexion.
            synchronized (abonne.emitter()) {
                abonne.emitter().send(SseEmitter.event().name(nom).data(donnees, MediaType.APPLICATION_JSON));
            }
        } catch (Exception e) {
            abonnes.remove(abonne);     // navigateur fermé ou connexion coupée
        }
    }
}
