import { eye, focal, horizon, projectWorld, riverWidth, riverHeight } from './river.js'
import { createFlock } from './flock.js'

// One long volume spanning the entire camera journey. Its origin never
// follows the viewport. Units convert the Boids integrator to terrain units.
const unit = 330
const upstream = 6
const near = 1.12,
  far = 4.05
const fade = (x) => Math.min(1, Math.max(0, x))
export const initialAir = {
  width: 6.5 * unit,
  height: 2 * unit,
  depth: 14 * unit,
  unitScale: 1,
  population: 1260,
}

// Cover the full scroll range plus a buffer beyond both ends. Extending
// the page adds only the missing downstream slice of the warmed volume.
export function populateAir(state, travel, current) {
  const depth = Math.max(state.depth, Math.ceil((travel + upstream + 1) * unit))
  if (current && current[0].world.depth >= depth) return current
  const birds = state.birds.slice()
  // Keep extensions in depth order so a later resize only appends birds.
  const downstream = depth > state.depth ? state.birds.slice().sort((a, b) => a[3] - b[3]) : []
  for (let start = state.depth; start < depth; start += state.depth) {
    for (const sample of downstream) {
      if (sample[3] + start >= depth) break
      const copy = sample.slice()
      copy[3] += start
      birds.push(copy)
    }
  }
  const next = createFlock({ ...initialAir, depth, population: birds.length }, Math.random, {
    ...state,
    birds,
  })
  if (current) {
    const world = next[0].world
    for (let i = 0; i < current.length; i++) {
      current[i].world = world
      next[i] = current[i]
    }
  }
  return next
}

export function location(b) {
  return {
    x: (b.x - b.world.width * 0.5) / unit,
    elevation: (b.world.height - b.y) / unit,
    z: b.z / unit - upstream,
  }
}

export function projectBird(b, view) {
  const p = location(b)
  const d = view.camera - p.z
  if (d <= near || d >= far) return null
  const uv = projectWorld(p.x, p.elevation, d)
  const x = (uv.x * view.width) / riverWidth
  const y = view.bottom - view.height + (uv.y * view.height) / riverHeight
  const mobile = Math.max(0.6, Math.min(1.25, Math.sqrt(view.width / riverWidth)))
  const span = ((b.kind === 'crane' ? 73 : 44) * b.size * mobile) / d
  if (x < -span || x > view.width + span || y < -span || y > view.bottom + span) return null
  const haze = fade((far - d) / (far - 1.6))
  const cutoff = fade((d - near) / 0.36)
  const clear = view.visibility?.(uv.x, uv.y, d) ?? 1
  // Include depth velocity in the direction of the projected silhouette.
  const angle = Math.atan2(
    ((b.vy + ((eye - p.elevation) * b.vz) / d) * view.height) / riverHeight,
    ((b.vx + (p.x * b.vz) / d) * view.width) / riverWidth,
  )
  return { x, y, span, angle, far: 1 - haze, ink: haze ** 0.83 * cutoff * clear }
}

export function pointerRay(b, pointer, view) {
  const d = view.camera - location(b).z
  if (d <= near || d >= far) return null
  const u = (pointer.x * riverWidth) / view.width
  const v = ((pointer.y - view.bottom + view.height) * riverHeight) / view.height
  return {
    x: b.world.width * 0.5 + ((u - riverWidth * 0.5) * d * unit) / focal,
    y: b.world.height - unit * (eye - ((v - horizon) * d) / focal),
    reach: Math.min(185, 58 * d * Math.sqrt(riverWidth / view.width)),
    strength: fade((far - d) / (far - 1.6)),
  }
}
