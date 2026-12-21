import { createFlock } from '../static/flock.js'
import { traceBird } from '../static/birds.js'
import { traceSwallow } from '../static/swallow.js'
// Deterministic pen plots, rendered once when building the site.
const ink = '#191a1b'
const red = '#ed4a27'
const paper = '#f7f6f2'

function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
}
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const fmt = (x) => Math.round(10 * x) / 10
const dot = (x, y, r, fill) => `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${r}" fill="${fill}"/>`
const line = (d, w, color = ink) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`
const svg = (
  w,
  h,
  content,
  base = paper,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="${ink}">
<path fill="${base}" d="M0 0H${w}V${h}H0Z"/>${content}</svg>`

function inkPath(trace, ...pose) {
  let path = ''
  const command =
    (letter) =>
    (...points) => {
      path += letter + points.map(fmt).join(' ')
    }
  trace(
    {
      moveTo: command('M'),
      lineTo: command('L'),
      bezierCurveTo: command('C'),
      closePath: command('Z'),
    },
    ...pose,
  )
  return path
}
export const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -25 50 50">${dot(12, -12, 8, red)}<path d="${inkPath(traceSwallow, 0.3, 0.32, 0.12)}" transform="rotate(-24)" fill="currentColor"/></svg>`

// Soft banks of cloud run across both the sun and the moon. Their palette
// follows the page theme, including on the first paint before animation.
export const skyLight = `<svg class="sky-light" viewBox="-220 -92 440 184" aria-hidden="true">
  <defs>
    <radialGradient id="moonlight">
      <stop stop-color="#eef2ff" stop-opacity=".32"/>
      <stop offset=".55" stop-color="#e2ecff" stop-opacity=".11"/>
      <stop offset="1" stop-color="#e2ecff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="moon" cx=".38" cy=".32" r=".74">
      <stop stop-color="#fffcf2"/><stop offset="1" stop-color="#d1d7df"/>
    </radialGradient>
    <filter id="vapour" x="-.15" y="-.9" width="1.3" height="2.8">
      <feGaussianBlur stdDeviation="7 3.5"/>
    </filter>
    <linearGradient id="cloud" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="var(--haze)"/><stop offset=".85" stop-color="var(--sky-tone)"/>
    </linearGradient>
  </defs>
  <circle class="daylight" r="54" fill="#ed4a27"/>
  <g class="moonlight">
    <circle r="92" fill="url(#moonlight)"/>
    <circle r="54" fill="url(#moon)"/>
  </g>
  <g filter="url(#vapour)">
    <path opacity=".42" fill="var(--haze)" d="M-194 4 Q-146 2 -115 -6 T-45 -8 Q-5 -7 38 -10 Q-25 4 -89 3Z M-25 -9 Q70 -14 92 -25 Q137 -24 183 -30 Q154 -18 123 -17Z"/>
    <path fill="url(#cloud)" d="M-183 18 C-123 19 -106 11 -72 10 C-21 10 -20 -4 26 -3 Q84 -4 113 -12 Q162 -12 201 -19 Q179 5 82 13 L46 63 L-58 63 L-97 24Z"/>
    <path fill="url(#cloud)" d="M-203 41 C-102 34 -128 23 -51 24 C-14 25 35 14 79 17 Q131 18 178 11 Q158 23 90 29 L53 64 H-63 Q-71 40 -203 41Z"/>
    <path opacity=".76" fill="var(--sky-tone)" d="M-132 46 Q-80 46 -25 37 T166 31 L87 49 Q-18 73 -132 46Z"/>
  </g>
</svg>`

export function birdInk(b) {
  return inkPath(traceBird, b)
    .split('Z')
    .filter(Boolean)
    .map((path) => `<path d="${path}Z"/>`)
    .join('')
}
export function flight() {
  const flock = createFlock({ width: 1000, height: 150 }, random(31))
    .map((b) => {
      const { x, y } = b,
        span = (b.kind === 'crane' ? 37 : 22) * b.size,
        ink = 0.75
      return `<g opacity="${fmt(ink)}" transform="translate(${fmt(x)} ${fmt(y)}) scale(${(span / 50).toFixed(3)})">${birdInk(b)}</g>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 150" preserveAspectRatio="none" fill="${ink}">${flock}</svg>`
}

function field() {
  // Field lines around a pair of poles in bipolar coordinates.
  return (
    times(37, (i) => {
      const r = 45 / Math.sin(((i + 1) * Math.PI) / 38)
      return (
        line(`M65 65A${fmt(r)} ${fmt(r)} 0 ${i < 18 ? 1 : 0} 1 155 65`, 0.85) +
        line(`M65 65A${fmt(r)} ${fmt(r)} 0 ${i < 18 ? 1 : 0} 0 155 65`, 0.85)
      )
    }) +
    dot(65, 65, 10, red) +
    dot(155, 65, 10, ink)
  )
}
function tree(x, y, l, depth, angle) {
  const x2 = x + Math.cos(angle) * l,
    y2 = y + Math.sin(angle) * l
  const d = line(`M${fmt(x)} ${fmt(y)}L${fmt(x2)} ${fmt(y2)}`, 0.48 + depth * 0.36)
  return depth === 0
    ? d + dot(x2, y2, 1, red)
    : d +
        tree(x2, y2, l * 0.736, depth - 1, angle - 0.53) +
        tree(x2, y2, l * 0.736, depth - 1, angle + 0.53)
}
function diffusion() {
  const rand = random(1781)
  return times(1550, (i) => {
    const x = rand(),
      y =
        64 +
        (i % 2 ? 1 : -1) * (32 * Math.sin(1.9 * x)) +
        (rand() + rand() + rand() - 1.5) * (74 - 70 * x)
    return dot(x * 227 - 4, y, fmt(rand() * 1.2 + 0.35), i % 2 ? ink : red)
  })
}
function depth() {
  return times(
    25,
    (i) =>
      `<rect x="${24 + i * 6}" y="33" width="64" height="64" fill="none" stroke="${i === 24 ? red : ink}" stroke-width="${i === 24 ? 3 : 1}" transform="skewY(-18) translate(0 ${fmt(18 + 1.95 * i)})"/>`,
  )
}
function rings() {
  // Annual growth rings share the same grain, with small variations in width.
  let radius = 9
  const rand = random(821)
  return (
    times(24, (i) => {
      radius += 2.8 + 2.5 * rand()
      const d = times(120, (j) => {
        const a = (2 * Math.PI * j) / 120
        const grain = 0.067 * Math.sin(3 * a + i / 15) + 0.032 * Math.sin(7 * a - i / 10)
        const r = radius * (1 + grain + 0.013 * Math.cos(11 * a)) + 0.45 * rand()
        return (j ? 'L' : 'M') + fmt(91 + 1.14 * r * Math.cos(a)) + ' ' + fmt(61 + r * Math.sin(a))
      })
      return line(d + 'Z', fmt(0.6 + rand() * 0.9))
    }) + dot(91, 61, 7, red)
  )
}
function observer() {
  const ridges = times(17, (i) => {
    const y = 64 + i * 4.4
    const left = fmt(y - 39 * Math.cos(i * 0.14))
    const right = fmt(y + 31 * Math.cos(0.12 * i))
    return line(`M-12 ${fmt(y)} Q36 ${left} 108 ${fmt(y + 7)} T242 ${right}`, 1)
  })
  const bird = inkPath(traceSwallow, 0.45, 0.35, 0.1)
  return (
    ridges +
    dot(160, 33, 13, red) +
    `<path d="${bird}" transform="translate(104 41) rotate(-28) scale(1.12)"/>`
  )
}
function viaNegativa() {
  // The breaks in the hatching describe a circle without drawing its outline.
  const strokes = times(51, (i) => {
    const y = (i - 25) * 5
    const x = fmt(Math.sqrt(Math.max(0, 42 ** 2 - y ** 2)))
    return line(`M-130 ${y}H${-x}M${x} ${y}H130`, 1.35)
  })
  return `<g transform="translate(110 65) rotate(-32)">${strokes}</g>` + dot(110, 65, 9, red)
}
export function prints() {
  return {
    'via-negativa': svg(220, 130, viaNegativa(), '#f3f2ee'),
    observer: svg(220, 130, observer(), '#f1efe9'),
    rings: svg(220, 130, rings(), '#f3f2ee'),
    field: svg(220, 130, field(), '#f1efe9'),
    tree: svg(220, 130, tree(110, 140, 43, 7, -Math.PI / 2), '#f3f2ee'),
    diffusion: svg(220, 130, diffusion(), '#f1f0eb'),
    depth: svg(220, 130, depth(), '#f3f2ef'),
  }
}
