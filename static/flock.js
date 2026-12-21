// Both species use the same volume. A longer sight distance lets the
// less numerous cranes see one another without any preset formations.
const species = {
  swallow: { sight: 158, speed: 61, span: 1, beat: 11.5, wander: 135 },
  crane: { sight: 218, speed: 46, span: 1.72, beat: 4.7, wander: 94 },
}
const alignmentGain = 3.8
const followGain = 0.98
const craneFraction = 0.22
const circle = Math.PI * 2
const clamp = (v, low, high) => Math.max(low, Math.min(v, high))

const wrap = (x, size) => x - size * Math.floor(x / size)
const offset = (d, size) => d - size * Math.round(d / size)

// x increases to the right, y down from the ceiling and z downstream.
// Distances, velocities, and the neighborhood grid all use the same units.
export function createFlock(
  { width, height, unitScale, depth: worldDepth, population },
  random = Math.random,
  initial = null,
) {
  const scale = unitScale ?? clamp(width / 1230, 0.72, 1.2)
  const depth = worldDepth ?? 450 * scale
  const count =
    population ?? initial?.birds.length ?? clamp(Math.round((width * height) / (8200 * scale)), 26, 480)
  const radius = Math.max(species.crane.sight, species.swallow.sight) * scale
  // Cells are at least one interaction radius wide. Cache their periodic
  // neighbors, including for small screens where several offsets coincide.
  const cols = Math.max(1, Math.floor(width / radius))
  const rows = Math.max(1, Math.floor(height / radius))
  const layers = Math.max(1, Math.floor(depth / radius))
  const grid = Array.from({ length: cols * rows * layers }, () => [])
  const neighborhoods = grid.map((_, i) => {
    const cells = new Set()
    const x = i % cols,
      y = Math.floor(i / cols) % rows,
      z = Math.floor(i / (cols * rows))
    for (let l = z - 1; l <= z + 1; l++)
      for (let r = Math.max(0, y - 1); r <= Math.min(rows - 1, y + 1); r++)
        for (let c = x - 1; c <= x + 1; c++) {
          cells.add(grid[(wrap(l, layers) * rows + r) * cols + wrap(c, cols)])
        }
    return [...cells]
  })
  const world = { width, height, depth, scale, cols, rows, layers, grid, neighborhoods, radius, random }
  world.altitude = 0.3
  const flock = []
  for (let i = 0; i < count; i++) {
    let x, y, z
    const sample = initial?.birds[i]
    if (!sample)
      for (let trial = 0; trial < 10; trial++) {
        x = random() * width
        y = random() * height
        z = random() * depth
        if (!flock.some((b) => (b.x - x) ** 2 + (b.y - y) ** 2 + (b.z - z) ** 2 < (32 * scale) ** 2))
          break
      }
    const angle = sample ? Math.atan2(sample[5], sample[4]) : random() * circle
    const kind = (sample ? sample[0] : random() < craneFraction) ? 'crane' : 'swallow'
    const traits = species[kind]
    const speed = traits.speed * (0.82 + 0.36 * random()) * scale
    const vz = (2 * random() - 1) * speed * 0.84
    const planar = Math.sqrt(speed * speed - vz * vz)
    flock.push({
      world,
      kind,
      x: sample ? wrap((sample[1] / initial.width) * width, width) : x,
      y: sample ? clamp((sample[2] / initial.height) * height, 0, height - 0.001) : y,
      z: sample ? wrap((sample[3] / initial.scale) * scale, depth) : z,
      speed: sample ? (sample[7] / initial.scale) * scale : speed,
      angle,
      vx: sample ? (sample[4] / initial.scale) * scale : planar * Math.cos(angle),
      vy: sample ? (sample[5] / initial.scale) * scale : planar * Math.sin(angle),
      vz: sample ? (sample[6] / initial.scale) * scale : vz,
      size: (0.88 + 0.24 * random()) * scale,
      bank: 0,
      curl: 0,
      phase: random() * circle,
      rate: traits.beat * (0.8 + 0.4 * random()),
      wx: 0,
      wy: 0,
      wz: 0,
    })
  }
  return flock
}

// The two lateral faces and depth are periodic. The vertical axis is
// bounded, including in the neighborhood search and pointer response.
function verticalTurn(b) {
  const space = b.vy < 0 ? b.y : b.world.height - b.y
  const reach = 30 * b.world.scale + 0.86 * Math.abs(b.vy)
  if (space >= reach) return 0
  const sign = b.vy < 0 ? 1 : -1
  return sign * (160 * b.world.scale + 4 * Math.abs(b.vy)) * (1 - space / reach) ** 2
}

function interact(b, other) {
  const { scale, width, depth } = b.world
  const x = offset(other.x - b.x, width)
  const y = other.y - b.y
  const z = offset(other.z - b.z, depth)
  const d2 = x * x + y * y + z * z
  const same = b.kind === other.kind
  const gap = (same ? (b.kind === 'crane' ? 86 : 57) : 77) * scale
  const sight = same ? species[b.kind].sight * scale : gap * 1.65
  if (d2 >= sight * sight || d2 === 0) return
  const d = Math.sqrt(d2)
  // This radial push is the only interaction across species. It is
  // symmetric and independent of the other bird's heading.
  const repel =
    (scale * (260 * Math.max(0, 1 - d / gap) ** 2 + 99 * Math.max(0, 1 - d / sight) ** 2)) / d
  b.ax -= x * repel
  b.ay -= y * repel
  b.az -= z * repel
  if (!same) return

  // Prefer neighbors ahead. Normalize the total steering force so that
  // tight groups still disperse and no single direction is prescribed.
  const ahead = (b.vx * x + b.vy * y + b.vz * z) / (b.speed * d)
  // Birds crossing at an angle still avoid each other. Strong alignment is
  // local to a shared heading, so passing flocks can continue independently.
  const cosine =
    (b.vx * other.vx + b.vy * other.vy + b.vz * other.vz) /
    (Math.sqrt((b.vx ** 2 + b.vy ** 2 + b.vz ** 2) * (other.vx ** 2 + other.vy ** 2 + other.vz ** 2)) ||
      1)
  const headingWeight = ((1 + cosine) * 0.5) ** 10
  const w = headingWeight * (1 - d / sight) * clamp(0.78 + 0.48 * ahead, 0.23, 1)
  const follow = followGain * Math.max(0, 1 - gap / d)
  b.alignX += w * (alignmentGain * (other.vx - b.vx) + follow * x)
  b.alignY += w * (alignmentGain * (other.vy - b.vy) + follow * y)
  b.alignZ += w * (alignmentGain * (other.vz - b.vz) + follow * z)
  b.weight += w
}

export function step(flock, dt, pointer) {
  const { width, height, depth, scale, grid, neighborhoods, cols, rows, layers, random } =
    flock[0].world
  // A soft preference for ridge height, independent of camera position.
  const world = flock[0].world
  const lift = scale * 28
  for (const cell of grid) cell.length = 0
  for (const b of flock) {
    const col = Math.floor((b.x * cols) / width)
    const row = Math.floor((b.y * rows) / height)
    const layer = Math.floor((b.z * layers) / depth)
    b.cell = (layer * rows + row) * cols + col
    grid[b.cell].push(b)
  }
  for (const b of flock) {
    // Slowly varying, independent accelerations. No home, route or leader.
    const jitter = scale * species[b.kind].wander * Math.sqrt(dt)
    b.wx += -1.7 * b.wx * dt + jitter * (random() - 0.5)
    b.wy += -1.7 * b.wy * dt + jitter * (random() - 0.5)
    b.wz += -1.7 * b.wz * dt + jitter * (random() - 0.5)
    b.curl += -0.45 * b.curl * dt + 1.5 * Math.sqrt(dt) * (random() - 0.5)
    b.ax = b.wx - b.vy * b.curl
    b.ay =
      verticalTurn(b) +
      b.wy +
      b.vx * b.curl +
      lift * clamp((world.altitude - b.y / height) / 0.3, -1, 0.68)
    b.az = b.wz - 0.48 * b.vz
    b.alignX = b.alignY = b.alignZ = b.weight = 0
    for (const cell of neighborhoods[b.cell]) {
      for (const other of cell) if (other !== b) interact(b, other)
    }
    const align = 1 / Math.max(0.32, b.weight)
    b.ax += b.alignX * align
    b.ay += b.alignY * align
    b.az += b.alignZ * align
    if (pointer) {
      // A screen point defines a ray. Intersect it with this bird's
      // depth plane; never push birds behind the camera.
      const target = pointer.ray ? pointer.ray(b) : pointer
      if (!target) continue
      const x = pointer.ray ? b.x - target.x : offset(b.x - target.x, width),
        y = b.y - target.y
      const d = Math.hypot(x, y)
      const reach = target.reach ?? 132 * scale
      if (d < reach) {
        const force = pointer.power * 640 * (1 - d / reach) ** 2 * (target.strength ?? 1)
        b.ax += (x * force) / Math.max(1, d)
        b.ay += (y * force) / Math.max(1, d)
        b.az -= 0.52 * force
      }
    }
  }
  for (const b of flock) {
    const vx = b.vx + dt * b.ax,
      vy = b.vy + dt * b.ay,
      vz = b.vz + dt * b.az
    const speed = Math.hypot(vx, vy, vz) || 0.001
    const cruise = clamp(speed, b.speed * 0.55, b.speed * 1.65)
    const factor = (cruise + (b.speed - cruise) * dt * 2.4) / speed
    b.vx = vx * factor
    b.vy = vy * factor
    b.vz = vz * factor
    b.x = wrap(b.x + b.vx * dt, width)
    b.y += b.vy * dt
    // Reflect only the overshoot when an abrupt pointer force reaches a face.
    if (b.y < 0 || b.y >= height) {
      b.y = b.y < 0 ? -b.y : 2 * height - b.y
      b.y = clamp(b.y, 0, height - 0.001)
      b.vy = -b.vy
    }
    b.z = wrap(b.z + b.vz * dt, depth)
    const heading = Math.atan2(b.vy, b.vx)
    const turn = Math.atan2(Math.sin(heading - b.angle), Math.cos(heading - b.angle))
    b.angle += clamp(turn, -4 * dt, 4 * dt)
    b.bank += dt * 5 * (clamp(turn * 9, -0.68, 0.68) - b.bank)
    b.phase += b.rate * dt
  }
}
