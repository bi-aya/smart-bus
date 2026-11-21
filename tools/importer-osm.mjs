// Importe les VRAIS arrêts de bus / tramway de Casablanca et Mohammedia depuis OpenStreetMap
// et génère le fichier sql/donnees_osm.sql.
//
// Utilisation (Node 18 ou plus, connexion Internet) :
//   node tools/importer-osm.mjs                       interroge l'API Overpass
//   node tools/importer-osm.mjs --fichier reponse.json   utilise une réponse Overpass déjà enregistrée
//
// Puis, dans l'ordre :
//   psql -U postgres -d smartbus -f sql/donnees_osm.sql
//   psql -U postgres -d smartbus -f sql/rattacher_arrets_aux_lignes.sql
//
// Données OpenStreetMap : © contributeurs OpenStreetMap (licence ODbL).

import { readFileSync, writeFileSync } from 'node:fs'

// Plusieurs serveurs Overpass : si le premier refuse ou est surchargé, on essaie le suivant.
const SERVEURS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]
// sud, ouest, nord, est : couvre Casablanca et Mohammedia
const BBOX = '33.50,-7.75,33.76,-7.28'
const SORTIE = 'sql/donnees_osm.sql'

const requete = `[out:json][timeout:120];
(
  node["highway"="bus_stop"](${BBOX});
  node["railway"="tram_stop"](${BBOX});
);
out body;`

/** Transforme la réponse Overpass en liste d'arrêts uniques {nom, lat, lon}. */
export function extraireArrets(reponse) {
  const vus = new Set()
  const arrets = []
  for (const el of reponse.elements ?? []) {
    if (el.type !== 'node' || typeof el.lat !== 'number' || typeof el.lon !== 'number') continue
    const t = el.tags ?? {}
    const nom = (t.name || t['name:fr'] || t['name:ar'] || `Arrêt OSM ${el.id}`).trim()
    // Même nom à moins de ~10 m (4 décimales) : doublon, on le garde une seule fois.
    const cle = `${nom}|${el.lat.toFixed(4)}|${el.lon.toFixed(4)}`
    if (vus.has(cle)) continue
    vus.add(cle)
    arrets.push({ nom, lat: el.lat, lon: el.lon })
  }
  return arrets
}

const echapper = (s) => s.replace(/'/g, "''")

export function genererSql(arrets) {
  const lignes = [
    '-- Arrêts importés depuis OpenStreetMap (© contributeurs OpenStreetMap, licence ODbL).',
    `-- ${arrets.length} arrêts. Lancez ensuite sql/rattacher_arrets_aux_lignes.sql.`,
    '',
  ]
  for (let i = 0; i < arrets.length; i += 500) {
    const lot = arrets.slice(i, i + 500)
    lignes.push('INSERT INTO arrets (nom, position) VALUES')
    lignes.push(
      lot
        .map((a) => ` ('${echapper(a.nom)}', ST_SetSRID(ST_MakePoint(${a.lon}, ${a.lat}), 4326)::geography)`)
        .join(',\n') + ';',
    )
    lignes.push('')
  }
  return lignes.join('\n')
}

/** Interroge les serveurs Overpass l'un après l'autre jusqu'à obtenir une réponse valide. */
async function interroger() {
  const erreurs = []
  for (const url of SERVEURS) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          // Overpass refuse (erreur 406) les requêtes sans identification claire de l'application.
          'User-Agent': 'smartbus-ilisi/1.0 (projet etudiant, import des arrets de bus)',
        },
        body: 'data=' + encodeURIComponent(requete),
      })
      if (r.ok) {
        return await r.json()
      }
      erreurs.push(`${new URL(url).host} : code ${r.status}`)
    } catch (e) {
      erreurs.push(`${new URL(url).host} : ${e.message}`)
    }
  }
  throw new Error(
    "Aucun serveur Overpass n'a répondu (" + erreurs.join(' ; ') +
      "). Réessayez dans une minute, ou utilisez --fichier avec une réponse enregistrée depuis overpass-turbo.eu.",
  )
}

async function main() {
  const idx = process.argv.indexOf('--fichier')
  let reponse
  if (idx !== -1) {
    reponse = JSON.parse(readFileSync(process.argv[idx + 1], 'utf-8'))
  } else {
    console.log("Interrogation d'Overpass (peut prendre 10 à 60 secondes)...")
    reponse = await interroger()
  }
  const arrets = extraireArrets(reponse)
  if (arrets.length === 0) {
    throw new Error("Aucun arrêt trouvé dans la réponse.")
  }
  writeFileSync(SORTIE, genererSql(arrets), 'utf-8')
  console.log(`${arrets.length} arrêts écrits dans ${SORTIE}`)
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` ||
    process.argv[1]?.endsWith('importer-osm.mjs')) {
  main().catch((e) => {
    console.error('Erreur :', e.message)
    process.exit(1)
  })
}
