// Tous les appels au backend sont regroupés ici.
// Le proxy de Vite transmet /api/... à http://localhost:8080

async function lireJson(reponse) {
  if (!reponse.ok) {
    throw new Error(`Erreur de l'API (code ${reponse.status})`)
  }
  return reponse.json()
}

export async function fetchArretsProches(lat, lon, rayon) {
  return lireJson(await fetch(`/api/stops/nearby?lat=${lat}&lon=${lon}&radius=${rayon}`))
}

export async function fetchArretDetail(id) {
  return lireJson(await fetch(`/api/stops/${id}`))
}

export async function fetchBus() {
  return lireJson(await fetch('/api/buses'))
}

export async function fetchLignes() {
  return lireJson(await fetch('/api/lines'))
}

export async function fetchItineraire(fromLat, fromLon, stopId) {
  return lireJson(await fetch(`/api/route?fromLat=${fromLat}&fromLon=${fromLon}&stopId=${stopId}`))
}

export async function fetchSuivis(sessionId) {
  return lireJson(await fetch(`/api/follows?sessionId=${encodeURIComponent(sessionId)}`))
}

export async function suivreArret(sessionId, stopId, thresholdM) {
  const reponse = await fetch('/api/follows', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, stopId, thresholdM }),
  })
  return lireJson(reponse)
}

export async function arreterSuivi(sessionId, stopId) {
  const reponse = await fetch(
    `/api/follows?sessionId=${encodeURIComponent(sessionId)}&stopId=${stopId}`,
    { method: 'DELETE' },
  )
  if (!reponse.ok) {
    throw new Error(`Erreur de l'API (code ${reponse.status})`)
  }
}
