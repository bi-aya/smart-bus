# Backend (Spring Boot)

Le projet Maven est déjà prêt (pom.xml, application.yml, premier endpoint). Pas besoin de Spring Initializr.

## Lancer
1. Démarrer l'infrastructure à la racine : `docker compose up -d`
2. Ouvrir CE dossier (`backend/`) dans IntelliJ IDEA (File > Open > choisir le pom.xml > Open as Project)
   ou dans VS Code (avec l'extension "Extension Pack for Java").
3. Lancer la classe `BackendApplication` (bouton Run).
   Alternative en ligne de commande, si Maven est installé : `mvn spring-boot:run`

## Tester
- http://localhost:8080/api/health  -> {"status":"ok","postgis":"..."}
- http://localhost:8080/api/stops/nearby?lat=48.853&lon=2.345&radius=500

## Rôle des packages (src/main/java/com/smartbus)
- controller/  : endpoints REST (reçoit les requêtes du front)
- service/     : logique métier (vérifications, proximité, notifications)
- repository/  : requêtes SQL/PostGIS
- kafka/       : consommateur du topic `bus.positions` (jour 3)
- model/       : classes de données
- config/      : configuration (CORS, WebSocket, Kafka)

## Mot de passe de la base
Par défaut le backend utilise l'utilisateur et le mot de passe `smartbus`.
Si vous avez mis un autre mot de passe dans `.env`, voir docs/JOUR1.md (section Dépannage).
