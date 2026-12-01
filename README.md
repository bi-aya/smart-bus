# Smart Bus

Application web de suivi de bus : arrêts proches, itinéraire à pied, bus en temps réel et notifications de proximité.
Technologies : React + Leaflet, Spring Boot, PostgreSQL/PostGIS (index GiST), Apache Kafka, Docker Compose.

## Démarrage rapide
```bash
git clone https://github.com/<utilisateur>/smart-bus.git
cd smart-bus
cp .env.example .env          # puis modifier le mot de passe
docker compose up -d          # PostGIS + Kafka + Kafka UI
docker compose ps             # tout doit être "running"
```
- Kafka UI : http://localhost:8081
- Base : `docker exec -it smartbus-postgis psql -U smartbus -d smartbus`

## Démarrage du projet
Voir `docs/ETAT_DU_PROJET.md` (état, mise en place complète, reste à faire), puis `docs/JOUR1.md`, `docs/PARTIE2.md`, `docs/PARTIE3.md` et `docs/PARTIE4.md` (interface et données) et `docs/PARTIE5.md` (données OpenStreetMap réalistes).

## Structure
Voir `docs/STRUCTURE.md` (rôle de chaque dossier, contrat d'API, workflow Git, par quoi commencer).

## Équipe
- Personne A : données et SIG (PostGIS, Kafka, simulateur)
- Personne B : application (Spring Boot, React, Leaflet)
