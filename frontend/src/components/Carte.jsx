import { MapContainer, TileLayer, Marker, Popup, Circle, CircleMarker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// Correction connue : avec Vite, les icônes par défaut de Leaflet ne s'affichent pas sans ceci.
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

// Recentre la carte quand la position change.
function Recentrer({ position }) {
  const map = useMap()
  map.setView([position.lat, position.lon], map.getZoom())
  return null
}

// Un clic sur la carte définit la nouvelle position de l'utilisateur.
function ClicCarte({ onClic }) {
  useMapEvents({
    click(e) {
      onClic({ lat: e.latlng.lat, lon: e.latlng.lng })
    },
  })
  return null
}

export default function Carte({ position, rayon, arrets, onChoisirPosition, onChoisirArret }) {
  return (
    <MapContainer center={[position.lat, position.lon]} zoom={16} className="carte">
      <TileLayer
        attribution='&copy; contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Recentrer position={position} />
      <ClicCarte onClic={onChoisirPosition} />

      {/* Position de l'utilisateur (point bleu) et rayon de recherche */}
      <CircleMarker center={[position.lat, position.lon]} radius={8} pathOptions={{ color: '#1f4e79', fillOpacity: 1 }} />
      <Circle center={[position.lat, position.lon]} radius={rayon} pathOptions={{ color: '#2e75b6', fillOpacity: 0.05 }} />

      {/* Arrêts proches */}
      {arrets.map((a) => (
        <Marker
          key={a.id}
          position={[a.lat, a.lon]}
          eventHandlers={{ click: () => onChoisirArret(a) }}
        >
          <Popup>
            <strong>{a.nom}</strong>
            <br />
            {Math.round(a.distanceM)} m
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
