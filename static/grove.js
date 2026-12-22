import { randomSource, patch } from './ants.js'

const TAU = 2 * Math.PI
const unit = (x) => Math.min(1, Math.max(0, x))

// Avalanche the page key and the world coordinate before starting a local
// stream. Nearby reaches, plants, and the two banks should be uncorrelated.
export function patchSeed(seed, index) {
  let n = seed + Math.imul(index, 0x9e3779b9)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}

export function framing(w) {
  const t = unit((w - 675) / 440)
  const wide = t * t * (3 - 2 * t)
  return { wide, span: 480 + 340 * wide, scale: Math.min(1.16, 0.475 + w / 2700) }
}

// Position local ant colonies on the trail at ground level.
export function perspective(w, index, seed) {
  const { wide, span: h, scale } = framing(w)
  const mix = (a, b) => a + (b - a) * wide
  const random = randomSource(seed ^ 125308)
  const side = w / 2 - 340
  const angle = (random() - 0.5) * 0.65 + (random() < 0.5 ? Math.PI : 0)
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const halfX = (patch.width * Math.abs(cos) + patch.length * Math.abs(sin)) / 2
  const halfY = (patch.width * Math.abs(sin) + patch.length * Math.abs(cos)) / 2
  const k = mix(
    index === 0 ? Math.min(w / 930, 0.64) : Math.min(w / 490, 0.8),
    Math.min(1.23, Math.max(0.44, (side - 36) / (halfX * 2))),
  )
  const shift = random() - 0.5
  const cx = mix(
    index === 0 ? w - k * halfX : w * (0.5 + shift * 0.23),
    w - side * 0.51 + shift * Math.max(0, side - 2 * halfX * k - 32),
  )
  const room = h / 2 - halfY * k - 20
  const cy = h / 2 + (index === 0 ? mix(-20, room * 0.32) : (random() - 0.5) * 1.85 * room)
  function place(x, y) {
    const u = k * (x - patch.width / 2),
      v = k * (y - patch.length / 2)
    return { x: cx + u * cos - v * sin, y: cy + u * sin + v * cos, k }
  }
  return { w, h, k, scale, mix, place, angle, cx, cy, index }
}

// Sample groves of related culms in normalized bank coordinates. Generate
// the full stand before projecting so a resize cannot change its members.
export function stand(seed) {
  const plants = []
  for (const side of [-1, 1]) {
    const random = randomSource(patchSeed(seed, side))
    const clumps = 2 + Math.floor(random() * 4)
    for (let i = 0; i < clumps; i++) {
      const u = random() ** 1.3
      const v = random()
      const n = 1 + Math.floor(random() * 3)
      for (let j = 0; j < n; j++) {
        const key = patchSeed(seed, side * (10 + i * 3 + j))
        const rnd = randomSource(key)
        const x = 0.12 + 0.86 * unit(Math.abs(u + (j ? (rnd() - 0.5) * 0.56 : 0)))
        const y = v + (j ? (rnd() - 0.5) * 0.29 : 0)
        const radius = 10 + 13 * rnd()
        if (
          y < 0 ||
          y > 1 ||
          plants.some(
            (p) =>
              p.side === side &&
              Math.hypot((x - p.x) * (side > 0 ? 70 : 225), (y - p.y) * 770) <
                (p.radius + radius) * 1.3,
          )
        )
          continue
        plants.push({
          key,
          side,
          x,
          y,
          radius,
          tilt: 0.018 + 0.073 * rnd(),
          internode: 86 + 60 * rnd(),
          sprays: rnd() < 0.28 ? 0 : 2 + Math.floor(rnd() * 4),
          heading: TAU * rnd(),
          opacity: 0.5 + rnd() * 0.41,
        })
      }
    }
  }
  return plants
}

function brush(ctx, ink, paper, pick) {
  function line(points, c, a, l) {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
    ctx.globalAlpha = unit(a)
    ctx.strokeStyle = c
    ctx.lineWidth = l
    ctx.stroke()
  }
  function leaf(x, y, angle, len, weight, alpha, c = ink) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    const bend = len * pick(-0.23, 0.23)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(len * 0.26, bend + weight * 0.55, len * 0.49, bend + weight * 0.7, len, 0)
    ctx.bezierCurveTo(len * 0.68, bend - weight * 0.4, len * 0.3, bend - weight * 0.8, 0, 0)
    ctx.globalAlpha = alpha
    ctx.fillStyle = c
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(0.45 * len, bend * 1.4, len, 0)
    ctx.strokeStyle = paper
    ctx.globalAlpha = alpha * 0.63
    ctx.lineWidth = 0.57
    ctx.stroke()
    ctx.restore()
  }
  return { line, leaf }
}

export function drawGrove(ctx, view, model, seed, dark, pageSeed = seed) {
  const { w, h, k, mix, scale: px, place, index } = view
  let rand = randomSource(seed ^ 19528)
  const pick = (a, b) => a + (b - a) * rand()
  const ink = dark ? '#b3c6b6' : '#364e40'
  const paper = dark ? '#141717' : '#fffefa'
  const stone = dark ? '#d2cabe' : '#524d44'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const { line, leaf } = brush(ctx, ink, paper, pick)
  function dot(x, y, r, c, a, aspect = 1, ang = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * aspect, ang, 0, TAU)
    ctx.globalAlpha = a
    ctx.fillStyle = c
    ctx.fill()
  }
  // The ground is one continuous field in world space. Both sides of
  // a cache boundary evaluate the same row with the same phase.
  const phase = (pageSeed / 2 ** 32) * TAU
  const center = mix(w / 2, w - (w / 2 - 340) * 0.5)
  const lane = mix(Math.min(w / 490, 0.8), k)
  const pathX = (y) =>
    center + lane * (Math.sin(y / 231 + phase) * 52 + Math.sin(y / 137 - phase) * 31)
  const margin = (x, y) => Math.abs(x - pathX(index * h + y)) - lane * mix(174, 135)
  const spacing = h / 40
  let previous
  for (let i = 0; i <= 40; i++) {
    const y = i * spacing,
      worldY = index * h + y
    const row = []
    for (let x = -spacing; x < w + spacing * 2; x += spacing) {
      const a = unit(margin(x, y) / (83 * px))
      const warp =
        a *
        px *
        (6 * Math.sin(x * 0.022 + Math.cos(worldY * 0.015 + phase)) +
          5 * Math.cos(worldY * 0.03 - x * 0.014 - phase))
      const p = [x + warp, y + warp * 0.88]
      if (row.length) line([row.at(-1), p], ink, 0.015 + 0.081 * a, 0.57)
      if (previous) line([previous[row.length], p], ink, 0.015 + 0.081 * a, 0.57)
      row.push(p)
    }
    previous = row
  }
  for (let i = 0; i < 800; i++) {
    const x = rand() * w,
      y = rand() * h
    const amount = (margin(x, y) > -20 ? 1 : 0.32) * Math.min(1, (w * h) / 540000)
    dot(
      x,
      y,
      pick(0.3, 1.45) * px,
      stone,
      amount * pick(0.12, 0.37),
      pick(0.45, 0.96),
      rand() * TAU,
    )
    if (i % 23 === 0) {
      const l = pick(15, 65) * px
      leaf(x, y, rand() * TAU, l, l * 0.095, amount * pick(0.18, 0.5), rand() > 0.5 ? ink : stone)
    }
  }
  // Pebbles are small flecks on the ground, with no collision geometry.
  rand = randomSource(seed ^ 288)
  for (let i = 0; i < 32; i++) {
    const { x, y } = place(rand() * patch.width, rand() * patch.length)
    const r = pick(0.85, 3.8) * k
    dot(x, y, r, stone, pick(0.11, 0.28), pick(0.4, 0.89), pick(0, TAU))
  }
  // An overhead bamboo shoot. Alternating sheaths overlap toward the
  // apex, with the folded tip of each sheath above the previous layer.
  for (const p of model.shoots) {
    const { x, y } = place(p.x, p.y)
    const r = k * p.r
    const phase = p.phase
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(phase)
    ctx.scale(r, r)
    dot(0.15, 0.14, 1.08, ink, 0.09, 0.94)
    dot(0, 0, 1, stone, 0.15)
    for (let i = 0; i < p.layers; i++) {
      const u = i / p.layers,
        size = 1 - u * 0.86
      ctx.save()
      ctx.translate(p.lean * u, -0.17 * u)
      ctx.rotate(i * p.twist)
      ctx.scale(size, size)
      ctx.beginPath()
      ctx.moveTo(-0.86, 0.18)
      ctx.bezierCurveTo(-0.75, -0.35, -0.24, -0.66, 0.13, -p.tip)
      ctx.bezierCurveTo(0.21, -0.77, 0.92, -0.23, 0.83, 0.31)
      ctx.bezierCurveTo(0.62, 1.01, -0.72, 1.02, -0.86, 0.18)
      ctx.fillStyle = paper
      ctx.globalAlpha = 1
      ctx.fill()
      ctx.fillStyle = i < 4 ? (dark ? '#ab925d' : '#a88b53') : ink
      ctx.globalAlpha = 0.24 + u * 0.39
      ctx.fill()
      ctx.strokeStyle = ink
      ctx.lineWidth = 0.68 / r / size
      ctx.globalAlpha = 0.89
      ctx.stroke()
      for (let j = -4; j <= 4; j++) {
        ctx.beginPath()
        ctx.moveTo(0.13, -p.tip + 0.06)
        ctx.quadraticCurveTo(0.17 * j, -0.12, 0.158 * j, 0.52 - 0.018 * j * j)
        ctx.lineWidth = 0.55 / r / size
        ctx.globalAlpha = 0.45
        ctx.strokeStyle = j % 2 ? paper : ink
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  const home = place(model.nest.x, model.nest.y)
  for (let i = 0; i < 65; i++) {
    const a = pick(0, TAU),
      r = pick(10, 24) * k
    dot(
      home.x + Math.cos(a) * r,
      home.y + Math.sin(a) * r,
      pick(0.6, 2.6) * k,
      stone,
      pick(0.12, 0.39),
    )
  }
  dot(home.x, home.y, 9 * k, stone, 0.58, 0.91)
  for (const food of model.food) {
    const p = place(food.x, food.y)
    for (let i = 0; i < 8; i++)
      dot(
        p.x + pick(-12, 12) * k,
        p.y + pick(-8, 8) * k,
        pick(1.5, 4) * k,
        stone,
        0.53,
        0.53,
        pick(-1, 1),
      )
  }
  ctx.globalAlpha = 1
}

// A pinhole camera above the trail. The lens is centred on the viewport,
// never on an individual piece of cached ground. All heights are measured
// from that ground, and the same transform applies to branches and water.
export function cameraLens(width, height, scroll) {
  const f = Math.max(570, width * 0.95, height * 0.9)
  const cx = width / 2,
    cy = height / 2
  function project(x, y, z) {
    const m = f / (f - z)
    return { x: cx + (x - cx) * m, y: cy + (y - scroll - cy) * m, m }
  }
  return { width, height, f, project }
}

// A band is the visible side of a tapered cylinder between two projected
// circles. The next section occludes the top. Living bamboo has no cut end.
function internode(ctx, a, b, r, s, ink, sage, alpha) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  ctx.save()
  ctx.translate(a.x, a.y)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.fillStyle = sage
  ctx.strokeStyle = ink
  ctx.globalAlpha = 1
  ctx.beginPath()
  ctx.arc(0, 0, r, Math.PI / 2, (3 * Math.PI) / 2)
  ctx.lineTo(d, -s)
  ctx.lineTo(d, s)
  ctx.closePath()
  ctx.fill()
  ctx.lineWidth = 0.94
  ctx.globalAlpha = alpha * 0.89
  ctx.stroke()
  ctx.beginPath()
  const n = 14
  for (let i = 1; i < n; i++) {
    const theta = Math.PI * (0.5 + i / n)
    ctx.moveTo(r * Math.cos(theta), r * Math.sin(theta))
    ctx.lineTo(d + s * Math.cos(theta), s * Math.sin(theta))
  }
  for (let i = 1; i < 7; i++) {
    const t = i / 7,
      radius = r + (s - r) * t
    ctx.moveTo(d * t, radius)
    ctx.arc(d * t, 0, radius, Math.PI / 2, (3 * Math.PI) / 2)
  }
  ctx.globalAlpha = alpha * 0.57
  ctx.lineWidth = 0.61
  ctx.stroke()
  for (const offset of [-3, 0]) {
    ctx.beginPath()
    ctx.arc(offset, 0, r * 1.055, Math.PI / 2, (3 * Math.PI) / 2)
    ctx.lineWidth = offset ? 1.4 : 0.95
    ctx.globalAlpha = alpha
    ctx.stroke()
  }
  ctx.restore()
}

export function drawCanopy(ctx, lens, tiles, dark) {
  const { width, height, f, project } = lens
  const ink = dark ? '#b3c6b6' : '#364e40'
  const paper = dark ? '#141717' : '#fffefa'
  const sage = dark ? '#223029' : '#edf2e9'
  const layers = []
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const { view, plants } of tiles) {
    const { mix, w, h, index, scale: px } = view
    for (const p of plants) {
      const left = p.side < 0
      const breadth = left ? mix(w * 0.15, w / 2 - 382) : mix(w * 0.094, (w / 2 - 340) * 0.32)
      const x = left ? breadth * p.x : w - breadth * p.x
      const y = (index + p.y) * h
      const root = project(x, y, 0)
      if (root.y < -px * 320 || root.y > height + px * 320) continue
      // A slight lean never carries the stem across the lens axis,
      // even in a very narrow portrait window.
      const dx = Math.min(p.tilt, (w * 0.085) / f) * Math.cos(p.heading)
      const dy = p.tilt * Math.sin(p.heading)
      const at = (z) => project(x + dx * z, y + dy * z, z)
      const radius = (z, m) => p.radius * px * (1 - (z / f) * 0.57) * m
      const step = p.internode * px
      const r = radius(0, 1)
      ctx.beginPath()
      ctx.ellipse(x + r * 0.15, root.y + r * 0.16, r * 1.27, r * 1.2, 0, 0, TAU)
      ctx.fillStyle = ink
      ctx.globalAlpha = 0.12
      ctx.fill()
      // Project past the viewport. Avoid clipping a culm at a cache seam
      // or when the reader changes the window height.
      for (let j = 0; j * step < f * 0.9; j++) {
        const z = j * step
        const end = Math.min(z + step, 0.94 * f)
        const a = at(z),
          b = at(end)
        if (a.x < -360 || a.x > width + 360 || a.y < -360 || a.y > height + 360) break
        const r1 = radius(z, a.m),
          r2 = radius(end, b.m)
        layers.push({ z, draw: () => internode(ctx, a, b, r1, r2, ink, sage, p.opacity) })
      }
      for (let j = 0; j < p.sprays; j++) {
        const z = (j === 0 ? 0.27 : 1 + (j % 2)) * step
        const node = at(z)
        const dir = (left ? 0 : Math.PI) + Math.sin(p.heading + j * 2.4) * 1.28
        const key = patchSeed(p.key, 91 + j)
        const spread = (70 + (key % 69)) * px * Math.min(1, 0.42 + w / 1230) * (left ? 1 : 0.74)
        layers.push({
          z: z + 2,
          draw: () => {
            rand = randomSource(key)
            spray(node.x, node.y, dir, spread * node.m, p.opacity * pick(0.61, 0.96))
          },
        })
      }
    }
  }
  let rand
  const pick = (a, b) => a + (b - a) * rand()
  const px = framing(width).scale
  const { line, leaf } = brush(ctx, ink, paper, pick)
  function spray(x, y, angle, length, alpha) {
    const bend = pick(-0.55, 0.55)
    const point = (t) => [
      x + length * t * (Math.cos(angle) - bend * t * Math.sin(angle)),
      y + length * t * (Math.sin(angle) + bend * t * Math.cos(angle)),
    ]
    const nodes = 4 + Math.floor(rand() * 4)
    for (let j = 1; j <= nodes; j++) {
      const t = j / nodes
      const p = point(t)
      line([point((j - 1) / nodes), p], ink, alpha, (2.8 - 2.25 * t) * px)
      if (j < 2) continue
      const turn = angle + bend * t * 1.5 + (j % 2 ? 1 : -1) * pick(0.42, 1.27)
      const dist = length * pick(0.09, 0.32)
      const q = [p[0] + dist * Math.cos(turn), p[1] + dist * Math.sin(turn)]
      line([p, q], ink, alpha * 0.86, 0.88)
      const blades = 1 + Math.floor(rand() * 4)
      for (let i = 0; i < blades; i++) {
        const len = length * pick(0.31, 0.76)
        leaf(
          ...q,
          turn + pick(-0.22, 0.22) + (i - (blades - 1) / 2) * 0.42,
          len,
          len * pick(0.075, 0.155),
          alpha * pick(0.55, 1),
        )
      }
    }
  }
  layers.sort((a, b) => a.z - b.z)
  for (const layer of layers) layer.draw()
  ctx.restore()
}
