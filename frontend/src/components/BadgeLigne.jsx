import { couleurLigne } from '../couleurs'

// Pastille colorée avec le code de la ligne (L1, L2...).
export default function BadgeLigne({ code }) {
  return (
    <span className="badge-ligne" style={{ background: couleurLigne(code) }}>
      {code}
    </span>
  )
}
