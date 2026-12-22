import { randomSource } from './ants.js'
import { framing } from './grove.js'

const tau = 2 * Math.PI
const sin = Math.sin
const cos = Math.cos
const loop = (n, point) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

// All the objects in the clearing are measured in the same local units,
// including the lip of the spout and the hollow in the stone.
export function opening(width, mast, bottom) {
  const room = bottom - mast
  const { scale } = framing(width)
  const x = width / 2 - Math.min(width * 0.083, Math.max(0, 610 - width) * 0.108)
  return { x, y: mast + room * 0.45, scale }
}

function studio(ctx, dark, seed) {
  const rng = randomSource(seed ^ 0x21a46e7b)
  const pick = (a, b) => a + rng() * (b - a)
  const ink = dark ? '#c9dbce' : '#27473c'
  const rock = dark ? '#dfdacb' : '#494842'
  const paper = dark ? '#16191a' : '#fdfcf7'
  const leaf = dark ? '#789782' : '#547862'
  const water = dark ? '#8ccbd3' : '#357682'
  const red = dark ? '#f77a59' : '#b13d24'
  function paint(color, alpha, weight) {
    ctx.globalAlpha = alpha
    if (weight) {
      ctx.lineWidth = weight
      ctx.strokeStyle = color
      ctx.stroke()
    } else {
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  function path(points, color, alpha = 1, weight = 0) {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let j = 1; j < points.length; j++) ctx.lineTo(...points[j])
    paint(color, alpha, weight)
  }
  function oval(x, y, a, b, color, alpha = 1, weight = 0, turn = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, a, b, turn, 0, tau)
    paint(color, alpha, weight)
  }
  function blade(x, y, angle, len, width, strength, color = ink) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(len, width)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(0.27, -0.16, 0.43, -1.3, 1, -0.42)
    ctx.bezierCurveTo(0.64, -0.61, 0.44, 0.52, 0, 0)
    paint(color, strength)
    ctx.restore()
  }
  return { ctx, pick, ink, rock, leaf, paper, red, water, path, oval, blade, paint }
}

// A small patch of moss, grit and fallen bamboo leaves roots the drawing
// in the surrounding grove. No rectangular illustration background.
function litter({ oval, pick, rock, ink, blade }) {
  for (let i = 0; i < 18; i++) {
    const a = pick(0, tau)
    const x = cos(a) * pick(123, 233),
      y = sin(a) * pick(73, 132)
    for (let j = 0; j < 21; j++) {
      const r = pick(0.28, 1.8)
      oval(
        x + pick(-24, 24),
        y + pick(-13, 13),
        r,
        r * 0.66,
        rock,
        pick(0.06, 0.33),
        0,
        pick(0, tau),
      )
    }
    if (i % 3 === 0) blade(x, y, a + 1.2, pick(22, 58), pick(3, 6), pick(0.17, 0.47), ink)
  }
}

const bearing = 0.89

function stone({ ctx, pick, rock, paper, leaf, water, oval, path }, dark) {
  // Topographic contours around the impact point, entirely in the XY plane.
  const ridge = (a, t) => {
    const r =
      28 + t * (39 + 5 * sin(3 * a + 1.3) + 3 * sin(5 * a) + 2 * cos(8 * a + 1) + sin(15 * a))
    return [r * cos(a) + 9 * t, r * sin(a) * (1 - 0.14 * t) + 3 * t]
  }
  const contour = (t) => loop(116, (u) => ridge(tau * u, t))
  const edge = contour(1)
  for (let i = 1; i < 6; i++) path(contour(1 + 0.036 * i), rock, 0.036)
  path(edge, paper)
  path(edge, rock, 0.13)
  path(edge, rock, 0.81, 1.03)
  for (let i = 1; i < 14; i++) path(contour(1 - (i / 14) ** 1.25), rock, 0.41, 0.57)
  for (let i = 0; i < 52; i++)
    path(
      loop(12, (t) => ridge((tau * i) / 52, t)),
      rock,
      0.32,
      0.56,
    )
  for (let i = 0; i < 730; i++) {
    const [x, y] = ridge(pick(0, tau), pick(0, 1))
    const r = pick(0.2, 1.3)
    oval(x, y, r, r * 0.63, pick(0, 1) > 0.35 ? rock : paper, pick(0.09, 0.58), 0, pick(-1, 1))
  }
  for (const a of [0.32, 2.78, 5.01]) {
    for (let j = 0; j < 52; j++) {
      const [x, y] = ridge(a + pick(-0.37, 0.33), pick(0.75, 1.1))
      oval(x, y, pick(0.4, 2.8), pick(0.6, 2.4), leaf, pick(0.22, 0.8))
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4
    const [x, y] = ridge(a, pick(1.43, 2.22))
    const r = pick(2, 8)
    oval(x, y, r + 1, 0.83 * r, rock, 0.13)
    oval(x, y, r, 0.81 * r, paper)
    oval(x, y, r, 0.81 * r, rock, 0.28)
    oval(x, y, r, 0.81 * r, rock, 0.69, 0.8)
    oval(x, y, r * 0.68, r * 0.58, rock, 0.51, 0.6)
  }
  const circle = (r, c, a, weight) => oval(0, 0, r, r, c, a, weight)
  circle(29, rock, 0.85, 1.1)
  circle(27, rock, 0.9)
  circle(25.5, paper, 1)
  circle(25, water, dark ? 0.36 : 0.27)
  for (const r of [9, 17, 23]) circle(r, water, 0.46, 0.8)
  circle(5, water, 0.59)
}

// An open half-culm seen straight down its split. The trough ends over
// the hollow. Its exterior and the two cut edges share a single plan view.
function spout({ ctx, path, pick, ink, paper, water, blade }, dark, length) {
  ctx.save()
  ctx.rotate(bearing)
  const rim = (r) => [
    [-length, -r],
    [-18, -r],
    [-5, -r * 0.48],
    [-3, -2],
    [-3, 2],
    [-5, r * 0.48],
    [-18, r],
    [-length, r],
  ]
  path(rim(18), paper)
  path(rim(18), ink, 0.92, 1.2)
  path(rim(16), ink, 0.45, 0.8)
  path(rim(14), dark ? '#243c34' : '#afc4aa')
  path(rim(14), ink, 0.89, 1.05)
  for (let y = -12; y <= 12; y += 2)
    path(
      [
        [-length, y],
        [-18, y],
        [-5, y * 0.42],
      ],
      ink,
      0.46,
      0.63,
    )
  for (let x = -19; x > -length; x -= 8)
    path(
      [
        [x, -14],
        [x, 14],
      ],
      ink,
      0.35,
      0.55,
    )
  for (let x = -52; x > -length; x -= 94) {
    for (const d of [-1, 1]) {
      path(
        [
          [x - 4, d * 18],
          [x - 3, d * 20],
          [x + 3, d * 20],
          [x + 5, d * 18],
        ],
        ink,
        0.9,
        1.2,
      )
      path(
        [
          [x, d * 20],
          [x, d * 14],
        ],
        ink,
        0.89,
        2,
      )
    }
    path(
      [
        [x, -14],
        [x, 14],
      ],
      ink,
      0.78,
      1.4,
    )
  }
  path(rim(9), paper, 0.78)
  path(rim(9), water, 0.52)
  for (let i = 0; i < 34; i++) {
    const x = pick(-250, -35),
      y = pick(-7, 7)
    path(
      [
        [x, y],
        [x + pick(4, 26), y],
      ],
      paper,
      pick(0.37, 0.92),
      0.85,
    )
  }
  ctx.restore()
  path(
    [
      [-183, -203],
      [-146, -156],
      [-120, -132],
      [-93, -110],
      [-60, -91],
    ],
    ink,
    0.78,
    1.6,
  )
  for (let i = 0; i < 6; i++) {
    const x = -146 + i * 16,
      y = -156 + i * 13
    const a = i % 2 ? pick(-0.46, 0.27) : pick(1.46, 2.21)
    for (let j = -1; j <= 1; j++)
      blade(x, y, a + j * 0.37, pick(33, 64), pick(4, 10), pick(0.48, 0.93))
  }
}

// Water moves only in world Z. Project its apparent motion and the
// separation of the spout and stone through the same lens as the bamboo.
export function waterPoint(frame, lens, height) {
  return lens.project(frame.x, frame.y, height * frame.scale * 127)
}

export function conduit(frame, lens) {
  const lip = waterPoint(frame, lens, 1)
  const scale = lip.m * frame.scale
  // Continue past the top AND the left edge, including the whole collar.
  // Anchor the mesh and nodes at the lip, not at the moving crop boundary.
  const length = Math.max(lip.x / cos(bearing), lip.y / sin(bearing), 0) / scale + 90
  return { lip, scale, length, bearing }
}

export function drawSpout(ctx, frame, lens, dark, seed) {
  const { lip, scale, length } = conduit(frame, lens)
  ctx.save()
  ctx.translate(lip.x, lip.y)
  ctx.scale(scale, scale)
  ctx.lineJoin = 'round'
  spout(studio(ctx, dark, seed), dark, length)
  ctx.restore()
}

export function drawDrop(ctx, time, dark, frame, lens) {
  const ink = dark ? '#bbebee' : '#2c7680'
  const u = (time + 1.22) % 2.5
  const pool = waterPoint(frame, lens, 0)
  const lip = waterPoint(frame, lens, 1)
  const scale = frame.scale
  ctx.clearRect(-50, -100, 100, 150)
  ctx.save()
  if (u < 1.7) {
    const t = Math.max(0, (u - 1.28) / 0.42)
    const bead = waterPoint(frame, lens, 1 - t * t)
    ctx.translate((bead.x - pool.x) / scale, (bead.y - pool.y) / scale)
    ctx.scale(bead.m, bead.m)
    const r = 1.1 + 4.2 * Math.min(1, u / 1.28) ** 1.6
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.fillStyle = dark ? '#6096a5' : '#98cdd0'
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.1
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.62, 2.1, 3.84)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.3
    ctx.stroke()
  } else {
    const t = (u - 1.7) / 0.8
    ctx.beginPath()
    ctx.rect(-32, -32, 64, 64)
    ctx.save()
    ctx.translate((lip.x - pool.x) / scale, (lip.y - pool.y) / scale)
    ctx.scale(lip.m, lip.m)
    ctx.rotate(bearing)
    ctx.moveTo(-80, -18)
    ctx.lineTo(-18, -18)
    ctx.lineTo(-3, -4)
    ctx.lineTo(-3, 4)
    ctx.lineTo(-18, 18)
    ctx.lineTo(-80, 18)
    ctx.closePath()
    ctx.restore()
    ctx.clip('evenodd')
    for (const r of [25 * t, 25 * t - 6, 25 * t - 12]) {
      if (r <= 0) continue
      ctx.globalAlpha = 1 - t * t
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, tau)
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.7
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, r + 1, 0, tau)
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 0.9
      ctx.stroke()
    }
  }
  ctx.restore()
}

// The same leaf seen by two observers. Re-draw the veins through the
// magnifier's circular aperture at a different scale.
function observer({ ctx, ink, paper, leaf, rock, oval, path }) {
  function specimen(scale) {
    ctx.save()
    ctx.rotate(-0.58)
    ctx.scale(scale, scale)
    const edge = (u, side) => [112 * u, 9 * sin(3 * u) + side * 18 * (1 - u * u)]
    const line = [...loop(48, (t) => edge(2 * t - 1, 1)), ...loop(48, (t) => edge(1 - 2 * t, -1))]
    path(line, paper)
    path(line, leaf, 0.36)
    path(line, ink, 0.92, 0.8)
    for (let i = -4; i <= 4; i++)
      path(
        loop(40, (t) => edge(t * 2 - 1, i / 5)),
        ink,
        i ? 0.48 : 0.97,
        i ? 0.45 : 1,
      )
    for (let i = -15; i < 14; i++)
      for (const side of [-1, 1]) {
        const u = i / 16
        path(
          loop(6, (t) => edge(u + 0.12 * t, side * t)),
          ink,
          0.31,
          0.36,
        )
      }
    ctx.restore()
  }
  specimen(1)
  ctx.save()
  ctx.rotate(0.72)
  path(
    [
      [49, -6],
      [149, -10],
      [157, -7],
      [157, 7],
      [149, 10],
      [49, 6],
    ],
    paper,
  )
  path(
    [
      [49, -6],
      [149, -10],
      [157, -7],
      [157, 7],
      [149, 10],
      [49, 6],
      [49, -6],
    ],
    ink,
    0.95,
    1.5,
  )
  for (let y = -5; y <= 5; y += 2)
    path(
      [
        [64, y],
        [155, y * 1.55],
      ],
      leaf,
      0.6,
      0.85,
    )
  for (const x of [63, 67, 72, 143, 148])
    path(
      [
        [x, -9],
        [x, 9],
      ],
      rock,
      0.89,
      2,
    )
  ctx.restore()
  oval(3, 5, 63, 63, rock, 0.14)
  oval(0, 0, 62, 62, paper)
  ctx.save()
  ctx.clip()
  specimen(2.24)
  ctx.restore()
  for (const r of [56, 59, 62]) oval(0, 0, r, r, ink, 0.91, r === 59 ? 2.8 : 1.3)
  ctx.beginPath()
  ctx.arc(0, 0, 48, 3.1, 4.58)
  ctx.strokeStyle = paper
  ctx.globalAlpha = 0.94
  ctx.lineWidth = 3.7
  ctx.stroke()
}

// Bristles leave an opening in the ink. The bamboo is defined by the
// unwritten space, including the gaps between the leaves.
function refusal({ ctx, ink, paper, leaf, rock, pick, path, blade, oval, red }) {
  for (let i = 0; i < 119; i++) {
    const base = pick(-1, 1)
    const phase = pick(0, tau)
    const from = 0.48 + pick(-0.09, 0.13)
    const end = 6.29 - pick(0, 0.4) - base ** 2 * 0.64
    const brush = loop(108, (t) => {
      const a = from + (end - from) * t
      const r =
        65 + base * (23 - 14 * t) + 4 * cos(3 * a) + 2 * sin(7 * a) + 1.7 * sin(9 * a + phase)
      return [r * cos(a), r * sin(a)]
    })
    path(brush, ink, pick(0.09, 0.56), pick(0.3, 1.7))
  }
  for (let i = 0; i < 65; i++) {
    const a = pick(0.1, 1)
    const r = pick(68, 103)
    oval(r * cos(a), r * sin(a), pick(0.3, 1.9), 0.8, ink, pick(0.23, 0.81))
  }
  for (let i = 0; i < 5; i++) {
    const x = -76 + i * 13,
      y = 31 - i * 14
    blade(x, y, -1.49 + i * 0.52, 61 - i * 4, 10, 1, paper)
  }
  path(
    [
      [-92, 51],
      [-70, 23],
      [-24, -30],
    ],
    paper,
    1,
    1.65,
  )
  ctx.save()
  ctx.translate(62, 26)
  ctx.rotate(0.6)
  path(
    [
      [0, 0],
      [25, -8],
      [39, -6],
      [39, 6],
      [24, 7],
    ],
    rock,
  )
  for (let i = 0; i < 18; i++)
    path(
      [
        [0, 0],
        [28, pick(-6, 6)],
        [38, pick(-5, 5)],
      ],
      paper,
      0.35,
      0.58,
    )
  path(
    [
      [39, -6],
      [146, -6],
      [146, 6],
      [39, 6],
    ],
    leaf,
    0.79,
  )
  for (const i of [41, 44, 48, 140])
    path(
      [
        [i, -6],
        [i, 6],
      ],
      ink,
      1,
      1.64,
    )
  path(
    [
      [53, -6],
      [53, 6],
    ],
    red,
    1,
    3,
  )
  path(
    [
      [56, -3],
      [139, -3],
    ],
    paper,
    0.84,
    1,
  )
  ctx.restore()
}

// A compass on a bed of iron filings. Each stroke follows the local
// direction of the field of the needle beneath it.
function field({ ctx, ink, paper, leaf, red, rock, pick, path, oval }) {
  ctx.save()
  ctx.rotate(-0.46)
  for (let i = 0; i < 1080; i++) {
    const a = pick(0, tau)
    const r = 61 + pick(0, 1) ** 1.4 * (49 + 46 * cos(a) ** 2)
    const x = r * cos(a),
      y = r * sin(a)
    const contribution = (pole) => ((x - pole) ** 2 + y * y) ** -1.5
    const l = contribution(-42),
      h = contribution(42)
    const direction = Math.atan2(y * (l - h), (x + 42) * l - (x - 42) * h) + pick(-0.12, 0.12)
    const d = pick(1.8, 7.8)
    path(
      [
        [x, y],
        [x + d * cos(direction), y + d * sin(direction)],
      ],
      ink,
      pick(0.12, 0.74),
      pick(0.4, 1.35),
    )
  }
  oval(2, 4, 57, 57, rock, 0.17)
  oval(0, 0, 55, 55, paper)
  for (const r of [10, 26, 38, 46, 49, 54]) oval(0, 0, r, r, ink, 0.88, r === 49 ? 2.4 : 0.9)
  for (let i = 0; i < 80; i++) {
    const a = (tau * i) / 80
    const d = i % 5 === 0 ? 36 : 41
    path(
      [
        [d * cos(a), d * sin(a)],
        [46 * cos(a), 46 * sin(a)],
      ],
      rock,
      0.86,
      i % 5 === 0 ? 1.3 : 0.7,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const r = i % 2 ? 23 : 34
    path(
      [
        [0, 0],
        [r * cos(a), r * sin(a)],
        [6 * cos(a + 0.28), 6 * sin(a + 0.28)],
      ],
      leaf,
      0.62,
    )
  }
  for (const d of [1, -1]) {
    path(
      [
        [0, -8],
        [42 * d, 0],
        [0, 8],
      ],
      d === 1 ? red : ink,
    )
    path(
      [
        [0, -8],
        [42 * d, 0],
        [0, 0],
      ],
      paper,
      0.35,
    )
  }
  oval(0, 0, 4.7, 4.7, paper)
  oval(0, 0, 3, 3, rock)
  ctx.restore()
}

// A direct strand crosses the successive chambers of a spiral shell.
function depth({ ctx, ink, paper, leaf, rock, red, path, oval }) {
  ctx.save()
  ctx.rotate(-0.44)
  function spiral(t, inset = 0) {
    const r = 101 * Math.exp(-0.179 * t) * (1 - inset)
    return [r * cos(t), r * sin(t)]
  }
  const shell = loop(352, (u) => spiral(24 * u))
  path(shell, paper)
  path(shell, rock, 0.09)
  path(shell, ink, 0.87, 1.8)
  for (let i = 1; i < 9; i++)
    path(
      loop(216, (u) => spiral(16 * u, i * 0.072)),
      leaf,
      0.49,
      0.69,
    )
  for (let t = 0; t < 20; t += 0.29) {
    const chamber = loop(16, (u) =>
      spiral(t + sin(Math.PI * u) * 0.24, u * (1 - Math.exp(-0.179 * tau))),
    )
    path(chamber, rock, 0.78, 1)
  }
  // The thread spans in one step what the spiral reaches in many.
  path(
    [
      [102, 0],
      [0, 0],
    ],
    paper,
    1,
    5.1,
  )
  path(
    [
      [102, 0],
      [0, 0],
    ],
    red,
    0.95,
    2.15,
  )
  for (const x of [0, 102]) {
    oval(x, 0, 4.7, 4.7, paper)
    oval(x, 0, 3.5, 3.5, red)
  }
  ctx.restore()
}

// A split seed puts out a branching root system. The weight carried
// by each fork divides between the two possible continuations.
function tree({ ctx, ink, paper, leaf, rock, pick, path, oval, blade }) {
  function root(x, y, a, length, mass, level) {
    const turn = pick(-0.24, 0.24)
    const limb = loop(12, (t) => [
      x + length * t * cos(a + turn * t),
      y + length * t * sin(a + turn * t),
    ])
    const end = limb.at(-1)
    path(limb, ink, 0.83, 0.53 + mass * 0.95)
    if (mass > 2) path(limb, paper, 0.76, mass * 0.3)
    if (level === 0) {
      for (let i = -1; i <= 1; i += 2)
        blade(...end, a + i * 0.39, pick(8, 16), pick(2, 5), pick(0.43, 0.94), leaf)
      return
    }
    const split = pick(0.29, 0.71)
    root(...end, a + turn - pick(0.27, 0.73), length * pick(0.6, 0.88), mass * split, level - 1)
    root(
      ...end,
      a + turn + pick(0.27, 0.73),
      length * pick(0.6, 0.88),
      mass * (1 - split),
      level - 1,
    )
  }
  for (let i = 0; i < 5; i++) root(0, 0, (i * tau) / 5 + 0.07, pick(26, 38), pick(4, 7), 4)
  ctx.save()
  ctx.rotate(0.37)
  oval(0, 0, 17, 23, paper)
  for (const sign of [-1, 1]) {
    oval(sign * 10, 0, 9, 21, rock, 0.74, 0, sign * 0.26)
    for (let i = 1; i < 5; i++) oval(sign * 10, 0, 1.7 * i, 19, paper, 0.75, 0.64, sign * 0.26)
  }
  ctx.restore()
}

// Individual parachutes scatter away from a single seed head.
function diffusion({ ink, paper, leaf, pick, path, oval, blade }) {
  const x = -37,
    y = 6
  const parachute = (u, v, a, r, alpha) => {
    const tx = u + r * cos(a),
      ty = v + r * sin(a)
    path(
      [
        [u, v],
        [tx, ty],
      ],
      ink,
      alpha,
      0.86,
    )
    oval(u, v, 2.4, 0.95, ink, alpha, 0, a)
    for (let i = -5; i <= 5; i++) {
      const d = 8 + 3 * cos(0.46 * i)
      path(
        [
          [tx, ty],
          [tx + d * cos(a + i * 0.33), ty + d * sin(a + i * 0.33)],
        ],
        ink,
        alpha,
        0.59,
      )
    }
  }
  const stem = loop(34, (t) => [x - 59 * t ** 1.5, y + 103 * t])
  path(stem, ink, 0.87, 4.5)
  path(stem, paper, 0.9, 1.8)
  blade(-86, 94, -0.23, 87, 12, 0.85, leaf)
  oval(x, y, 63, 63, paper, 0.74)
  oval(x, y, 16, 16, ink, 0.83)
  for (let i = 0; i < 166; i++) {
    const a = 2.39996 * i
    const d = Math.sqrt(1 - i / 166)
    if (cos(a) > 0.48 && sin(a) < 0.3 && pick(0, 1) > 0.38) continue
    parachute(x + 15 * d * cos(a), y + 15 * d * sin(a), a, 52 * d, 0.46 + 0.44 * d)
  }
  for (let i = 0; i < 16; i++) {
    const t = (i + 1) / 16
    parachute(
      18 + 129 * t,
      -47 * t + pick(-64, 71) * t ** 0.49,
      pick(-1.54, 1.29),
      pick(12, 25),
      pick(0.56, 0.94),
    )
  }
}

const motifs = { rings: stone, observer, 'via-negativa': refusal, field, depth, tree, diffusion }

export function drawOpening(ctx, frame, art, dark, seed) {
  ctx.save()
  ctx.translate(frame.x, frame.y)
  ctx.scale(frame.scale, frame.scale)
  const tools = studio(ctx, dark, seed)
  litter(tools)
  const motif = motifs[art] ?? field
  motif(tools, dark)
  ctx.restore()
}
