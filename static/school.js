// Water coordinates: x is across the river, y is downstream, z is depth.
// Positions are material coordinates, independent of camera motion.
const W = 640,
  D = 148,
  L = 6600
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function createSchool(length = L, random = Math.random, state = null) {
  const count = state ? Math.ceil(length / L) * state.length : Math.ceil(length * 0.235)
  const world = {
    width: W,
    height: length,
    depth: D,
    random,
    bins: Array.from({ length: Math.ceil(length / 260) }, () => []),
  }
  const school = []
  for (let i = 0; i < count; i++) {
    const sample = state?.[i % state.length]
    const segment = sample ? Math.floor(i / state.length) : 0
    const sign = segment % 2 === 0 ? 1 : -1
    const large = sample ? sample[0] === 1 : random() < 0.29
    const speed = (large ? 64 : 83) * (0.85 + random() * 0.3)
    const phase = random() * Math.PI * 2
    const x = sample ? (sign > 0 ? sample[1] : W - sample[1]) : random() * W
    const y = sample ? (sign > 0 ? sample[2] : L - sample[2]) + segment * L : random() * length
    if (y > length) continue
    school.push({
      world,
      large,
      speed,
      phase,
      x,
      y,
      z: sample ? sample[3] : random() * D,
      vx: sample ? sample[4] * sign : Math.cos(phase) * speed,
      vy: sample ? sample[5] * sign : Math.sin(phase) * speed,
      vz: sample ? sample[6] : 0,
      turn: 0,
      dive: 0,
    })
  }
  return school
}

// A soft turn before each wall plus reversal of velocity if a
// fast turn overshoots. There is no connection to the opposite bank.
function wall(p, v, size, range) {
  const d = v < 0 ? p : size - p
  return d >= range ? 0 : -v * 9 * (1 - d / range)
}

export function swim(fish, dt, pointer, range = null) {
  const { width, height, depth, bins, random } = fish[0].world
  for (const bin of bins) bin.length = 0
  const active = range ? fish.filter((b) => b.y > range[0] - 480 && b.y < range[1] + 480) : fish
  for (const b of active) {
    b.bin = Math.min(bins.length - 1, Math.floor(b.y / 260))
    bins[b.bin].push(b)
  }
  for (const b of active) {
    let sx = 0,
      sy = 0,
      sz = 0,
      ax = 0,
      ay = 0,
      az = 0,
      weight = 0,
      cx = 0,
      cy = 0,
      cz = 0,
      mass = 0
    for (let i = Math.max(0, b.bin - 1); i <= Math.min(b.bin + 1, bins.length - 1); i++) {
      for (const other of bins[i]) {
        if (other === b) continue
        const x = other.x - b.x,
          y = other.y - b.y,
          z = other.z - b.z
        const d2 = x * x + y * y + z * z
        if (d2 >= 260 * 260 || d2 === 0) continue
        if (d2 < 48 * 48) {
          const d = Math.sqrt(d2)
          const push = (205 * (1 - d / 48) ** 2) / d
          sx -= x * push
          sy -= y * push
          sz -= z * push
        }
        if (b.large !== other.large) continue
        // Close neighbors steer together. A wider field supplies the
        // moving center of the school, with no leader or assigned waypoint.
        if (d2 < 92 * 92) {
          const w = 1 - d2 / (92 * 92)
          ax += w * (other.vx - b.vx)
          ay += w * (other.vy - b.vy)
          az += w * (other.vz - b.vz)
          weight += w
        }
        const m = 1 - d2 / (260 * 260)
        cx += m * x
        cy += m * y
        cz += m * z
        mass += m
      }
    }
    const same = 4.2 / Math.max(1, weight)
    b.ax = sx + ax * same + wall(b.x, b.vx, width, 84)
    b.ay = sy + ay * same + wall(b.y, b.vy, height, 84)
    b.az = sz + az * same + wall(b.z, b.vz, depth, 37)
    if (mass > 0.4) {
      cx /= mass
      cy /= mass
      cz /= mass
      const r = Math.max(18, Math.hypot(cx, cy))
      // Pursuit with a tangential component produces milling. The radius
      // and center change with the neighbors, including during a split.
      const spin = b.large ? -1 : 1
      const along = (spin * b.speed) / r
      const pull = clamp(2.76 * (r - 34), -44, 224) / r
      b.ax += cx * pull + 2.1 * (cy * along - b.vx)
      b.ay += cy * pull + 2.1 * (-cx * along - b.vy)
      b.az += cz * 1.2 - 1.6 * b.vz + 0.55 * spin * b.vx
    }
    b.turn += -1.6 * b.turn * dt + Math.sqrt(dt) * (random() - 0.5) * 1.9
    b.dive += -1.8 * b.dive * dt + Math.sqrt(dt) * (random() - 0.5) * 100
    b.ax -= b.vy * b.turn
    b.ay += b.vx * b.turn
    b.az += b.dive
    if (pointer) {
      const x = b.x - pointer.x,
        y = b.y - pointer.y,
        z = b.z - pointer.z,
        d = Math.hypot(x, y, z) || 1
      if (d < 173) {
        const force = (pointer.power * 1450 * (1 - d / 173) ** 2) / d
        b.ax += x * force
        b.ay += y * force
        b.az += z * force
      }
    }
  }
  for (const b of active) {
    b.vx += dt * b.ax
    b.vy += dt * b.ay
    b.vz += dt * b.az
    const speed = Math.hypot(b.vx, b.vy, b.vz) || 0.01
    const factor = clamp(speed + (b.speed - speed) * dt * 3, b.speed * 0.62, b.speed * 1.55) / speed
    b.vx *= factor
    b.vy *= factor
    b.vz *= factor
    b.x += dt * b.vx
    b.y += dt * b.vy
    b.z += dt * b.vz
    if (b.x < 0 || b.x > width) {
      b.x = clamp(b.x, 0, width)
      b.vx *= -1
    }
    if (b.y < 0 || b.y > height) {
      b.y = clamp(b.y, 0, height)
      b.vy *= -1
    }
    if (b.z < 0 || b.z > depth) {
      b.z = clamp(b.z, 0, depth)
      b.vz *= -1
    }
    b.phase += dt * (b.speed * 0.14)
  }
}
