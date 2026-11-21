// Notifications affichées en haut à droite de l'écran.
export default function Alertes({ alertes, onFermer }) {
  if (alertes.length === 0) {
    return null
  }
  return (
    <div className="alertes">
      {alertes.map((a) => (
        <div key={a.cle} className="alerte">
          <div>
            <strong>🚌 Le bus approche de votre arrêt !</strong>
            <br />
            {a.arretNom} · ligne {a.ligne} · à {Math.round(a.distanceM)} m
          </div>
          <button className="fermer" onClick={() => onFermer(a.cle)} aria-label="Fermer">
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
