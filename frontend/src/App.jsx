import { useEffect, useState } from 'react'
import Carte from './components/Carte'
import ListeArrets from './components/ListeArrets'
import { fetchArretsProches } from './services/api'
import { useGeolocation } from './hooks/useGeolocation'
import { DEFAULT_POSITION, DEFAULT_RADIUS } from './config'

export default function App() {
  const [position, setPosition] = useState(DEFAULT_POSITION)
  const [rayon, setRayon] = useState(DEFAULT_RADIUS)
  const [arrets, setArrets] = useState([])
  const [arretChoisi, setArretChoisi] = useState(null)
  const [erreur, setErreur] = useState(null)
  const { localiser, erreurGeo } = useGeolocation(setPosition)

  // À chaque changement de position ou de rayon : on redemande les arrêts au backend.
  useEffect(() => {
    let annule = false
    fetchArretsProches(position.lat, position.lon, rayon)
      .then((donnees) => {
        if (!annule) {
          setArrets(donnees)
          setErreur(null)
        }
      })
      .catch((e) => {
        if (!annule) setErreur(e.message)
      })
    return () => {
      annule = true
    }
  }, [position, rayon])

  return (
    <div className="app">
      <aside className="panneau">
        <h1>Smart Bus</h1>

        <div className="controles">
          <button onClick={localiser}>Utiliser ma position</button>
          <label>
            Rayon :
            <select value={rayon} onChange={(e) => setRayon(Number(e.target.value))}>
              <option value={200}>200 m</option>
              <option value={500}>500 m</option>
              <option value={1000}>1 km</option>
              <option value={2000}>2 km</option>
            </select>
          </label>
        </div>
        <p className="aide">Astuce : cliquez sur la carte pour placer votre position.</p>

        {erreurGeo && <p className="erreur">Géolocalisation : {erreurGeo}</p>}
        {erreur && <p className="erreur">{erreur}. Le backend est-il lancé ?</p>}

        <h2>Arrêts proches ({arrets.length})</h2>
        <ListeArrets arrets={arrets} arretChoisi={arretChoisi} onChoisir={setArretChoisi} />

        {arretChoisi && (
          <div className="detail">
            <h2>Arrêt sélectionné</h2>
            <p><strong>{arretChoisi.nom}</strong></p>
            <p>À {Math.round(arretChoisi.distanceM)} m de vous</p>
            <p className="aide">Itinéraire, bus et notifications : jours suivants.</p>
          </div>
        )}
      </aside>

      <main className="zone-carte">
        <Carte
          position={position}
          rayon={rayon}
          arrets={arrets}
          onChoisirPosition={setPosition}
          onChoisirArret={setArretChoisi}
        />
      </main>
    </div>
  )
}
