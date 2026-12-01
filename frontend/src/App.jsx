import { useEffect, useMemo, useState } from 'react'
import Carte from './components/Carte'
import Alertes from './components/Alertes'
import { ListeArrets, ListeBus, ListeSuivis, DetailArret } from './components/Vues'
import {
  fetchArretsProches,
  fetchArretDetail,
  fetchItineraire,
  fetchLignes,
  fetchSuivis,
  suivreArret,
  arreterSuivi,
} from './services/api'
import { getSessionId } from './services/session'
import { useGeolocation } from './hooks/useGeolocation'
import { useTempsReel } from './hooks/useTempsReel'
import { VILLES, DEFAULT_RADIUS } from './config'
import { distanceM } from './geo'

export default function App() {
  const [sessionId] = useState(getSessionId)
  const [position, setPosition] = useState({ lat: VILLES[0].lat, lon: VILLES[0].lon })
  const [rayon, setRayon] = useState(DEFAULT_RADIUS)
  const [arrets, setArrets] = useState([])
  const [lignes, setLignes] = useState([])
  const [arretChoisi, setArretChoisi] = useState(null)
  const [detail, setDetail] = useState(null)
  const [itineraire, setItineraire] = useState(null)
  const [suivis, setSuivis] = useState([])
  const [suivisDetail, setSuivisDetail] = useState([])
  const [seuil, setSeuil] = useState(500)
  const [onglet, setOnglet] = useState('arrets')
  const [recherche, setRecherche] = useState('')
  const [desservis, setDesservis] = useState(true)
  const [cible, setCible] = useState(null)
  const [erreur, setErreur] = useState(null)
  const { bus, alertes, fermerAlerte, connecte } = useTempsReel(sessionId)
  const { localiser, erreurGeo } = useGeolocation((p) => {
    setPosition(p)
    aller(p, 15)
  })

  function aller(p, zoom = 14) {
    setCible({ lat: p.lat, lon: p.lon, zoom, cle: Date.now() })
  }

  function choisirVille(ville) {
    setPosition({ lat: ville.lat, lon: ville.lon })
    setArretChoisi(null)
    setOnglet('arrets')
    aller(ville, 14)
  }

  function choisirArret(a) {
    setArretChoisi(a)
    setOnglet('arrets')
    aller(a, 16)
  }

  // Ouvrir un arrêt à partir de son identifiant (onglet Suivis)
  function ouvrirArretParId(id) {
    fetchArretDetail(id)
      .then((d) =>
        choisirArret({
          id: d.id,
          nom: d.nom,
          lat: d.lat,
          lon: d.lon,
          lignes: d.lignes,
          distanceM: distanceM(position.lat, position.lon, d.lat, d.lon),
        }),
      )
      .catch((e) => setErreur(e.message))
  }

  // Lignes (tracés) : chargées une seule fois
  useEffect(() => {
    fetchLignes().then(setLignes).catch(() => {})
  }, [])

  // Arrêts suivis par cette session
  useEffect(() => {
    fetchSuivis(sessionId).then(setSuivis).catch(() => {})
  }, [sessionId])

  useEffect(() => {
    let annule = false
    Promise.all(suivis.map((id) => fetchArretDetail(id)))
      .then((d) => {
        if (!annule) setSuivisDetail(d)
      })
      .catch(() => {})
    return () => {
      annule = true
    }
  }, [suivis])

  // Arrêts proches : redemandés à chaque changement de position ou de rayon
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

  // Arrêt choisi : détail (lignes) et itinéraire à pied
  useEffect(() => {
    if (!arretChoisi) {
      setDetail(null)
      setItineraire(null)
      return
    }
    let annule = false
    fetchArretDetail(arretChoisi.id)
      .then((d) => {
        if (!annule) setDetail(d)
      })
      .catch(() => {})
    fetchItineraire(position.lat, position.lon, arretChoisi.id)
      .then((i) => {
        if (!annule) setItineraire(i)
      })
      .catch(() => {
        if (!annule) setItineraire(null)
      })
    return () => {
      annule = true
    }
  }, [arretChoisi?.id, position])

  // Version à jour de l'arrêt choisi (distance recalculée quand la position change)
  const arretCourant = useMemo(() => {
    if (!arretChoisi) return null
    const maj = arrets.find((a) => a.id === arretChoisi.id)
    if (maj) return maj
    return { ...arretChoisi, distanceM: distanceM(position.lat, position.lon, arretChoisi.lat, arretChoisi.lon) }
  }, [arretChoisi, arrets, position])

  // Arrêts affichés sur la carte : on peut masquer ceux qu'aucune ligne ne dessert.
  const arretsCarte = useMemo(() => (desservis ? arrets.filter((a) => a.lignes.length > 0) : arrets), [arrets, desservis])

  // Arrêts de la liste : mêmes arrêts, filtrés en plus par le nom saisi.
  const arretsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return q ? arretsCarte.filter((a) => a.nom.toLowerCase().includes(q)) : arretsCarte
  }, [arretsCarte, recherche])

  // Ville la plus proche de la position (pour mettre son bouton en évidence)
  const villeActive = useMemo(() => {
    const proche = VILLES.map((v) => ({ v, d: distanceM(position.lat, position.lon, v.lat, v.lon) })).sort((x, y) => x.d - y.d)[0]
    return proche && proche.d < 20000 ? proche.v.id : null
  }, [position])

  const arretSuivi = arretCourant && suivis.includes(arretCourant.id)

  async function basculerSuivi() {
    try {
      if (arretSuivi) {
        await arreterSuivi(sessionId, arretCourant.id)
        setSuivis((s) => s.filter((id) => id !== arretCourant.id))
      } else {
        await suivreArret(sessionId, arretCourant.id, seuil)
        setSuivis((s) => [...s, arretCourant.id])
      }
      setErreur(null)
    } catch (e) {
      setErreur(e.message)
    }
  }

  async function arreterDepuisListe(id) {
    try {
      await arreterSuivi(sessionId, id)
      setSuivis((s) => s.filter((x) => x !== id))
    } catch (e) {
      setErreur(e.message)
    }
  }

  return (
    <div className="app">
      <Alertes alertes={alertes} onFermer={fermerAlerte} />

      <aside className="panneau">
        <header className="entete">
          <div className="logo">
            <span className="marque">Smart <strong>Bus</strong></span>
            <span className={`pastille ${connecte ? 'ok' : 'ko'}`} title={connecte ? 'Temps réel connecté' : 'Temps réel déconnecté'}>
              <i className="point" /> {connecte ? 'en direct' : 'hors ligne'}
            </span>
          </div>
          <div className="villes">
            {VILLES.map((v) => (
              <button key={v.id} className={`ville ${villeActive === v.id ? 'actif' : ''}`} onClick={() => choisirVille(v)}>
                {v.nom}
              </button>
            ))}
          </div>
        </header>

        <nav className="onglets" role="tablist">
          <button role="tab" className={`onglet ${onglet === 'arrets' ? 'actif' : ''}`} onClick={() => setOnglet('arrets')}>
            Arrêts
          </button>
          <button role="tab" className={`onglet ${onglet === 'bus' ? 'actif' : ''}`} onClick={() => setOnglet('bus')}>
            Bus <span className="compteur">{bus.length}</span>
          </button>
          <button role="tab" className={`onglet ${onglet === 'suivis' ? 'actif' : ''}`} onClick={() => setOnglet('suivis')}>
            Suivis <span className="compteur">{suivis.length}</span>
          </button>
        </nav>

        <div className="contenu">
          {erreurGeo && <p className="erreur">Géolocalisation : {erreurGeo}</p>}
          {erreur && <p className="erreur">{erreur}. Le backend est-il lancé ?</p>}

          {onglet === 'arrets' && !arretCourant && (
            <ListeArrets
              arrets={arretsFiltres}
              total={arrets.length}
              recherche={recherche}
              onRecherche={setRecherche}
              rayon={rayon}
              onRayon={setRayon}
              desservis={desservis}
              onDesservis={setDesservis}
              suivis={suivis}
              onChoisir={choisirArret}
            />
          )}
          {onglet === 'arrets' && arretCourant && (
            <DetailArret
              arret={arretCourant}
              detail={detail}
              itineraire={itineraire}
              bus={bus}
              suivi={arretSuivi}
              seuil={seuil}
              onSeuil={setSeuil}
              onBasculer={basculerSuivi}
              onRetour={() => setArretChoisi(null)}
            />
          )}
          {onglet === 'bus' && <ListeBus bus={bus} onChoisir={(b) => aller(b, 16)} />}
          {onglet === 'suivis' && (
            <ListeSuivis suivis={suivisDetail} onOuvrir={ouvrirArretParId} onArreter={arreterDepuisListe} />
          )}
        </div>
      </aside>

      <main className="zone-carte">
        <Carte
          position={position}
          rayon={rayon}
          arrets={arretsCarte}
          arretChoisi={arretCourant}
          bus={bus}
          lignes={lignes}
          itineraire={itineraire}
          cible={cible}
          onChoisirPosition={setPosition}
          onChoisirArret={choisirArret}
          onChoisirBus={(b) => aller(b, 16)}
        />
        <div className="outils">
          <button className="outil" onClick={localiser}>Ma position</button>
        </div>
        <div className="astuce">Cliquez sur la carte pour placer votre position</div>
      </main>
    </div>
  )
}
