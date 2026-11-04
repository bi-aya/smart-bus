# Frontend (React + Leaflet)

Le projet est déjà prêt : pas besoin de `npm create vite`.

## Lancer
```bat
cd frontend
npm install
npm run dev
```
Puis ouvrir http://localhost:5173 (le backend doit tourner sur le port 8080).

## Rôle des dossiers (src/)
- components/ : Carte (Leaflet), ListeArrets
- services/   : appels à l'API du backend (api.js)
- hooks/      : géolocalisation (useGeolocation.js)
- config.js   : position de départ et rayon (à adapter à votre ville)

## Utilisation
- Cliquer sur la carte : place votre position.
- "Utiliser ma position" : géolocalisation du navigateur.
- Cliquer sur un arrêt (liste ou carte) : affiche son détail.
