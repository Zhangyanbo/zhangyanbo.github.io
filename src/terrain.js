import { river } from '../static/river.js'

// Use only the permanent output path. A new article or translation cannot
// reshuffle the existing views. The original homepage keeps seed zero.
export function valley(path) {
  let seed = 0
  for (const char of path) seed = Math.imul(seed ^ char.codePointAt(0), 16777619) >>> 0
  return { seed, file: seed ? 'art/valley-' + seed + '.svg' : 'art/valley.svg' }
}

// No-script fallback uses the exact same surveyed banks and perspective.
export function panorama(seed) {
  const fmt = (n) => Math.round(n * 10) / 10
  let out =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 720" preserveAspectRatio="none" fill="none">'
  river(seed).render(0, (row, ink) => {
    if (ink < 0.01) return
    const xy = (i) => fmt(row[i]) + ' ' + fmt(row[i + 1])
    let contour = 'M' + xy(0),
      mesh = ''
    for (let j = 0; j < row.length; j += 4) {
      if (j) contour += 'L' + xy(j)
      mesh += 'M' + xy(j) + 'L' + xy(j + 2)
    }
    out += `<path fill="#fff" d="${contour}V1200H${fmt(row[0])}Z"/><g stroke="#282a2c" opacity="${ink.toFixed(2)}"><path d="${contour}" stroke-width="1"/><path d="${mesh}" stroke-width=".72"/></g>`
  })
  return out + '</svg>'
}
