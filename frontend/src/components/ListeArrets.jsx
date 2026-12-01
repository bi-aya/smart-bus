// Liste des arrêts proches, déjà triés par distance par le backend.
export default function ListeArrets({ arrets, arretChoisi, onChoisir }) {
  if (arrets.length === 0) {
    return <p className="vide">Aucun arrêt dans ce rayon. Cliquez sur la carte pour changer de position.</p>
  }
  return (
    <ul className="liste">
      {arrets.map((a) => (
        <li
          key={a.id}
          className={arretChoisi?.id === a.id ? 'choisi' : ''}
          onClick={() => onChoisir(a)}
        >
          <strong>{a.nom}</strong>
          <span>{Math.round(a.distanceM)} m</span>
        </li>
      ))}
    </ul>
  )
}
