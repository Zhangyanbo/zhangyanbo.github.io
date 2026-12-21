import { randomSource, patch } from './ants.js'

export function patchSeed(seed, index) {
  return (seed + Math.imul(index, 0x9e3779b9)) >>> 0
}

// Responsive framing is continuous. Changing layout never changes the
// specimen IDs, the number of leaves or the section under the camera.
export function framing(w) {
  const t = Math.max(0, Math.min(1, (w - 675) / 440))
  const wide = t * t * (3 - 2 * t)
  return { wide, span: 420 + 400 * wide }
}

// Vertical optical axis. All ground points have equal scale, at any depth
// along the path. Only objects rising out of the ground are foreshortened.
export function perspective(w, index, seed) {
  const { wide, span: h } = framing(w)
  const mix = (a, b) => a + (b - a) * wide
  const random = randomSource(seed ^ 125308)
  const tilt = (random() - 0.5) * 0.36
  const orientation = index === 0 ? 0 : random() < 0.5 ? Math.PI : 0
  const f = Math.min(w * 0.72, h * 1.08)
  const angle = mix(-1.49, 0.04) + tilt + orientation
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const side = w / 2 - 340
  const k = mix(Math.min(w / 547, 0.84), Math.max(0.49, Math.min((side - 10) / 394, 1.23)))
  const shift = random() - 0.5
  const cx = mix(w * (0.5 + shift * 0.095), w - side * (0.504 + 0.047 * shift))
  const cy = index === 0 ? mix(Math.min(210, 188 + w * 0.025), h * 0.55) : h * (0.43 + 0.14 * random())
  function project(x, y, z = 0) {
    const s = f / (f - z)
    return [w / 2 + (x - w / 2) * s, h / 2 + (y - h / 2) * s]
  }
  function place(x, y, z = 0) {
    const u = k * (x - patch.width / 2),
      v = k * (y - patch.length / 2)
    const [sx, sy] = project(cx + u * cos - v * sin, cy + u * sin + v * cos, z)
    return { x: sx, y: sy, k }
  }
  return { w, h, f, k, wide, mix, project, place, angle, cx, cy, index }
}

const TAU = 2 * Math.PI
export function drawGrove(ctx, view, model, seed, dark) {
  const { w, h, f, k, mix, project, place } = view
  let rand = randomSource(seed ^ 19528)
  const pick = (a, b) => a + (b - a) * rand()
  const ink = dark ? '#b3c6b6' : '#364e40'
  const paper = dark ? '#141717' : '#fffefa'
  const sage = dark ? '#26352d' : '#e3ebe0'
  const stone = dark ? '#d2cabe' : '#524d44'
  const px = Math.min(1.21, 0.47 + w / 2700)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function line(points, c, a, l = 0.7, fill = false) {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
    ctx.globalAlpha = Math.min(1, Math.max(0, a))
    if (fill) {
      ctx.fillStyle = c
      ctx.fill()
    } else {
      ctx.strokeStyle = c
      ctx.lineWidth = l
      ctx.stroke()
    }
  }
  function dot(x, y, r, c, a, aspect = 1, ang = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * aspect, ang, 0, TAU)
    ctx.globalAlpha = a
    ctx.fillStyle = c
    ctx.fill()
  }
  function leaf(x, y, angle, len, weight, alpha, c = ink) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    const bend = len * pick(-0.19, 0.19)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(len * 0.26, bend + weight * 0.55, len * 0.49, bend + weight * 0.7, len, 0)
    ctx.bezierCurveTo(len * 0.68, bend - weight * 0.4, len * 0.3, bend - weight * 0.8, 0, 0)
    ctx.globalAlpha = alpha
    ctx.fillStyle = c
    ctx.fill()
    if (len > 38) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(0.45 * len, bend * 1.4, len, 0)
      ctx.strokeStyle = paper
      ctx.globalAlpha = alpha * 0.62
      ctx.lineWidth = 0.55
      ctx.stroke()
    }
    ctx.restore()
  }
  function spray(x, y, angle, length, alpha) {
    const point = (t) => [
      x + length * t * Math.cos(angle) - length * 0.19 * t * t * Math.sin(angle),
      y + length * t * Math.sin(angle) + length * 0.19 * t * t * Math.cos(angle),
    ]
    for (let j = 1; j <= 6; j++) {
      const p = point(j / 6)
      line([point((j - 1) / 6), p], ink, alpha, (2.6 - 0.36 * j) * px)
      if (j < 2) continue
      const turn = angle + (j % 2 ? 1 : -1) * pick(0.55, 1.19)
      const q = [p[0] + length * 0.18 * Math.cos(turn), p[1] + length * 0.18 * Math.sin(turn)]
      line([p, q], ink, alpha * 0.86, 0.88)
      for (let i = -1; i <= 1; i++) {
        const len = length * pick(0.24, 0.57)
        leaf(
          ...q,
          turn + pick(-0.17, 0.17) + i * 0.49,
          len,
          len * pick(0.085, 0.14),
          alpha * pick(0.62, 1),
        )
      }
    }
  }
  // Wireframe ground rises subtly at the edges of a winding clearing.
  const center = mix(w / 2, w - (w / 2 - 340) * 0.5)
  const pathX = (y) => center + Math.sin(y / 213 + 0.65) * k * 32 + Math.sin(y / 143) * k * 23
  const margin = (x, y) => Math.abs(x - pathX(view.index * h + y)) - k * mix(174, 135)
  const spacing = h / 40
  let previous
  for (let rowIndex = 0; rowIndex <= 40; rowIndex++) {
    const y = rowIndex * spacing
    const row = []
    const worldY = view.index * h + y
    for (let x = -spacing; x < w + spacing * 2; x += spacing) {
      const a = Math.min(1, Math.max(0, margin(x, y) / (83 * px)))
      const warp =
        a *
        px *
        (7 * Math.sin(x * 0.022 + Math.cos(worldY * 0.015)) + 6 * Math.cos(worldY * 0.03 - x * 0.014))
      const p = [x + warp, y + warp * 0.88]
      if (row.length) line([row.at(-1), p], ink, 0.012 + 0.106 * a, 0.57)
      if (previous) line([previous[row.length], p], ink, 0.012 + 0.106 * a, 0.57)
      row.push(p)
    }
    previous = row
  }
  for (let i = 0; i < 870; i++) {
    rand = randomSource(seed ^ Math.imul(i + 1, 59327))
    const x = rand() * w,
      y = rand() * h
    const amount = (margin(x, y) > -20 ? 1 : 0.32) * Math.min(1, (w * h) / 900000)
    dot(x, y, pick(0.3, 1.45) * px, stone, amount * pick(0.12, 0.37), pick(0.45, 0.96), rand() * TAU)
    if (i % 14 === 0 && amount === 1) {
      const l = pick(18, 76) * px
      leaf(x, y, rand() * TAU, l, l * 0.095, pick(0.13, 0.34), rand() > 0.5 ? ink : stone)
    }
  }
  // Culms grow out of the ground toward the lens. Sweep circles normal
  // to their 3D axes, with flared nodes and thin raised transverse bands.
  function culm(x, y, r, dx, dy, top, alpha) {
    const d = Math.hypot(dx, dy, top)
    const len = Math.hypot(dx, dy) || 0.01
    const ux = -dy / len,
      uy = dx / len
    const vx = (uy * top) / d,
      vy = (-ux * top) / d,
      vz = -len / d
    const ring = (t, bulge = 1) => {
      const R = bulge * r * (1 - 0.16 * t)
      return Array.from({ length: 29 }, (_, j) => {
        const a = (j * TAU) / 28
        const u = R * Math.cos(a),
          v = R * Math.sin(a)
        return project(x + dx * t + u * ux + v * vx, y + dy * t + u * uy + v * vy, top * t + v * vz)
      })
    }
    const sections = top < f * 0.1 ? 1 : 3 + Math.floor(rand() * 2)
    const floor = project(x, y)
    dot(...floor, r * 1.22, ink, 0.1)
    const tip = project(x + dx, y + dy, top)
    ctx.save()
    ctx.filter = 'blur(' + Math.max(2, 7 * px) + 'px)'
    line(
      [
        [x + 5, y + 5],
        [tip[0] + 16, tip[1] + 21],
      ],
      ink,
      0.09 * alpha,
      r * 1.8,
    )
    ctx.restore()
    for (let i = 0; i < sections; i++) {
      let prev = ring(i / sections, 1.035)
      for (let j = 1; j <= 10; j++) {
        const now = ring((i + j / 10) / sections, 1 - 0.081 * Math.sin((Math.PI * j) / 10))
        const patches = []
        for (let m = 0; m < 28; m++) patches.push([prev[m], prev[m + 1], now[m + 1], now[m]])
        // Draw the back of the tube first, then its visible surface.
        for (const q of patches) {
          const [a, b, c] = q
          if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) continue
          line(q, paper, 1, 0, true)
          line(q, sage, alpha * 0.74, 0, true)
          line([q[0], q[3]], ink, 0.48 * alpha, 0.67)
          line([q[2], q[3]], ink, 0.38 * alpha, 0.62)
        }
        prev = now
      }
      const t = (i + 1) / sections
      line(ring(t - 0.012 / sections, 1.06), ink, 0.68 * alpha, 1.18)
      line(ring(t, 1.09), ink, 0.95 * alpha, 0.94)
    }
    const end = ring(1, 1.09)
    line(end, paper, 1, 0, true)
    line(end, ink, 0.65 * alpha, 1)
    line(ring(1, 0.73), ink, 0.12 * alpha, 0, true)
    line(ring(1, 0.73), ink, 0.66 * alpha, 1)
    line(ring(0.96, 0.67), ink, 0.45 * alpha, 0.59)
  }
  // Each specimen has its own stream. A change in canvas size, grid
  // resolution or another branch can never re-roll the leaf arrangement.
  const stems = [
    [0.13, 0.19, 24, -0.08, -0.08, 0.28],
    [0.072, 0.46, 29, -0.112, -0.25, 0.29],
    [0.182, 0.83, 34, -0.19, -0.17, 0.48],
    [0.047, 0.95, 17, -0.012, 0.002, 0.06],
    [0.215, 0.19, 19, 0.004, -0.02, 0.038],
    [0.72, 0.12, 17, 0.06, -0.1, 0.23],
    [0.92, 0.16, 25, 0.08, -0.074, 0.28],
    [0.985, 0.38, 20, 0.08, -0.03, 0.27],
    [0.941, 0.91, 30, 0.141, 0.06, 0.31],
    [0.716, 0.89, 15, 0.03, 0.05, 0.055],
  ]
  for (const [i, [x, y, r, dx, dy, z]] of stems.entries()) {
    rand = randomSource(seed ^ Math.imul(7591, i + 1))
    if (view.index !== 0 && rand() < 0.21) continue
    const side = x < 0.5 ? -1 : 1
    const u = mix(side < 0 ? x * 0.52 : 1 - (1 - x) * 0.43, x)
    const baseX = w * (u + pick(-0.03, 0.03)),
      baseY = h * (y + pick(-0.084, 0.084))
    const radius = px * r * pick(0.82, 1.1)
    culm(baseX, baseY, radius, w * dx, h * dy * pick(0.67, 1.22), z * f, pick(0.61, 0.88))
  }
  const branches = [
    [0.14, 0.02, 0.65, 192],
    [-0.035, 0.51, 0.016, 202],
    [0.04, 0.88, -0.58, 167],
    [0.72, 0.045, 1.26, 172],
    [1.012, 0.17, 2.45, 194],
    [1.03, 0.89, -2.19, 167],
  ]
  for (const [i, [x, y, angle, len]] of branches.entries()) {
    rand = randomSource(seed ^ Math.imul(84901, i + 1))
    if (view.index !== 0 && rand() < 0.18) continue
    const u = x + pick(-0.026, 0.026)
    const v = y + pick(-0.1, 0.1)
    const a = angle + pick(-0.38, 0.38)
    const size = len * px * pick(0.72, 1.03) * mix(0.78, 1)
    spray(w * u, h * v, a, size, pick(0.56, 0.81))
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
  for (const [index, p] of model.shoots.entries()) {
    rand = randomSource(seed ^ Math.imul(1319, index + 1))
    const { x, y } = place(p.x, p.y)
    const r = k * p.r
    const phase = pick(0, TAU)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(phase)
    ctx.scale(r, r)
    dot(0.15, 0.14, 1.08, ink, 0.09, 0.94)
    dot(0, 0, 1, stone, 0.15)
    for (let i = 0; i < 12; i++) {
      const u = i / 12,
        size = 1 - u * 0.86
      ctx.save()
      ctx.translate(0.25 * u, -0.26 * u)
      ctx.rotate(i * 2.4)
      ctx.scale(size, size)
      ctx.beginPath()
      ctx.moveTo(-0.86, 0.18)
      ctx.bezierCurveTo(-0.75, -0.35, -0.24, -0.66, 0.13, -1.19)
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
        ctx.moveTo(0.13, -1.13)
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
    dot(home.x + Math.cos(a) * r, home.y + Math.sin(a) * r, pick(0.6, 2.6) * k, stone, pick(0.12, 0.39))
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
