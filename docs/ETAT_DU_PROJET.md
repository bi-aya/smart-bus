# Smart Bus : état du projet, mise en place et reste à faire

## 1. Ce qui est fait

| Partie | Contenu | Où |
|---|---|---|
| Socle (jour 1) | Dépôt, Docker Compose (Kafka, Kafka UI, topic `bus.positions` avec 3 partitions), schéma PostGIS (8 tables, index GiST), backend Spring Boot, front React + Leaflet, F1 : arrêts proches | `docs/JOUR1.md` |
| Données | Lieux repères de Casablanca, ligne L1, 2 bus | `sql/init.sql`, `sql/donnees_demo.sql`, `frontend/src/config.js` |
| Partie 2 (jours 2 et 3) | Simulateur de bus (producteur Kafka), consommateur Kafka, positions dans PostGIS, `/api/buses`, détail d'un arrêt, bus sur la carte (récente / ancienne) | `docs/PARTIE2.md` |
| Partie 3 (jours 4 et 5) | Temps réel SSE, suivi d'arrêt, notifications avec direction et anti-doublon, itinéraire simple en ligne droite | `docs/PARTIE3.md` |

| Partie 4 | Nouvelle interface (onglets, fiche d'arrêt, lignes colorées), 14 lieux, 5 lignes, 8 bus (Casablanca et Mohammedia), import OpenStreetMap optionnel | `docs/PARTIE4.md` |
| Partie 5 | Import OSM des vraies lignes (tracés sur les rues) et arrêts fusionnés, style des boutons/onglets, alertes à disparition automatique | `docs/PARTIE5.md` |

Fonctionnalités du cahier des charges : F1 (arrêts proches) fait, F2 (itinéraire) en version simple, F3 (bus en temps réel) fait, F4 (notifications) fait.

Important : le code des parties 2 et 3 n'a pas pu être compilé ni exécuté pendant sa rédaction. Il faut le tester à l'étape « Mise en place » ci-dessous et corriger les éventuelles erreurs.

## 2. Mise en place (de zéro)

1. **Prérequis** : Git, Docker Desktop, JDK 17 ou plus (le projet a été préparé pour JDK 25 avec Spring Boot 3.5.9), Node 18 ou plus, PostgreSQL avec l'extension PostGIS, VS Code avec Extension Pack for Java.
2. **Récupérer le projet** : extraire `smart-bus-complet.zip`, puis `copy .env.example .env`.
3. **VS Code** : nettoyer les réglages Java s'ils pointent vers des dossiers inexistants (`java.configuration.runtimes`), ouvrir le dossier `smart-bus`, créer `.vscode/launch.json` à partir de `docs/launch.json.example` (mot de passe PostgreSQL).
4. **Base** (cmd, adapter `16`) :
   ```bat
   set PGCLIENTENCODING=UTF8
   "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE DATABASE smartbus;"
   "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -f sql\init.sql
   ```
   `init.sql` crée les tables, les index et charge les données de Casablanca.
5. **Kafka** : `docker compose up -d kafka kafka-init kafka-ui`, puis vérifier http://localhost:8081.
6. **Backend** : Ctrl+Shift+D, **BackendApplication**, triangle vert. Tests : `/api/health`, `/api/stops/nearby?lat=33.5953&lon=-7.6186&radius=2000`, `/api/buses`.
7. **Frontend** : `cd frontend`, `npm install`, `npm run dev`, puis http://localhost:5173.
8. **Scénario complet** : voir `docs/PARTIE3.md` (suivre un arrêt, recevoir l'alerte).

Routine de chaque session : PostgreSQL, Docker Desktop, Kafka, backend, frontend (détail dans le doc « routine de lancement »).

## 3. Ce qui reste à faire

### Indispensable avant le rendu
- [ ] **Tester le tout** et corriger les erreurs de compilation ou d'exécution éventuelles.
- [ ] **Vérifier les coordonnées** : seules les gares (Casa-Voyageurs, Casa-Port, Oasis, Mohammedia) sont vérifiées, les autres positions sont approximatives ; ou importer les arrêts réels avec `tools/importer-osm.mjs`.
- [ ] **Mesurer l'index GiST** : jeu de données volumineux (par exemple 100 000 arrêts fictifs avec `generate_series`) puis `EXPLAIN ANALYZE` avec et sans index sur `arrets.position`. C'est l'argument principal du cours.
- [ ] **Rapport et démonstration** : architecture, choix technologiques, résultats des mesures, difficultés ; scénario de démo de 5 à 10 minutes.
- [ ] **README final** : installation en quelques commandes, captures d'écran.

### Améliorations (si le temps le permet)
- [ ] Itinéraire piéton réel : OpenRouteService (profil foot-walking, quota gratuit à vérifier) ou OSM + pgRouting.
- [ ] Partitionnement PostgreSQL de l'historique (`sql/optionnel_partitionnement_historique.sql`), à décider avant d'accumuler beaucoup de données.
- [ ] Afficher le tracé de la ligne L1 sur la carte (endpoint renvoyant la géométrie).
- [ ] Arrêts réels de Casablanca importés depuis OpenStreetMap.
- [ ] Notifications même quand la page est fermée (Web Push, PWA).
- [ ] Tests automatisés (service de notification, requêtes SQL) et suppression des vieilles positions de l'historique.
- [ ] Remplacer le simulateur interne par un producteur séparé (dossier `simulator/`) pour illustrer le découplage.

## 4. Répartition suggérée à deux
- **Personne A (données, SIG, Kafka)** : valider `init.sql` et les coordonnées, mesures `EXPLAIN ANALYZE`, simulateur, partitionnement, import OSM.
- **Personne B (application)** : tester l'API et l'interface, itinéraire réel, tracé de ligne, README, captures.
- **Ensemble** : tests, rapport, démonstration, explication croisée du code.

## 5. Plan sur les jours restants
| Jour | Objectif |
|---|---|
| J1 | Installer le projet complet, faire passer tous les tests de `PARTIE2.md` et `PARTIE3.md`, corriger les erreurs |
| J2 | Vérifier et ajuster les données de Casablanca, mesures GiST (`EXPLAIN ANALYZE`) |
| J3 | Une amélioration au choix (itinéraire réel ou tracé de ligne), puis tests manuels du scénario de démo |
| J4 | Rapport, README, captures d'écran, répétition de la démonstration |
