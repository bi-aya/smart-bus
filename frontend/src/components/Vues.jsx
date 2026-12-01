import BadgeLigne from './BadgeLigne'
import { distanceM, formatDistance, minutesMarche } from '../geo'

const RAYONS = [500, 1000, 2000, 5000]
const SEUILS = [300, 500, 1000, 2000]
const libelle = (m) => (m >= 1000 ? `${m / 1000} km` : `${m} m`)

/* ---------- Onglet "Arrêts" : liste ---------- */
export function ListeArrets({ arrets, total, recherche, onRecherche, rayon, onRayon, desservis, onDesservis, suivis, onChoisir }) {
  return (
    <div>
      <input
        className="recherche"
        type="search"
        placeholder="Filtrer par nom d'arrêt…"
        value={recherche}
        onChange={(e) => onRecherche(e.target.value)}
      />
      <div className="chips">
        <span className="chips-titre">Rayon</span>
        {RAYONS.map((r) => (
          <button key={r} className={`chip ${r === rayon ? 'actif' : ''}`} onClick={() => onRayon(r)}>
            {libelle(r)}
          </button>
        ))}
      </div>
      <label className="interrupteur">
        <input type="checkbox" checked={desservis} onChange={(e) => onDesservis(e.target.checked)} />
        <span className="curseur" />
        Masquer les arrêts sans ligne
      </label>
      <p className="compte">
        {arrets.length} arrêt{arrets.length > 1 ? 's' : ''}
        {recherche ? ` sur ${total}` : ' près de votre position'}
      </p>

      {arrets.length === 0 ? (
        <div className="vide">
          <strong>Aucun arrêt à afficher.</strong>
          <p>
            Agrandissez le rayon, changez de ville avec les boutons en haut, ou cliquez sur la carte pour placer
            votre position.
          </p>
        </div>
      ) : (
        <ul className="cartes">
          {arrets.map((a) => (
            <li key={a.id} className="carte-arret" onClick={() => onChoisir(a)}>
              <div className="ligne-titre">
                <strong>{a.nom}</strong>
                {suivis.includes(a.id) && <span className="etiquette-suivi">Suivi actif</span>}
              </div>
              <div className="ligne-infos">
                <span>{formatDistance(a.distanceM)}</span>
                <span>{minutesMarche(a.distanceM)} min à pied</span>
                <span className="badges">
                  {a.lignes.length === 0 ? <span className="gris">sans ligne</span> : a.lignes.map((c) => <BadgeLigne key={c} code={c} />)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- Détail d'un arrêt ---------- */
export function DetailArret({ arret, detail, itineraire, bus, suivi, seuil, onSeuil, onBasculer, onRetour }) {
  const lignes = detail ? detail.lignes : arret.lignes
  const prochains = bus
    .filter((b) => lignes.includes(b.ligne))
    .map((b) => ({ ...b, distance: distanceM(b.lat, b.lon, arret.lat, arret.lon) }))
    .sort((a, b) => a.distance - b.distance)

  return (
    <div className="detail">
      <button className="retour" onClick={onRetour}>Retour à la liste</button>
      <h2>{arret.nom}</h2>
      <div className="badges">
        {lignes.length === 0 ? <span className="gris">Aucune ligne ne dessert cet arrêt</span> : lignes.map((c) => <BadgeLigne key={c} code={c} />)}
      </div>

      <div className="infos">
        <div>
          <span className="grand">{formatDistance(arret.distanceM)}</span>
          <span>de vous</span>
        </div>
        <div>
          <span className="grand">{itineraire ? itineraire.dureeMin : minutesMarche(arret.distanceM)} min</span>
          <span>à pied</span>
        </div>
      </div>
      <p className="note">Estimation en ligne droite (trait rouge en pointillés sur la carte).</p>

      <h3>Bus sur cette ligne</h3>
      {prochains.length === 0 ? (
        <p className="gris">Aucun bus en circulation sur cette ligne.</p>
      ) : (
        <ul className="mini">
          {prochains.map((b) => (
            <li key={b.id}>
              <span>
                <BadgeLigne code={b.ligne} /> {b.immatriculation}
              </span>
              <span>à {formatDistance(b.distance)} de l'arrêt</span>
            </li>
          ))}
        </ul>
      )}

      <h3>Être prévenu</h3>
      {suivi ? (
        <p className="ok-txt">Suivi actif : une alerte s'affichera quand un bus approche.</p>
      ) : (
        <>
          <p className="note">M'alerter quand un bus se rapproche à moins de :</p>
          <div className="chips">
            {SEUILS.map((s) => (
              <button key={s} className={`chip ${s === seuil ? 'actif' : ''}`} onClick={() => onSeuil(s)}>
                {libelle(s)}
              </button>
            ))}
          </div>
        </>
      )}
      <button className={`gros ${suivi ? 'secondaire' : ''}`} onClick={onBasculer} disabled={!suivi && lignes.length === 0}>
        {suivi ? 'Ne plus suivre cet arrêt' : 'Suivre cet arrêt'}
      </button>
      {!suivi && lignes.length === 0 && <p className="note">Pas d'alerte possible : aucun bus ne passe par cet arrêt.</p>}
    </div>
  )
}

/* ---------- Onglet "Bus" ---------- */
export function ListeBus({ bus, onChoisir }) {
  if (bus.length === 0) {
    return (
      <div className="vide">
        <strong>Aucun bus pour le moment.</strong>
        <p>Le simulateur est-il activé dans application.yml (smartbus.simulator.enabled) ?</p>
      </div>
    )
  }
  return (
    <ul className="cartes">
      {bus.map((b) => (
        <li key={b.id} className="carte-arret" onClick={() => onChoisir(b)}>
          <div className="ligne-titre">
            <strong>
              <BadgeLigne code={b.ligne} /> {b.immatriculation}
            </strong>
            <span className={`etat ${b.fraicheur}`}>{b.fraicheur === 'recente' ? `il y a ${b.ageS} s` : 'position ancienne'}</span>
          </div>
          <div className="ligne-infos">
            <span>{Math.round(b.vitesse || 0)} km/h</span>
            <span className="gris">Cliquer pour voir sur la carte</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Onglet "Suivis" ---------- */
export function ListeSuivis({ suivis, onOuvrir, onArreter }) {
  if (suivis.length === 0) {
    return (
      <div className="vide">
        <strong>Aucun arrêt suivi.</strong>
        <p>Ouvrez un arrêt et appuyez sur « Suivre cet arrêt » pour être alerté quand un bus approche.</p>
      </div>
    )
  }
  return (
    <ul className="cartes">
      {suivis.map((s) => (
        <li key={s.id} className="carte-arret">
          <div className="ligne-titre" onClick={() => onOuvrir(s.id)}>
            <strong>{s.nom}</strong>
          </div>
          <div className="ligne-infos">
            <span className="badges">{s.lignes.map((c) => <BadgeLigne key={c} code={c} />)}</span>
            <button className="lien" onClick={() => onArreter(s.id)}>Arrêter</button>
          </div>
        </li>
      ))}
    </ul>
  )
}
