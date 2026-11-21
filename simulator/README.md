# Simulateur de bus (producteur Kafka)

Le simulateur est intégré au backend : classe `SimulateurBus`
(backend/src/main/java/com/smartbus/simulator/). Il démarre avec le backend.

- Il lit les bus et le tracé de leur ligne dans PostGIS.
- Toutes les 2 secondes, chaque bus publie sa position dans le topic Kafka `bus.positions`
  (clé = identifiant du bus), en faisant des allers-retours sur la ligne.
- Réglages dans backend/src/main/resources/application.yml :
  smartbus.simulator.enabled (true/false), vitesse-kmh, intervalle-ms.

Format d'un message :
{ "busId": 1, "ligneCode": "L1", "courseId": "L1-1-1762762530-0",
  "lat": 33.5953, "lon": -7.6186, "vitesse": 50.0, "timestamp": "2026-11-10T08:15:30Z" }

Ce dossier est réservé à un éventuel producteur séparé (Python, par exemple) si l'équipe
souhaite sortir le simulateur du backend.
