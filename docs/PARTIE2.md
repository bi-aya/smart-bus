# Partie 2 : Kafka, bus simulés et bus sur la carte (jours 2 et 3)

Objectif : voir des bus **bouger sur la carte de Casablanca**, avec leurs positions qui passent par Kafka puis par PostGIS.

Ce que cette partie ajoute :
- F1 complétée : le détail d'un arrêt avec les lignes qui le desservent.
- F3, première version : simulateur de bus (producteur Kafka), consommateur Kafka dans le backend, enregistrement dans PostGIS, endpoint `/api/buses`, bus affichés sur la carte avec leur fraîcheur (récente ou ancienne).

Le temps réel par WebSocket (jour 4) remplacera ensuite le rafraîchissement toutes les 2 secondes du front.

## 1. Le flux de données

```
SimulateurBus (producteur)
   |  toutes les 2 s, un message JSON par bus
   v
Kafka : topic bus.positions (3 partitions, clé = identifiant du bus)
   |
   v
PositionConsumer (consommateur, 3 threads)
   |
   v
PositionService --> PositionRepository --> PostGIS
                      - bus_position_actuelle (upsert : 1 ligne par bus)
                      - bus_position_historique (ajout)
   |
   v
GET /api/buses --> React (toutes les 2 s) --> marqueurs de bus sur la carte
```

## 2. Qui fait quoi dans le code

| Fichier | Rôle |
|---|---|
| `simulator/Trace.java` | Calcule où se trouve un bus après N mètres sur le tracé (allers-retours) |
| `simulator/SimulateurBus.java` | PRODUCTEUR : publie une position par bus toutes les 2 s dans Kafka |
| `kafka/KafkaTopics.java` | Nom du topic (`bus.positions`) |
| `kafka/PositionConsumer.java` | CONSOMMATEUR : lit les messages, les transforme en objets |
| `service/PositionService.java` | Traite une position (aujourd'hui : l'enregistre) |
| `repository/PositionRepository.java` | SQL : upsert de la dernière position, historique, lecture avec fraîcheur |
| `repository/LigneRepository.java` | SQL : tracé de la ligne (`ST_DumpPoints`) et liste des bus |
| `service/BusService.java` + `controller/BusController.java` | Endpoint `GET /api/buses` |
| `repository/ArretRepository.java`, `ArretService`, `ArretController` | Ajout de `GET /api/stops/{id}` |
| `frontend/src/hooks/useBus.js` | Recharge les bus toutes les 2 s |
| `frontend/src/components/Carte.jsx` | Affiche les bus (icône grisée si la position est ancienne) |
| `frontend/src/App.jsx` | Liste des bus et détail de l'arrêt |

## 3. Mise en place

### 3.1 Récupérer les fichiers
1. Extrais `smart-bus-partie2.zip` **par-dessus** ton dossier `smart-bus` (accepter le remplacement).
2. Le zip remplace `application.yml`. Vérifie que le bloc `datasource` correspond toujours à ta configuration (il utilise les variables `POSTGRES_USER` et `POSTGRES_PASSWORD` de ton `.vscode/launch.json`, comme avant).
3. Vérifie que les données de Casablanca sont chargées (tu dois avoir 2 bus) :
   ```bat
   "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -c "SELECT id, immatriculation FROM bus;"
   ```
   Si la table est vide, lance `sql\donnees_demo.sql` (voir le doc précédent).

### 3.2 Démarrer dans l'ordre
1. PostgreSQL et Docker Desktop.
2. Kafka : `docker compose up -d kafka kafka-init kafka-ui`
3. Backend : panneau Run and Debug, **BackendApplication**.
4. Frontend : `cd frontend`, puis `npm run dev`.

## 4. Vérifications, étape par étape

| # | Test | Résultat attendu |
|---|---|---|
| 1 | Logs du backend | Une ligne `Simulateur démarré : 2 bus, vitesse 50.0 km/h, topic bus.positions` |
| 2 | http://localhost:8081, Topics, `bus.positions`, onglet Messages | Des messages JSON qui arrivent (clés 1 et 2), répartis sur les partitions |
| 3 | http://localhost:8080/api/buses | 2 bus avec `"fraicheur":"recente"` ; recharge la page : `lat` et `lon` changent |
| 4 | SQL ci-dessous | `bus_position_actuelle` : 2 lignes ; `bus_position_historique` : le nombre grandit |
| 5 | http://localhost:5173 | Deux icônes de bus qui se déplacent sur la carte, la liste « Bus (2) » avec « il y a N s » |
| 6 | Clic sur un arrêt | Le panneau affiche « Lignes : L1 » (pour les arrêts de la ligne) |

```bat
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -c "SELECT bus_id, vitesse, course_id, maj_le FROM bus_position_actuelle;"
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -c "SELECT count(*) FROM bus_position_historique;"
```

**Si la carte est trop zoomée :** dézoome avec la molette, la ligne L1 fait environ 5,6 km. Les bus avancent de 50 km/h : un aller prend environ 7 minutes.

## 5. Expériences à faire pour comprendre

1. **Position récente et ancienne.** Dans `application.yml`, mets `smartbus.simulator.enabled: false`, relance le backend, attends 30 secondes : les bus deviennent gris et le badge affiche « position ancienne ». C'est exactement la distinction demandée dans le cahier des charges. Remets `true` ensuite.
2. **Les partitions.** Dans Kafka UI, regarde dans quelle partition arrivent les messages du bus 1 et du bus 2 : un même bus va toujours dans la même partition (c'est l'effet de la clé).
3. **Le découplage.** Arrête le backend quelques secondes puis relance-le : au redémarrage, les positions reprennent, sans que Kafka ou la base aient été modifiés.
4. **La vitesse.** Mets `vitesse-kmh: 100` pour que les bus avancent plus vite (utile pour tester les notifications au jour 5).

## 6. Répartition conseillée à deux
- **Personne A** : explique et teste le côté données : `SimulateurBus`, `Trace`, Kafka UI, requêtes de `PositionRepository` et `LigneRepository` dans psql.
- **Personne B** : explique et teste le côté application : `PositionConsumer`, `BusController`, `useBus`, `Carte.jsx`.
- Chacun explique à l'autre, en fin de journée, le chemin complet d'un message, du simulateur jusqu'à l'écran.

Git : une branche `feature/f3-bus-kafka`, une Pull Request relue par l'autre.

## 7. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| Aucune ligne « Simulateur démarré » | Pas de bus en base, ou `enabled: false` | Lancer `donnees_demo.sql`, vérifier `application.yml` |
| `Simulateur : initialisation impossible (...)` | Erreur SQL ou base inaccessible | Lire le message ; vérifier que `lignes.trace` contient la ligne L1 |
| Warnings Kafka `Connection to node -1 could not be established` | Kafka arrêté | `docker compose up -d kafka kafka-init kafka-ui` |
| Aucun message dans Kafka UI | Topic absent ou simulateur inactif | `docker logs smartbus-kafka-init`, puis relancer le backend |
| Messages dans Kafka mais `/api/buses` vide | Le consommateur échoue | Chercher `Message ignoré` dans les logs : souvent une clé étrangère (bus inconnu) ou un souci SQL |
| `/api/buses` répond mais la carte n'a pas de bus | Bus hors de la zone visible | Dézoomer ; vérifier `lat` et `lon` dans `/api/buses` |
| Bus tous gris | Plus de message depuis 30 s | Vérifier que le simulateur est actif et que Kafka tourne |
| Erreur de compilation Java | Fichier mal copié | Relire le message, le fichier et la ligne sont indiqués ; renvoie-le-moi |

## 8. Étape suivante (jour 4 et 5)
- Jour 4 : WebSocket pour pousser les positions vers le navigateur (plus de rafraîchissement régulier).
- Jour 5 : suivi d'un arrêt, seuil de proximité, détection de direction, notification unique par passage (`courseId`), itinéraire simplifié.
