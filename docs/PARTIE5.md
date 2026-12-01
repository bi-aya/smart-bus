# Partie 5 : vraies lignes et vrais arrêts (Casablanca, Mohammedia) et nouveau style

Cette partie vient de l'analyse de la vidéo d'usage : la ligne L1 de démonstration traversait le port en ligne droite, des arrêts apparaissaient en double (Place Maréchal, Place des Nations Unies), et les alertes s'empilaient sans disparaître.

## Ce qui change

### Données plus réalistes
`tools/importer-osm.mjs` importe maintenant depuis OpenStreetMap :
- **les arrêts** de bus et de tramway (y compris les quais de bus marqués `public_transport=platform`), avec **fusion des doublons** : deux arrêts du même nom à moins de 60 m (les deux sens) deviennent un seul ;
- **les lignes de bus et de tramway**, avec un **tracé qui suit les rues** (assemblage des tronçons des relations OpenStreetMap, puis simplification à 4 m) ;
- **les bus simulés** : 1 ou 2 par ligne ;
- le **rattachement des arrêts aux lignes** : un arrêt est rattaché à toute ligne passant à moins de 60 m, dans l'ordre le long du tracé.

Zones : `--zone casablanca`, `--zone mohammedia` ou par défaut les deux. Les lignes sont limitées à 15 (`--max-lignes 20` pour en avoir plus) : le tramway d'abord, puis les plus longues.

### Interface
- **En-tête en dégradé** avec l'état « en direct » (point vert qui pulse) ; le **bouton de la ville où vous vous trouvez est en blanc**.
- **Onglets en bascule à 3 segments** avec icônes (🚏 Arrêts, 🚌 Bus, 🔔 Suivis) et compteurs.
- **Boutons** : pastilles de rayon et de seuil bien visibles quand elles sont actives, bouton principal en dégradé avec ombre, bouton « Retour » en pastille, bouton « 🎯 Ma position » arrondi.
- **Interrupteur « Masquer les arrêts sans ligne »** (activé par défaut) pour désencombrer la carte.
- **Alertes** : une seule par arrêt et par bus, 3 au maximum, disparition automatique après 10 s avec une barre de temps.
- La liste affiche jusqu'à **30 arrêts** (au lieu de 20).

## Mise en place
1. Extrais `smart-bus-complet.zip` par-dessus ton dossier (ou remplace `tools\importer-osm.mjs`, `frontend\src`, et le fichier `ArretService.java`).
2. Génère les données (terminal, dossier `smart-bus`) :
   ```bat
   node tools\importer-osm.mjs
   ```
   Pour tester seulement Mohammedia : `node tools\importer-osm.mjs --zone mohammedia`.
   Le script affiche le nombre d'arrêts par ville et la liste des lignes trouvées. **Si aucune ligne n'est trouvée**, le fichier ne contient que des arrêts et les lignes de démonstration sont conservées.
3. **Arrête le backend**, puis exécute `sql\donnees_osm.sql` dans pgAdmin (Query Tool sur la base `smartbus`, ouvrir le fichier, F5). **Il vide toutes les tables de données** avant d'insérer, donc ne le lance qu'une fois par import.
4. Relance le backend, puis recharge la page avec Ctrl+F5 : `http://localhost:8080/api/lines` doit lister les lignes importées, `http://localhost:8080/api/buses` les bus.
5. Retour aux données de démonstration à tout moment : `sql\donnees_demo.sql`.

Si Overpass ne répond pas, utilise la méthode manuelle (overpass-turbo.eu, export JSON puis `--fichier reponse.json`). Dans ce cas, colle dans overpass-turbo la requête de `requete()` du script (arrêts et relations de lignes).

## Tester à Mohammedia
- Sur ton **ordinateur** : bouton « Mohammedia », puis « 🎯 Ma position » (la géolocalisation fonctionne sur `localhost`), ou clique sur la carte à l'endroit où tu te trouves.
- Sur ton **téléphone** : il faut ouvrir l'application depuis une adresse sécurisée (https). Une adresse du type `http://192.168.x.x:5173` fonctionne pour l'affichage, mais le navigateur y **bloque la géolocalisation** ; dans ce cas, place ta position en touchant la carte.
- Les **bus restent simulés** : tu testes les arrêts réels, les lignes et la logique de proximité, pas de vrais bus.
- Compare le nombre d'arrêts affichés pour Mohammedia avec ce que tu vois dans la rue : OpenStreetMap est complet sur certaines zones et lacunaire sur d'autres. Tu peux corriger ou compléter sur openstreetmap.org (les arrêts ajoutés seront repris au prochain import).

## Limites
- Le tracé suit les rues telles que cartographiées dans OpenStreetMap ; si une relation est mal ordonnée, le tracé peut avoir un raccord en ligne droite.
- Un arrêt hors de toute ligne importée apparaît sans ligne (masqué par défaut).
- Le réseau de bus de Casablanca et de Mohammedia est inégalement cartographié dans OpenStreetMap : le nombre de lignes obtenues peut être faible.
- Je n'ai pas pu tester l'appel réseau vers Overpass, seulement le traitement d'une réponse simulée.
