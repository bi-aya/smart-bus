// Une couleur par ligne, calculée à partir du code (T1, L101, M3...) : la même ligne a toujours la même couleur.
const PALETTE = ['#2563eb', '#e4572e', '#0f9d8a', '#9b5de5', '#d97706', '#be123c', '#0891b2', '#65a30d', '#c026d3', '#475569']

export function couleurLigne(code) {
  let h = 0
  for (const c of String(code)) h = (h * 31 + c.charCodeAt(0)) % 997
  return PALETTE[h % PALETTE.length]
}
