const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const clamp = (x) => Math.min(1, Math.max(0, x))
// Infinite river surveyed in strips at immutable world coordinates. The
// two banks share a centerline. Neither can cross the other or close the river.
const stepZ = 0.038,
  stepX = 0.028,
  near = 0.57,
  far = 5.85
export const focal = 900,
  eye = 0.42,
  horizon = 300
export const cameraTravel = (scroll) => scroll / 480
export function projectWorld(x, elevation, d) {
  return { x: riverWidth * 0.5 + (focal * x) / d, y: horizon + (focal * (eye - elevation)) / d }
}
export const riverWidth = 1440,
  riverHeight = 720
// Each page owns a deterministic noise field and river phase. The terrain
// renderer and the water simulation share its exact channel function.
export function river(seed = 0) {
  const phase = seed * ((2 * Math.PI) / 2 ** 32)
  function hash(x, y) {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ seed
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
  }
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = smooth(x - i),
      v = smooth(y - j)
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
  }

  function ridges(x, z) {
    let sum = 0,
      amplitude = 1,
      weight = 1
    for (let i = 0; i < 5; i++) {
      const crest = (1 - Math.abs(noise(x, z))) ** 2 * weight
      sum += crest * amplitude
      weight = clamp(crest * 1.75)
      amplitude *= 0.49
      ;[x, z] = [1.67 * x - 1.23 * z + 9, 1.23 * x + 1.67 * z - 3]
    }
    return sum
  }

  function channel(z) {
    const bend = 2.54 * z + 0.6 + phase + 0.9 * noise(8.3, z * 0.62)
    const center = 0.193 * Math.sin(bend) + 0.065 * noise(3.9, z * 0.85) + 0.022 * noise(12.1, z * 1.84)
    const radius = 0.345 + 0.05 * noise(-13, z * 1.4) + 0.019 * noise(16, z * 3.72)
    return [center - radius, center + radius]
  }

  function hill(x, z, side) {
    const u = x + 0.094 * noise(x * 2.3 + side, z * 2.5) + 0.023 * noise(x * 8, z * 7)
    const v = z + 0.078 * noise(x * 3.3, z * 1.6 - 16)
    const peak = ridges(2.6 * u + side * 23, 2.15 * v)
    const mass = 0.59 + 0.35 * noise(1.98 * u + 17 * side, v * 1.46) + 0.14 * noise(4 * u, v * 3)
    const foothills = 0.22 + 0.075 * noise(4 * u, v * 3.6)
    const range = 0.7 + 0.43 * noise(1.55 * u, v * 0.99 + 7)
    return (
      (foothills + mass * smooth(clamp((u - 0.05) / 0.86)) + range * smooth(clamp((u - 0.65) / 1.4))) *
        (0.52 + 0.48 * peak) *
        smooth(clamp(x / 0.65)) +
      0.13 * Math.min(0.8, x)
    )
  }

  function strip(index) {
    const z = index * stepZ
    return channel(z).map((bank, k) => {
      const side = k === 0 ? -1 : 1
      const points = new Float32Array(176)
      for (let i = 1; i < points.length; i++) points[i] = 0.68 * hill(stepX * i, z, side)
      let prev = 0
      for (let j = 1; j < points.length - 1; j++) {
        const h = points[j]
        points[j] = (prev + 2 * h + points[j + 1]) * 0.25
        prev = h
      }
      return { bank, side, points }
    })
  }

  // A fixed-size sliding window. The camera can reverse direction or jump
  // to any position. Idle work extends the cache in the direction of travel.

  const strips = new Map()
  const get = (i) => {
    if (!strips.has(i)) strips.set(i, strip(i))
    return strips.get(i)
  }
  const first = (z) => Math.ceil((z - far) / stepZ)
  const last = (z) => Math.floor((z - near) / stepZ)
  function preload(z, direction, budget = 10) {
    const edge = direction > 0 ? last(z) : first(z)
    for (let i = 1; i <= 45; i++) {
      const key = edge + i * direction
      if (strips.has(key)) continue
      get(key)
      if (--budget === 0) return true
    }
    return false
  }
  function render(camera, paint) {
    const start = first(camera),
      end = last(camera)
    for (const key of strips.keys()) if (key < start - 50 || key > end + 50) strips.delete(key)
    for (let i = start; i <= end; i++) {
      const distance = camera - i * stepZ
      const current = get(i),
        next = get(i + 1),
        prev = get(i - 1),
        later = get(i + 2)
      const scale = focal / distance,
        nextScale = focal / (distance - stepZ)
      // Approximate aerial perspective with smoothly fading contrast.
      const ink = 0.79 * (1 - smooth(clamp((distance - 0.65) / (far - 0.65)))) ** 1.65
      for (let side = 0; side < 2; side++) {
        const a = current[side],
          b = next[side]
        const n = Math.min(a.points.length, Math.ceil((740 / scale - a.side * a.bank) / stepX) + 2)
        if (n < 2) continue
        const before = prev[side].points,
          after = later[side].points
        const row = []
        for (let j = 0; j < n; j++) {
          const offset = j * a.side * stepX
          row.push(
            riverWidth * 0.5 + scale * (a.bank + offset),
            horizon + scale * (eye - (before[j] + 2 * a.points[j] + b.points[j]) * 0.25),
            riverWidth * 0.5 + nextScale * (b.bank + offset),
            horizon + nextScale * (eye - (a.points[j] + 2 * b.points[j] + after[j]) * 0.25),
          )
        }
        paint(row, ink, distance)
      }
    }
  }
  return { render, preload, channel }
}
