# Backend (Spring Boot)

## Créer le projet
1. Aller sur https://start.spring.io
2. Project : Maven, Language : Java, Java 17 ou plus
3. Group : `com.smartbus`, Artifact : `backend`
4. Dépendances : Spring Web, Spring Data JPA (ou JDBC API), PostgreSQL Driver,
   Spring for Apache Kafka, WebSocket, Validation
5. Générer, dézipper, puis copier le contenu DANS ce dossier `backend/`
   (le pom.xml doit se retrouver ici, à côté de ce README).

## Rôle des packages (src/main/java/com/smartbus)
- controller/  : endpoints REST (reçoit les requêtes du front)
- service/     : logique métier (proximité, notifications, anti-doublon)
- repository/  : requêtes SQL/PostGIS
- kafka/       : consommateur du topic `bus.positions`
- model/       : classes de données (Arret, Bus, Position...)
- config/      : configuration (CORS, WebSocket, Kafka)

## Lancer
`./mvnw spring-boot:run` (après `docker compose up -d` à la racine)
