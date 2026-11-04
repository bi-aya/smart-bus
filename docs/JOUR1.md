# Jour 1 : socle du projet (étape par étape, Windows)

Objectif de la journée : **les deux machines affichent la carte avec les arrêts proches**, venant de PostGIS via le backend.

## 0. Prérequis (chacun)
```bat
git --version
docker --version
java -version       (17 ou plus)
node --version      (18 ou plus)
```
Lancer **Docker Desktop** et attendre qu'il soit prêt (icône verte).

## 1. Récupérer ce socle dans le dépôt (Personne A, une fois)
1. Extraire `smart-bus-jour1.zip` **par-dessus** votre dossier `smart-bus` (accepter le remplacement des fichiers). Le zip ne contient ni `.env` ni `.git`, donc rien d'important n'est écrasé.
2. Créer le fichier `.env` s'il n'existe pas : `copy .env.example .env`
3. Sur une branche :
   ```bat
   git switch -c feature/socle-jour1
   git add .
   git status
   git commit -m "feat: socle jour 1 (backend, frontend, topic Kafka)"
   git push -u origin feature/socle-jour1
   ```
4. Sur GitHub : ouvrir la Pull Request, la faire relire par Personne B, fusionner. Puis les deux : `git switch main` et `git pull`.

## 2. Infrastructure (chacun)
```bat
docker compose up -d
docker compose ps
```
Attendu : `smartbus-postgis` et `smartbus-kafka` en "running" (`smartbus-kafka-init` s'arrête tout seul : c'est normal).

Vérifications :
```bat
docker exec -it smartbus-postgis psql -U smartbus -d smartbus -c "SELECT id, nom FROM arrets;"
docker logs smartbus-kafka-init
```
- 4 arrêts affichés.
- Le log se termine par "Topic bus.positions prêt."
- http://localhost:8081 (Kafka UI) : Topics > `bus.positions` avec 3 partitions.

## 3. Backend (Personne B, puis Personne A pour vérifier)
1. IntelliJ IDEA : File > Open > choisir `backend/pom.xml` > Open as Project (attendre le téléchargement Maven).
2. Lancer `BackendApplication` (clic droit > Run).
3. Tester dans le navigateur :
   - http://localhost:8080/api/health : doit afficher `"status":"ok"` et la version de PostGIS.
   - http://localhost:8080/api/stops/nearby?lat=48.853&lon=2.345&radius=500 : liste JSON d'arrêts.

## 4. Frontend
```bat
cd frontend
npm install
npm run dev
```
Ouvrir http://localhost:5173 : carte, arrêts proches, liste triée par distance. Cliquer sur la carte déplace votre position.

## 5. Points de contrôle de fin de jour 1
- [ ] Dépôt GitHub partagé, branche `main` à jour chez les deux
- [ ] `docker compose up -d` : PostGIS et Kafka tournent chez les deux
- [ ] 4 arrêts dans la base, topic `bus.positions` visible dans Kafka UI
- [ ] `/api/health` répond ok
- [ ] La carte affiche les arrêts et la liste
- [ ] Chacun a expliqué à l'autre son code du jour (10 min)

## 6. Adapter les données à votre ville
1. Modifier les coordonnées dans `sql/init.sql` (longitude, latitude) et dans `frontend/src/config.js` (lat, lon).
2. Recréer la base : `docker compose down -v` puis `docker compose up -d`.

## Dépannage
- **"password authentication failed"** : le mot de passe du backend ne correspond pas à celui de `.env`. Soit mettre `POSTGRES_PASSWORD=smartbus` dans `.env` puis `docker compose down -v` et `docker compose up -d`, soit définir la variable avant de lancer le backend (IntelliJ : Run > Edit Configurations > Environment variables : `POSTGRES_PASSWORD=votre_mot_de_passe`). Rappel : le mot de passe n'est pris en compte qu'à la toute première création de la base.
- **Le front affiche "Le backend est-il lancé ?"** : lancer `BackendApplication`, vérifier http://localhost:8080/api/health.
- **Aucun arrêt dans la liste** : votre position est loin des arrêts de démo. Cliquez sur la carte près des arrêts, ou adaptez les données (section 6).
- **Port déjà utilisé (5432, 9092, 8080, 8081, 5173)** : arrêter l'autre programme ou changer le port.
- **Les marqueurs n'apparaissent pas** : vérifier que `leaflet/dist/leaflet.css` est bien importé dans `main.jsx` (c'est le cas dans ce socle).
- **`docker compose` introuvable** : Docker Desktop n'est pas lancé ou pas installé.
