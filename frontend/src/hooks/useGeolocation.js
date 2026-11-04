import { useState } from 'react'

// Hook : demande la position GPS du navigateur quand on appelle localiser().
// Le navigateur affiche une fenêtre de permission à l'utilisateur.
export function useGeolocation(onPosition) {
  const [erreurGeo, setErreurGeo] = useState(null)

  function localiser() {
    if (!navigator.geolocation) {
      setErreurGeo("La géolocalisation n'est pas disponible dans ce navigateur.")
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setErreurGeo(null)
        onPosition({ lat: p.coords.latitude, lon: p.coords.longitude })
      },
      (err) => setErreurGeo(err.message),
    )
  }

  return { localiser, erreurGeo }
}
