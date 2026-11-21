import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchBus } from '../services/api'

// Hook temps réel :
//  1. charge la liste initiale des bus (GET /api/buses) ;
//  2. ouvre une connexion SSE (EventSource) : le serveur pousse chaque nouvelle position ("bus")
//     et les notifications destinées à cette session ("alert") ;
//  3. calcule l'âge de chaque position chaque seconde (récente si moins de 30 s).
// Remarque : l'âge est calculé avec l'horloge du navigateur ; en développement, tout tourne sur la même machine.
export function useTempsReel(sessionId) {
  const [bus, setBus] = useState([])
  const [alertes, setAlertes] = useState([])
  const [connecte, setConnecte] = useState(false)
  const [maintenant, setMaintenant] = useState(Date.now())

  // Liste initiale
  useEffect(() => {
    fetchBus()
      .then((liste) => setBus(liste.map((b) => ({ ...b, majLeMs: Date.parse(b.majLe) }))))
      .catch(() => {})
  }, [])

  // Horloge : met à jour l'âge des positions chaque seconde
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(Date.now()), 1000)
    return () => clearInterval(minuteur)
  }, [])

  // Flux temps réel
  useEffect(() => {
    const source = new EventSource(`/api/stream?sessionId=${encodeURIComponent(sessionId)}`)
    source.onopen = () => setConnecte(true)
    source.onerror = () => setConnecte(false)   // le navigateur se reconnecte tout seul

    source.addEventListener('bus', (e) => {
      const p = JSON.parse(e.data)
      const maj = { id: p.busId, ligne: p.ligneCode, lat: p.lat, lon: p.lon, vitesse: p.vitesse, majLeMs: Date.parse(p.timestamp) }
      setBus((prec) => {
        const i = prec.findIndex((b) => b.id === p.busId)
        if (i === -1) {
          return [...prec, { immatriculation: `BUS-${String(p.busId).padStart(3, '0')}`, ...maj }]
        }
        const copie = [...prec]
        copie[i] = { ...copie[i], ...maj }
        return copie
      })
    })

    source.addEventListener('alert', (e) => {
      const a = JSON.parse(e.data)
      setAlertes((prec) => [{ ...a, cle: `${Date.now()}-${Math.random()}` }, ...prec].slice(0, 5))
    })

    return () => source.close()
  }, [sessionId])

  const fermerAlerte = useCallback((cle) => {
    setAlertes((prec) => prec.filter((a) => a.cle !== cle))
  }, [])

  const busAffiches = useMemo(
    () =>
      bus.map((b) => {
        const ageS = Math.max(0, Math.round((maintenant - b.majLeMs) / 1000))
        return { ...b, ageS, fraicheur: ageS < 30 ? 'recente' : 'ancienne' }
      }),
    [bus, maintenant],
  )

  return { bus: busAffiches, alertes, fermerAlerte, connecte }
}
