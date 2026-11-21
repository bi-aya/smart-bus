import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Tooltip, Circle, Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { couleurLigne } from '../couleurs'

const nettoyer = (t) => String(t).replace(/[^\w-]/g, '')

function iconeArret(arret, choisi) {
  const couleur = arret.lignes && arret.lignes.length ? couleurLigne(arret.lignes[0]) : '#6b7280'
  const t = choisi ? 26 : 16
  return L.divIcon({
    className: 'pt-vide',
    html: `<span class="pt-arret ${choisi ? 'choisi' : ''}" style="background:${couleur}"></span>`,
    iconSize: [t, t],
    iconAnchor: [t / 2, t / 2],
  })
}

function iconeBus(bus) {
  return L.divIcon({
    className: 'pt-vide',
    html: `<span class="pt-bus ${bus.fraicheur}" style="background:${couleurLigne(bus.ligne)}">🚌 ${nettoyer(bus.ligne)}</span>`,
    iconSize: [62, 26],
    iconAnchor: [31, 13],
  })
}

const iconeUtilisateur = L.divIcon({
  className: 'pt-vide',
  html: '<span class="pt-user"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

// Déplace la carte (avec une petite animation) quand "cible" change.
function Cible({ cible }) {
  const map = useMap()
  useEffect(() => {
    if (cible) map.flyTo([cible.lat, cible.lon], cible.zoom ?? map.getZoom(), { duration: 0.8 })
  }, [cible, map])
  return null
}

// Un clic sur la carte définit la position de l'utilisateur.
function ClicCarte({ onClic }) {
  useMapEvents({
    click(e) {
      onClic({ lat: e.latlng.lat, lon: e.latlng.lng })
    },
  })
  return null
}

export default function Carte({
  position, rayon, arrets, arretChoisi, bus, lignes, itineraire, cible,
  onChoisirPosition, onChoisirArret, onChoisirBus,
}) {
  return (
    <MapContainer center={[position.lat, position.lon]} zoom={14} className="carte" zoomControl={false}>
      <TileLayer
        attribution='&copy; contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Cible cible={cible} />
      <ClicCarte onClic={onChoisirPosition} />

      {/* Tracé des lignes */}
      {lignes.map((l) => (
        <Polyline key={l.code} positions={l.trace} pathOptions={{ color: couleurLigne(l.code), weight: 4, opacity: 0.55 }} />
      ))}

      {/* Rayon de recherche et position de l'utilisateur */}
      <Circle center={[position.lat, position.lon]} radius={rayon} pathOptions={{ color: '#2563eb', weight: 1, fillOpacity: 0.05 }} />
      <Marker position={[position.lat, position.lon]} icon={iconeUtilisateur} interactive={false} />

      {/* Itinéraire à pied vers l'arrêt choisi */}
      {itineraire && <Polyline positions={itineraire.trace} pathOptions={{ color: '#dc2626', weight: 3, dashArray: '6 8' }} />}

      {/* Arrêts */}
      {arrets.map((a) => (
        <Marker
          key={`arret-${a.id}`}
          position={[a.lat, a.lon]}
          icon={iconeArret(a, arretChoisi?.id === a.id)}
          eventHandlers={{ click: () => onChoisirArret(a) }}
        >
          <Tooltip direction="top" offset={[0, -8]}>{a.nom}</Tooltip>
        </Marker>
      ))}

      {/* Bus */}
      {bus.map((b) => (
        <Marker
          key={`bus-${b.id}`}
          position={[b.lat, b.lon]}
          icon={iconeBus(b)}
          eventHandlers={{ click: () => onChoisirBus(b) }}
        >
          <Tooltip direction="top" offset={[0, -12]}>
            {b.immatriculation} · il y a {b.ageS} s
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  )
}
