# Frontend (React + Leaflet)

## Créer le projet
Depuis la racine du dépôt :
  npm create vite@latest frontend-tmp -- --template react
Puis copier le contenu de `frontend-tmp/` dans `frontend/` (fusionner avec les dossiers existants)
et supprimer `frontend-tmp/`. Ensuite, dans `frontend/` :
  npm install
  npm install leaflet react-leaflet

## Rôle des dossiers (src/)
- components/ : Carte, ListeArrets, DetailArret, MarqueurBus, Alerte...
- services/   : appels à l'API du backend (fetch) et WebSocket
- hooks/      : logique réutilisable (géolocalisation, bus en temps réel)

## Lancer
  npm run dev
