# Simulateur de bus (producteur Kafka)

Publie une position GPS toutes les 2 secondes par bus, le long du tracé de la ligne,
dans le topic Kafka `bus.positions` (clé = identifiant du bus).

Format du message :
{ "busId": 1, "ligneCode": "L1", "courseId": "L1-2026-11-04-0815",
  "lat": 48.8530, "lon": 2.3450, "vitesse": 28.5, "timestamp": "2026-11-04T08:15:30Z" }

Langage libre (Python avec kafka-python, ou Java). Adresse Kafka depuis votre machine : localhost:9092.
