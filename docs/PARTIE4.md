# Partie 4 : nouvelle interface et données de Casablanca + Mohammedia

## Ce qui change

### Interface
- **Panneau à 3 onglets** : Arrêts, Bus, Suivis. Un parcours clair : 1) choisir une ville ou cliquer sur la carte, 2) ouvrir un arrêt, 3) « Suivre cet arrêt ».
- **Boutons de ville** (Casablanca, Mohammedia) : la carte s'y déplace en douceur.
- **Cartes d'arrêt lisibles** : nom, distance, temps de marche, pastilles de lignes colorées, cloche si l'arrêt est suivi.
- **Filtre par nom** et **rayon en un clic** (500 m, 1 km, 2 km, 5 km).
- **Fiche d'un arrêt** : lignes, distance et temps à pied, **bus de la ligne avec leur distance à l'arrêt**, choix du seuil d'alerte en un clic, gros bouton « Suivre cet arrêt ».
- **Carte** : tracé de chaque ligne dans sa couleur, arrêts colorés selon leur ligne, bus avec leur code de ligne, position de l'utilisateur animée, bouton « Ma position ». Sur téléphone : carte en haut, panneau en bas.
- **Pastille « en direct / hors ligne »** pour l'état du temps réel.

### Données
- **14 lieux repères** (11 à Casablanca, 3 à Mohammedia) et **5 lignes** :

| Ligne | Parcours |
|---|---|
| L1 | Casa-Voyageurs, Marché Central, Place des Nations Unies, Casa-Port, Mosquée Hassan II |
| L2 | Gare Oasis, Maârif (Twin Center), Parc de la Ligue Arabe, Place des Nations Unies |
| L3 | Mosquée Hassan II, Corniche Aïn Diab, Morocco Mall |
| L4 | Mohammedia : Gare, FST, Plage |
| L5 | Casa-Voyageurs, Aïn Sebaâ, Gare Mohammedia (liaison express) |

- **8 bus** simulés (2 sur L1, L4 et L5, 1 sur L2 et L3).
- Les arrêts sont **rattachés automatiquement aux lignes** par PostGIS (`ST_DWithin` à 400 m du tracé et `ST_LineLocatePoint` pour l'ordre) : `sql/rattacher_arrets_aux_lignes.sql`.
- Nouveau endpoint `GET /api/lines` (tracés) ; `/api/stops/nearby` renvoie maintenant les lignes de chaque arrêt.

**Fiabilité des coordonnées :** les gares Casa-Voyageurs, Casa-Port, Oasis et Mohammedia viennent de Wikipedia. Les autres lieux sont approximatifs (100 à 500 m) : ce sont des repères de démonstration, pas les arrêts officiels. Corrigez-les dans `sql/donnees_demo.sql` si un marqueur est mal placé.

## Mise en place (projet déjà installé)
1. Extrais `smart-bus-complet.zip` par-dessus ton dossier (tu peux supprimer les anciens fichiers `frontend/src/components/ListeArrets.jsx`, `frontend/src/hooks/useBus.js` et `sql/donnees_casablanca.sql` s'ils existent encore).
2. Arrête le backend, puis recharge les données :
   ```bat
   set PGCLIENTENCODING=UTF8
   "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -f sql\donnees_demo.sql
   ```
   Ce script vide les tables de données puis les remplit (pas besoin de recréer la base).
3. Relance le backend (nouveaux endpoints) : `/api/lines` doit répondre avec 5 lignes, `/api/buses` avec 8 bus.
4. Le front se met à jour tout seul (`npm run dev` déjà lancé) ; sinon recharge la page, avec Ctrl+F5.

## Beaucoup plus d'arrêts : import OpenStreetMap (optionnel)
OpenStreetMap contient des centaines d'arrêts réels autour de Casablanca et Mohammedia. Le script `tools/importer-osm.mjs` les récupère et génère le SQL :

```bat
node tools\importer-osm.mjs
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -f sql\donnees_osm.sql
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d smartbus -f sql\rattacher_arrets_aux_lignes.sql
```
- Le script interroge l'API Overpass (connexion Internet requise, 10 à 60 secondes). Si le serveur répond une erreur, réessaie plus tard, ou enregistre une réponse depuis overpass-turbo.eu puis lance `node tools\importer-osm.mjs --fichier reponse.json`.
- Les arrêts importés se rattachent aux lignes passant à moins de 400 m de leur tracé ; les autres restent des arrêts « sans ligne » (visibles en gris, sans alerte possible).
- Le tracé des lignes de la démo est en **lignes droites** entre leurs repères : il ne suit pas les rues. Les vraies lignes de bus d'OpenStreetMap (relations de routes) ne sont pas importées.
- Je n'ai pas pu tester la requête réseau ici (seulement le traitement d'une réponse simulée) : si une erreur apparaît, envoie-moi le message.
- À conserver dans le rapport : « Données © contributeurs OpenStreetMap (licence ODbL) ».

## Tests
| # | Test | Attendu |
|---|---|---|
| 1 | Page d'accueil | Panneau avec 3 onglets, carte de Casablanca avec 5 lignes colorées et des arrêts |
| 2 | Bouton **Mohammedia** | La carte s'y déplace ; la liste montre la Gare, la FST, la Plage (rayon 1 km à agrandir si besoin) |
| 3 | Clic sur un arrêt de la liste | Fiche avec lignes, distance, minutes à pied, bus de la ligne |
| 4 | Onglet **Bus** | 8 bus avec pastille de ligne ; un clic centre la carte dessus |
| 5 | **Suivre cet arrêt** (seuil 2 km) | Le bouton devient « Ne plus suivre » ; l'onglet Suivis compte 1 ; une alerte s'affiche à l'approche d'un bus |
| 6 | SQL `SELECT a.nom, l.code FROM ligne_arrets la JOIN arrets a ON a.id=la.arret_id JOIN lignes l ON l.id=la.ligne_id ORDER BY l.code, la.ordre;` | Les arrêts de chaque ligne, dans l'ordre |

## Dépannage
| Symptôme | Solution |
|---|---|
| Aucune ligne dessinée sur la carte | Vérifier `http://localhost:8080/api/lines` ; relancer le backend |
| Arrêts sans pastille de ligne | `donnees_demo.sql` non rejoué, ou lancer `rattacher_arrets_aux_lignes.sql` |
| Peu de bus | Relancer le backend après `donnees_demo.sql` (le simulateur lit les bus au démarrage) |
| Marqueur mal placé | Corriger les coordonnées (longitude, latitude) dans `sql/donnees_demo.sql`, rejouer le script |
| L'ancienne interface s'affiche | Ctrl+F5 dans le navigateur ; vérifier que `npm run dev` tourne dans `frontend` |
