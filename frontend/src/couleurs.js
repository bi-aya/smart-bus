// Une couleur par ligne, déterminée par le chiffre du code (L1, L2, ...).
const PALETTE = ['#2563eb', '#e4572e', '#0f9d8a', '#9b5de5', '#d97706', '#be123c']

export function couleurLigne(code) {
  const n = parseInt(String(code).replace(/\D/g, ''), 10) || 0
  return PALETTE[n % PALETTE.length]
}
