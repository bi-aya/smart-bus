// Importe les VRAIS arrêts ET les vraies lignes de bus / tramway depuis OpenStreetMap
// et génère le fichier sql/donnees_osm.sql.
//
// Utilisation (Node 18 ou plus, connexion Internet) :
//   node tools\importer-osm.mjs                         Casablanca + Mohammedia
//   node tools\importer-osm.mjs --zone mohammedia       seulement Mohammedia
//   node tools\importer-osm.mjs --zone casablanca       seulement Casablanca
//   node tools\importer-osm.mjs --max-lignes 20         nombre maximal de lignes (15 par défaut)
//   node tools\importer-osm.mjs --fichier reponse.json  réponse Overpass déjà enregistrée
//
// Puis : psql -U postgres -d smartbus -f sql/donnees_osm.sql   (ou pgAdmin, Query Tool)
//
// ATTENTION : si des lignes sont trouvées, le fichier SQL VIDE d'abord les tables de données
// (arrêts, lignes, bus...) et les remplace par les données OpenStreetMap.
// Données OpenStreetMap : © contributeurs OpenStreetMap (licence ODbL).

import { readFileSync, writeFileSync } from 'node:fs'

const SERVEURS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]
// sud, ouest, nord, est
const ZONES = {
  casablanca: [33.5, -7.75, 33.66, -7.45],
  mohammedia: [33.65, -7.45, 33.76, -7.28],
  toutes: [33.5, -7.75, 33.76, -7.28],
}
const SORTIE = 'sql/donnees_osm.sql'
const FRONTIERE_MOHAMMEDIA_LAT = 33.655

function arg(nom, defaut) {
  const i = process.argv.indexOf(nom)
  return i !== -1 ? process.argv[i + 1] : defaut
}

function requete(bbox) {
  const b = bbox.join(',')
  return `[out:json][timeout:180];
(
  node["highway"="bus_stop"](${b});
  node["railway"="tram_stop"](${b});
  node["public_transport"="platform"]["bus"="yes"](${b});
)->.arrets;
.arrets out body;
relation["type"="route"]["route"~"^(bus|tram|trolleybus)$"](${b});
out geom;`
}

/* ---------- Outils géographiques ---------- */
function dist(a, b) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLon = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function longueur(points) {
  let total = 0
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i])
  return total
}

function distPointSegment(p, a, b) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  if (l2 === 0) return Math.hypot(p[0] - a[0], p[1] - a[1])
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Simplifie un tracé (Douglas-Peucker, tolérance en mètres) pour garder une géométrie légère. */
export function simplifier(points, tolerance = 4) {
  if (points.length < 3) return points
  const kx = 111320 * Math.cos((points[0][0] * Math.PI) / 180)
  const ky = 110540
  const xy = points.map(([la, lo]) => [lo * kx, la * ky])
  const garde = new Array(points.length).fill(false)
  garde[0] = garde[points.length - 1] = true
  const pile = [[0, points.length - 1]]
  while (pile.length) {
    const [a, b] = pile.pop()
    let dmax = 0
    let idx = -1
    for (let i = a + 1; i < b; i++) {
      const d = distPointSegment(xy[i], xy[a], xy[b])
      if (d > dmax) {
        dmax = d
        idx = i
      }
    }
    if (idx !== -1 && dmax > tolerance) {
      garde[idx] = true
      pile.push([a, idx], [idx, b])
    }
  }
  return points.filter((_, i) => garde[i])
}

/* ---------- Arrêts ---------- */
/** Arrêts uniques : deux arrêts du même nom à moins de 60 m (les deux sens de circulation) sont fusionnés. */
export function extraireArrets(reponse) {
  const parNom = new Map()
  const arrets = []
  for (const el of reponse.elements ?? []) {
    if (el.type !== 'node' || typeof el.lat !== 'number' || typeof el.lon !== 'number') continue
    const t = el.tags ?? {}
    const nom = (t.name || t['name:fr'] || t['name:ar'] || `Arrêt OSM ${el.id}`).trim()
    const groupe = parNom.get(nom) ?? []
    if (groupe.some((a) => dist([a.lat, a.lon], [el.lat, el.lon]) < 60)) continue
    const arret = { nom, lat: el.lat, lon: el.lon }
    groupe.push(arret)
    parNom.set(nom, groupe)
    arrets.push(arret)
  }
  return arrets
}

/* ---------- Lignes ---------- */
/** Assemble les tronçons (ways) d'une relation de ligne en un seul tracé continu. */
export function construireTrace(membres) {
  const ways = (membres ?? []).filter(
    (m) => m.type === 'way' && Array.isArray(m.geometry) && m.geometry.length > 1 && !String(m.role).startsWith('platform'),
  )
  if (ways.length === 0) return []
  const pts = (w) => w.geometry.map((g) => [g.lat, g.lon])
  let trace = []
  ways.forEach((w, i) => {
    let p = pts(w)
    if (i === 0) {
      if (ways.length > 1) {
        // On oriente le premier tronçon pour que sa fin soit proche du suivant.
        const s = pts(ways[1])
        const dFin = Math.min(dist(p[p.length - 1], s[0]), dist(p[p.length - 1], s[s.length - 1]))
        const dDebut = Math.min(dist(p[0], s[0]), dist(p[0], s[s.length - 1]))
        if (dDebut < dFin) p = p.reverse()
      }
    } else {
      const fin = trace[trace.length - 1]
      if (dist(fin, p[p.length - 1]) < dist(fin, p[0])) p = p.reverse()
    }
    trace = trace.concat(trace.length && dist(trace[trace.length - 1], p[0]) < 1 ? p.slice(1) : p)
  })
  return trace
}

export function extraireLignes(reponse, bbox, max) {
  const [s, o, n, e] = bbox
  const dedans = (p) => p[0] >= s && p[0] <= n && p[1] >= o && p[1] <= e
  const parCode = new Map()
  for (const r of reponse.elements ?? []) {
    if (r.type !== 'relation') continue
    const t = r.tags ?? {}
    const brut = String(t.ref || t.name || `R${r.id}`)
    const code = brut.replace(/[^A-Za-z0-9-]/g, '').slice(0, 10) || `R${r.id}`
    const trace = simplifier(construireTrace(r.members).filter(dedans))
    if (trace.length < 2) continue
    const l = longueur(trace)
    if (l < 1500) continue
    const existante = parCode.get(code)
    if (!existante || l > existante.longueurM) {
      parCode.set(code, {
        code,
        nom: String(t.name || `Ligne ${code}`).slice(0, 100),
        route: t.route,
        trace,
        longueurM: l,
      })
    }
  }
  return [...parCode.values()]
    .sort((a, b) => (a.route === 'tram' ? 0 : 1) - (b.route === 'tram' ? 0 : 1) || b.longueurM - a.longueurM)
    .slice(0, max)
}

/* ---------- Génération du SQL ---------- */
const echapper = (s) => s.replace(/'/g, "''")

function insertArrets(arrets) {
  const out = []
  for (let i = 0; i < arrets.length; i += 500) {
    out.push('INSERT INTO arrets (nom, position) VALUES')
    out.push(
      arrets
        .slice(i, i + 500)
        .map((a) => ` ('${echapper(a.nom)}', ST_SetSRID(ST_MakePoint(${a.lon}, ${a.lat}), 4326)::geography)`)
        .join(',\n') + ';',
    )
    out.push('')
  }
  return out
}

export function genererSql(arrets, lignes) {
  const out = [
    '-- Données importées depuis OpenStreetMap (© contributeurs OpenStreetMap, licence ODbL).',
    `-- ${arrets.length} arrêts, ${lignes.length} lignes.`,
    '',
  ]
  if (lignes.length === 0) {
    out.push('-- Aucune ligne trouvée : seuls les arrêts sont ajoutés (lignes de démo conservées).')
    out.push('-- Lancez ensuite sql/rattacher_arrets_aux_lignes.sql.', '')
    return out.concat(insertArrets(arrets)).join('\n')
  }
  out.push(
    '-- Remplace toutes les données par celles d\'OpenStreetMap.',
    'TRUNCATE notifications, suivis_arret, bus_position_historique, bus_position_actuelle,',
    '         bus, ligne_arrets, arrets, lignes RESTART IDENTITY CASCADE;',
    '',
    'INSERT INTO lignes (code, nom, trace) VALUES',
    lignes
      .map((l) => {
        const pts = l.trace.map(([la, lo]) => `${lo.toFixed(6)} ${la.toFixed(6)}`).join(', ')
        return ` ('${echapper(l.code)}', '${echapper(l.nom)}', ST_GeomFromText('LINESTRING(${pts})', 4326))`
      })
      .join(',\n') + ';',
    '',
  )
  out.push(...insertArrets(arrets))
  let n = 1
  const bus = []
  for (const l of lignes) {
    const nb = l.longueurM >= 4000 ? 2 : 1
    for (let k = 0; k < nb; k++) bus.push(`('BUS-${String(n++).padStart(3, '0')}', '${echapper(l.code)}')`)
  }
  out.push(
    '-- Bus simulés (1 ou 2 par ligne)',
    'INSERT INTO bus (immatriculation, ligne_id)',
    'SELECT v.immat, l.id',
    `FROM (VALUES ${bus.join(', ')}) AS v(immat, code)`,
    'JOIN lignes l ON l.code = v.code;',
    '',
    '-- Rattachement des arrêts aux lignes : arrêts situés à moins de 60 m du tracé, ordonnés le long de la ligne',
    'DELETE FROM ligne_arrets;',
    'INSERT INTO ligne_arrets (ligne_id, arret_id, sens, ordre)',
    'SELECT t.ligne_id, t.arret_id, 1, ROW_NUMBER() OVER (PARTITION BY t.ligne_id ORDER BY t.pos)',
    'FROM (',
    '    SELECT l.id AS ligne_id, a.id AS arret_id, ST_LineLocatePoint(l.trace, a.position::geometry) AS pos',
    '    FROM lignes l',
    '    JOIN arrets a ON ST_DWithin(l.trace::geography, a.position, 60)',
    ') t;',
    '',
  )
  return out.join('\n')
}

/* ---------- Réseau ---------- */
async function interroger(bbox) {
  const erreurs = []
  for (const url of SERVEURS) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          'User-Agent': 'smartbus-ilisi/1.0 (projet etudiant, import des arrets de bus)',
        },
        body: 'data=' + encodeURIComponent(requete(bbox)),
      })
      if (r.ok) return await r.json()
      erreurs.push(`${new URL(url).host} : code ${r.status}`)
    } catch (e) {
      erreurs.push(`${new URL(url).host} : ${e.message}`)
    }
  }
  throw new Error(
    "Aucun serveur Overpass n'a répondu (" + erreurs.join(' ; ') +
      '). Réessayez dans une minute, ou utilisez --fichier avec une réponse enregistrée depuis overpass-turbo.eu.',
  )
}

async function main() {
  const zone = arg('--zone', 'toutes')
  const bbox = ZONES[zone]
  if (!bbox) throw new Error(`Zone inconnue : ${zone} (casablanca, mohammedia ou toutes)`)
  const max = parseInt(arg('--max-lignes', '15'), 10)
  const fichier = arg('--fichier', null)

  let reponse
  if (fichier) {
    reponse = JSON.parse(readFileSync(fichier, 'utf-8'))
  } else {
    console.log(`Interrogation d'Overpass pour la zone "${zone}" (10 à 90 secondes)...`)
    reponse = await interroger(bbox)
  }
  const arrets = extraireArrets(reponse)
  const lignes = extraireLignes(reponse, bbox, max)
  if (arrets.length === 0) throw new Error('Aucun arrêt trouvé dans la réponse.')

  writeFileSync(SORTIE, genererSql(arrets, lignes), 'utf-8')
  const moh = arrets.filter((a) => a.lat >= FRONTIERE_MOHAMMEDIA_LAT).length
  console.log(`${arrets.length} arrêts (Casablanca : ${arrets.length - moh}, Mohammedia : ${moh}) -> ${SORTIE}`)
  if (lignes.length === 0) {
    console.log("Aucune ligne de bus trouvée dans OpenStreetMap : les lignes de démo seront conservées.")
  } else {
    console.log(`${lignes.length} lignes :`)
    for (const l of lignes) console.log(`  ${l.code.padEnd(10)} ${(l.longueurM / 1000).toFixed(1)} km  ${l.nom}`)
  }
}

if (process.argv[1] && process.argv[1].endsWith('importer-osm.mjs')) {
  main().catch((e) => {
    console.error('Erreur :', e.message)
    process.exit(1)
  })
}
