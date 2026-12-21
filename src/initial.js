import { initialAir, projectBird } from '../static/air.js'
import { createFlock, step } from '../static/flock.js'
import { createSchool, swim } from '../static/school.js'

function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
}

// Choose a naturally occurring frame with several headings, some birds
// exploring the valley, and loose groups across the width of the sky.
function composition(flock) {
  let cost = 0
  for (const [width, bottom, height] of [
    [1440, 900, 648],
    [390, 844, 473],
  ]) {
    const view = { width, bottom, height, camera: 0 }
    const visible = flock.map((b) => projectBird(b, view)).filter((p) => p && p.ink > 0.24)
    const thirds = [0, 0, 0]
    let open = 0
    for (const p of visible) {
      thirds[Math.min(2, Math.max(0, Math.floor((3 * p.x) / width)))]++
      if (p.y > bottom * 0.11 && p.y < bottom * 0.17 && p.x > 0 && p.x < width)
        open += Math.min(1, (p.span * p.ink) / 10)
    }
    cost += 0.35 * Math.max(0, (width < 600 ? 4 : 8) - open)
    for (const count of thirds) cost += Math.abs(count / visible.length - 1 / 3)
    const mean = (fn) => visible.reduce((v, b) => v + fn(b.angle), 0) / visible.length
    cost += Math.hypot(mean(Math.cos), mean(Math.sin))
  }
  return cost
}

export function initialStates() {
  const flock = createFlock(initialAir, seeded(167841))
  let best = Infinity,
    birds
  for (let tick = 1; tick <= 420; tick++) {
    step(flock, 0.05)
    if (tick < 260 || tick % 10 !== 0) continue
    const cost = composition(flock)
    if (cost >= best) continue
    best = cost
    birds = flock.map((b) =>
      [Number(b.kind === 'crane'), b.x, b.y, b.z, b.vx, b.vy, b.vz, b.speed].map(Math.round),
    )
  }
  const airState = { ...initialAir, scale: 1, birds }
  const fish = createSchool(undefined, seeded(167841))
  for (let tick = 0; tick < 215; tick++) swim(fish, 0.05)
  const water = fish.map((b) => [Number(b.large), b.x, b.y, b.z, b.vx, b.vy, b.vz].map(Math.round))
  return (
    'export const airState=' +
    JSON.stringify(airState) +
    '\nexport const waterState=' +
    JSON.stringify(water) +
    '\n'
  )
}
