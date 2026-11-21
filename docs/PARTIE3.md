# Partie 3 : temps réel, suivi d'arrêt, notifications et itinéraire simple (jours 4 et 5)

Objectif : suivre un arrêt, et recevoir à l'écran l'alerte « Le bus approche de votre arrêt ! » quand un bus s'en rapproche, une seule fois par passage.

## Ce que cette partie ajoute
- **Temps réel (SSE)** : le serveur pousse chaque nouvelle position de bus au navigateur (EventSource). Le rafraîchissement toutes les 2 s de la partie 2 disparaît.
- **F4, notifications** : suivi d'un arrêt avec un seuil (300 m, 500 m, 1 km, 2 km), détection de la direction du bus, anti-doublon par passage.
- **F2, itinéraire simple** : ligne droite jusqu'à l'arrêt, distance et temps de marche estimé (5 km/h), tracé en pointillés sur la carte.

Pourquoi SSE et pas WebSocket : le besoin est à sens unique (serveur vers navigateur). SSE est natif dans le navigateur (aucune bibliothèque à ajouter) et plus simple. Le cahier des charges autorisait les deux.

## Le flux de la notification

```
Kafka (bus.positions)
   v
PositionConsumer --> PositionService.enregistrer(position)
      1. NotificationService.traiter : cherche les suivis actifs à portée (ST_DWithin + seuil),
         compare la distance avec la position précédente (le bus se rapproche-t-il ?),
         insère dans notifications (ON CONFLICT DO NOTHING) : si la ligne est nouvelle -> alerte
      2. met à jour bus_position_actuelle + historique
      3. SseHub : envoie la position à tous les navigateurs, l'alerte à la session concernée
   v
Navigateur (EventSource) : le bus bouge, la fenêtre d'alerte s'affiche
```

## Qui fait quoi

| Fichier | Rôle |
|---|---|
| `stream/SseHub.java` | Garde les connexions SSE, envoie les événements « bus » (tous) et « alert » (une session) |
| `controller/StreamController.java` | `GET /api/stream?sessionId=...` |
| `repository/SuiviRepository.java` | Suivre / ne plus suivre, et la requête spatiale des suivis à portée avec distance précédente |
| `repository/NotificationRepository.java` | Anti-doublon : `INSERT ... ON CONFLICT DO NOTHING RETURNING id` |
| `service/NotificationService.java` | Règle F4 : à portée + se rapproche + notification nouvelle pour ce passage |
| `service/PositionService.java` | Ordre : notifications, enregistrement, diffusion |
| `service/SuiviService.java` + `controller/FollowController.java` | `POST`, `DELETE`, `GET /api/follows` |
| `ArretService.itineraire` + `controller/RouteController.java` | `GET /api/route?fromLat&fromLon&stopId` |
| `frontend/src/hooks/useTempsReel.js` | Liste initiale + EventSource + âge des positions chaque seconde |
| `frontend/src/components/Alertes.jsx` | Fenêtres d'alerte |
| `frontend/src/services/session.js` | Identifiant anonyme de l'utilisateur (conservé dans le navigateur) |

## Mise en place
1. Extrais `smart-bus-complet.zip` (contient les parties 1, 2 et 3) par-dessus ton dossier, ou dans un nouveau dossier. Crée ensuite `.env` (`copy .env.example .env`) et `.vscode/launch.json` (modèle : `docs/launch.json.example`).
2. Aucun changement de base : les tables `suivis_arret` et `notifications` existent déjà dans `init.sql`.
3. Démarre dans l'ordre : PostgreSQL, Docker Desktop, `docker compose up -d kafka kafka-init kafka-ui`, backend (Run and Debug), `npm run dev` dans `frontend`.

## Tests, étape par étape
| # | Test | Attendu |
|---|---|---|
| 1 | http://localhost:5173 | « Temps réel : connecté » en vert dans le panneau |
| 2 | Regarde les bus | Leur position change environ toutes les 2 s, sans recharger la page |
| 3 | Clique sur un arrêt de la ligne L1 (Place des Nations Unies, par exemple) | Le panneau affiche « Lignes : L1 », « À pied : environ N min », un trait pointillé rouge sur la carte |
| 4 | Choisis « Prévenez-moi à 2 km », clique sur **Suivre cet arrêt** | Le bouton devient « Ne plus suivre » |
| 5 | Attends qu'un bus se rapproche (au plus quelques minutes) | Une alerte jaune apparaît en haut à droite ; une ligne `Notification envoyée` dans les logs du backend |
| 6 | Observe les 2 minutes suivantes | Aucune seconde alerte pour le même passage ; une nouvelle alerte seulement au passage suivant (retour du bus) |
| 7 | SQL : `SELECT * FROM notifications;` | Une ligne par alerte envoyée |

**Pour tester plus vite :** dans `application.yml`, mets `vitesse-kmh: 120` et choisis un seuil de 2 km. Le bus 1 démarre au début de la ligne et le bus 2 au milieu, donc l'un des deux approche rapidement l'arrêt choisi.

## Pour comprendre (expériences)
- Suis un arrêt **hors de la ligne** (Gare Oasis, Morocco Mall) : aucune alerte, car la requête exige que l'arrêt soit desservi par la ligne du bus (`EXISTS ... ligne_arrets`).
- Choisis un seuil de 300 m, puis regarde la distance affichée dans l'alerte : elle est inférieure au seuil.
- Ferme l'onglet, rouvre-le : « Ne plus suivre » est toujours affiché, car le suivi est enregistré côté serveur et lié à l'identifiant de session conservé dans le navigateur.
- Suis un arrêt, ferme l'onglet, attends une alerte : elle est enregistrée dans `notifications` mais perdue pour l'écran (aucun navigateur connecté). C'est une limite connue (voir « Reste à faire »).

## Limites connues
- L'itinéraire est une **ligne droite**, pas un vrai chemin piéton.
- Les alertes ne sont reçues que si la page est ouverte (pas de notification système en arrière-plan).
- L'âge d'une position utilise l'horloge du navigateur : en développement c'est la même machine, donc pas de décalage.
- Pas de comptes utilisateurs : l'identifiant de session est anonyme et local au navigateur.

## Dépannage
| Symptôme | Cause probable | Solution |
|---|---|---|
| « Temps réel : déconnecté » | Backend arrêté ou proxy | Vérifier `/api/health`, relancer le backend ; la page se reconnecte seule |
| Les bus ne bougent plus | Simulateur ou Kafka arrêté | Logs `Simulateur démarré`, `docker compose ps` |
| Le bouton « Suivre cet arrêt » affiche une erreur | Seuil ou arrêt invalide, ou base inaccessible | Lire le code d'erreur ; tester `GET /api/stops/{id}` |
| Aucune alerte | Arrêt hors ligne, seuil trop petit, bus qui s'éloigne | Choisir un arrêt de L1, un seuil de 2 km, attendre l'approche d'un bus |
| Alerte en double | Ne devrait pas arriver | Vérifier la contrainte `UNIQUE` de `notifications` dans `init.sql` |
| Erreur de compilation | Fichier mal copié | Renvoyer le message complet (fichier et ligne) |
