// Tous les appels au backend sont regroupés ici.
// Le proxy de Vite transmet /api/... à http://localhost:8080

export async function fetchArretsProches(lat, lon, rayon) {
  const reponse = await fetch(`/api/stops/nearby?lat=${lat}&lon=${lon}&radius=${rayon}`)
  if (!reponse.ok) {
    throw new Error(`Erreur de l'API (code ${reponse.status})`)
  }
  return reponse.json()
}
