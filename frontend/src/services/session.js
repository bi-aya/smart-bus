// Identifiant anonyme de l'utilisateur (pas de compte dans ce projet).
// Il est conservé dans le navigateur pour retrouver ses arrêts suivis après un rechargement de la page.
const CLE = 'smartbus-session'

export function getSessionId() {
  try {
    let id = localStorage.getItem(CLE)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(CLE, id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}
