# Smart Bus : structure du projet, dépôt GitHub et démarrage

## 1. Arborescence

```
smart-bus/
├── README.md                    # présentation + démarrage rapide
├── docker-compose.yml           # PostGIS + Kafka + Kafka UI
├── .env.example                 # modèle de configuration (copier en .env)
├── .gitignore                   # fichiers à ne pas versionner (.env, node_modules, target...)
├── .github/
│   └── pull_request_template.md # modèle de Pull Request
├── docs/
│   ├── STRUCTURE.md             # ce fichier
│   └── Smart_Bus_Cahier_des_charges.docx
├── sql/
│   └── init.sql                 # tables + index GiST + données de démo (lancé par Docker)
├── backend/                     # Spring Boot (Personne B)
│   └── src/main/java/com/smartbus/
│       ├── controller/          # endpoints REST
│       ├── service/             # logique métier (proximité, notifications)
│       ├── repository/          # requêtes SQL/PostGIS
│       ├── kafka/               # consommateur du topic bus.positions
│       ├── model/               # classes de données
│       └── config/              # CORS, WebSocket, Kafka
├── frontend/                    # React + Leaflet (Personne B)
│   └── src/
│       ├── components/          # Carte, ListeArrets, MarqueurBus, Alerte
│       ├── services/            # appels API et WebSocket
│       └── hooks/               # géolocalisation, bus en temps réel
└── simulator/                   # producteur Kafka : bus simulés (Personne A)
```

Règle simple : **un dossier = une responsabilité**. Le front ne parle jamais directement à la base ni à Kafka : il passe par l'API du backend.

## 2. Contrat d'API (à valider à deux dès le jour 1)

| Méthode | Route | Rôle | Fonctionnalité |
|---|---|---|---|
| GET | `/api/stops/nearby?lat=&lon=&radius=500` | Arrêts proches triés par distance | F1 |
| GET | `/api/stops/{id}` | Détail d'un arrêt | F1 |
| GET | `/api/route?fromLat=&fromLon=&stopId=` | Itinéraire, distance, temps estimé | F2 |
| GET | `/api/buses` | Dernières positions + fraîcheur | F3 |
| POST | `/api/follows` | Suivre un arrêt `{sessionId, stopId, thresholdM}` | F4 |
| WebSocket | `/ws` : `/topic/buses`, `/topic/alerts/{sessionId}` | Positions et alertes en direct | F3, F4 |

Exemple de réponse de `/api/stops/nearby` :
```json
[ { "id": 2, "nom": "Marche", "lat": 48.8530, "lon": 2.3450, "distanceM": 142.7 } ]
```
Pendant que le backend n'existe pas encore, Personne B peut utiliser ce JSON comme données factices.

## 3. Créer le dépôt GitHub (étape par étape)

### Étape 0 : prérequis (une seule fois, chacun sur sa machine)
```bash
git --version                              # Git installé ?
git config --global user.name  "Votre Nom"
git config --global user.email "email@utilise-sur-github.com"
```

### Étape 1 : créer le dépôt vide sur GitHub (Personne A)
1. Sur github.com, cliquer sur **+** (en haut à droite) puis **New repository**.
2. Repository name : `smart-bus`. Visibilité : **Private** (ou Public si le projet est à rendre public).
3. **Ne cochez pas** « Add a README », « .gitignore » ni « license » : le projet les contient déjà.
4. Cliquer sur **Create repository**. GitHub affiche l'adresse du dépôt, par exemple `https://github.com/votre-compte/smart-bus.git`.

### Étape 2 : envoyer le squelette (Personne A)
Dézippez `smart-bus-squelette.zip`, ouvrez un terminal dans le dossier `smart-bus`, puis :
```bash
cp .env.example .env                       # crée votre configuration locale
git init
git add .
git status                                 # vérifier que .env N'APPARAÎT PAS dans la liste
git commit -m "chore: structure initiale du projet"
git branch -M main
git remote add origin https://github.com/votre-compte/smart-bus.git
git push -u origin main
```
Si GitHub demande une authentification, utilisez GitHub Desktop, GitHub CLI (`gh auth login`) ou un Personal Access Token à la place du mot de passe.

### Étape 3 : inviter l'autre personne (Personne A)
Dépôt GitHub, onglet **Settings**, puis **Collaborators**, puis **Add people**. La personne B accepte l'invitation reçue par e-mail.

### Étape 4 : récupérer le projet (Personne B)
```bash
git clone https://github.com/votre-compte/smart-bus.git
cd smart-bus
cp .env.example .env
```

### Étape 5 : protéger la branche main (Personne A, recommandé)
**Settings**, puis **Branches**, puis **Add branch ruleset** (ou *Add rule*) pour `main` : exiger une Pull Request avant fusion. Cette option dépend de votre offre GitHub pour les dépôts privés ; si elle n'est pas disponible, appliquez simplement la règle « on ne pousse jamais directement sur main ».

### Étape 6 : organiser le travail
- Onglet **Issues** : créer 4 issues (F1, F2, F3, F4) et quelques issues « socle ».
- Onglet **Projects** : créer un tableau Kanban (À faire, En cours, En revue, Terminé) et y ajouter les issues.

## 4. Workflow Git quotidien (à deux)

```bash
git switch main
git pull                                    # toujours partir de la version à jour
git switch -c feature/f1-arrets-proches     # une branche par fonctionnalité

# ... coder, tester ...
git add .
git commit -m "feat(f1): requête des arrêts proches avec ST_DWithin"
git push -u origin feature/f1-arrets-proches
```
Ensuite, sur GitHub : **Compare & pull request**, remplir le modèle, demander à l'autre de relire, puis **Merge**. Retour à `git switch main && git pull`.

Conventions :
- Branches : `feature/...`, `fix/...`, `docs/...`.
- Messages de commit : `feat:` (nouveauté), `fix:` (correction), `docs:`, `chore:`.
- Petits commits fréquents, un commit = une étape qui fonctionne.
- Ne jamais commiter `.env`, mots de passe ou clés d'API (si c'est arrivé : changez le secret immédiatement, supprimer le fichier ne suffit pas).
- Pour éviter les conflits : Personne A travaille dans `sql/`, `simulator/`, `docker-compose.yml` ; Personne B dans `backend/` et `frontend/`.

## 5. Par quoi commencer (jour 1, dans cet ordre)

1. **Dépôt GitHub + squelette** (30 min) : étapes 0 à 4 ci-dessus.
2. **Lancer l'infrastructure** (30 min, chacun) :
   ```bash
   docker compose up -d
   docker compose ps
   docker exec -it smartbus-postgis psql -U smartbus -d smartbus -c "SELECT id, nom FROM arrets;"
   ```
   Vous devez voir 4 arrêts. Ouvrez aussi Kafka UI sur http://localhost:8081.
3. **Valider le contrat d'API** (30 min, ensemble) : relire le tableau de la section 2 et corriger si besoin.
4. **Chacun son socle** (le reste de la journée) :
   - Personne A : tester les requêtes de `docs/Smart_Bus_Cahier_des_charges.docx` (sections 7.1 et 7.2) dans psql, avec des coordonnées proches de vos arrêts ; remplacer les données de démo par celles de votre ville.
   - Personne B : générer le backend (voir `backend/README.md`) et le front (voir `frontend/README.md`), afficher une carte Leaflet vide, puis un endpoint `/api/stops/nearby` qui renvoie des données factices.
5. **Premier commit utile par personne** sur une branche, Pull Request relue par l'autre.
6. **Fin de journée (10 min)** : chacun explique à l'autre ce qu'il a écrit.

Ensuite : J2 = F1 (arrêts proches), J3 = Kafka et simulateur, J4 = temps réel, J5 = notifications et itinéraire, J6 = finalisation (voir le cahier des charges, section 11).

## 6. Pièges fréquents au démarrage
- `.env` apparaît dans `git status` : vérifier que le fichier `.gitignore` est bien à la racine, avant le premier `git add`.
- Le schéma SQL ne se recrée pas : `init.sql` ne s'exécute qu'au tout premier démarrage du volume. Pour repartir de zéro : `docker compose down -v` puis `docker compose up -d`.
- Port déjà utilisé (5432, 9092, 8081) : arrêter l'autre service ou changer le port à gauche dans `docker-compose.yml`.
- Coordonnées inversées : `ST_MakePoint(longitude, latitude)`.
