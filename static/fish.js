import { riverHeight, riverWidth } from './river.js'

// Underwater camera. Deeper layers appear below the waterline, with
// reduced contrast, softer edges and a narrower river bed.
const fade = (t) => Math.min(1, Math.max(0, t))
const far = 3.08
export const limits = (view) => [view.camera * 1000, (view.camera + far - 0.83) * 1000]

function banks(distance, view) {
  const [a, b] = view.channel(view.camera - distance)
  const scale = ((900 / distance) * view.width) / riverWidth
  return [view.width * 0.5 + scale * a, (b - a) * scale]
}

// This clip follows the visible waterline and prevents bloom over the banks.
export function riverClip(view) {
  const mask = new Path2D()
  for (let side = 0; side <= 1; side++) {
    for (let i = 0; i <= 110; i++) {
      const d = 0.89 + 0.027 * (side ? 110 - i : i)
      const [left, span] = banks(d, view)
      const y = view.bottom - view.height + ((300 + 378 / d) * view.height) / riverHeight
      mask.lineTo(left + span * side, y)
    }
  }
  mask.closePath()
  return mask
}

export function waterPointer(pointer, world, view) {
  const y = ((pointer.y - view.bottom + view.height) * riverHeight) / view.height
  if (y <= 300) return null
  const z = world.depth * 0.32
  const distance = (378 + z * 0.62) / (y - 300)
  if (distance < 0.9 || distance >= far) return null
  const [left, span] = banks((distance * 378) / (378 + 0.62 * z), view)
  const u = ((pointer.x - left) / span - 0.5) / (0.94 - (0.31 * z) / world.depth) + 0.5
  if (u < 0 || u > 1) return null
  return { x: u * world.width, y: (view.camera + far - distance) * 1000, z, power: pointer.power }
}

function position(x, y, z, world, view) {
  const d = view.camera + far - y / 1000
  const [left, span] = banks((d * 378) / (378 + 0.62 * z), view)
  const depth = z / world.depth
  const u = 0.5 + (x / world.width - 0.5) * (0.94 - 0.31 * depth)
  const screenY = 300 + (378 + 0.62 * z) / d
  return { x: left + span * u, y: view.bottom - view.height + (screenY * view.height) / riverHeight }
}

export function projectFish(b, view) {
  const d = view.camera + far - b.y / 1000
  if (d < 0.89 || d > far) return null
  const { x, y } = position(b.x, b.y, b.z, b.world, view)
  if (y > view.bottom + 10) return null
  const next = position(b.x + 0.045 * b.vx, b.y + 0.045 * b.vy, b.z + 0.045 * b.vz, b.world, view)
  const depth = b.z / b.world.depth
  const size =
    (Math.min(1.22, Math.max(0.73, Math.sqrt(view.width / 1220))) *
      (b.large ? 12 : 9.5) *
      (1 - 0.29 * depth)) /
    d
  const ink = fade((far - d) / 0.8) * fade(1.6 / d) * (0.98 - 0.68 * depth)
  return { x, y, span: size, angle: Math.atan2(next.y - y, next.x - x), depth, ink }
}

// Small luminous bodies with a soft aureole, a flexing tail and a pale
// line of reflected light along the back.
export function drawFish(ctx, b, view) {
  const scale = view.span / 48
  const tail = Math.sin(b.phase * 1.34) * 6
  const bend = Math.sin(b.phase * 1.34 + 0.86) * 3.6
  ctx.save()
  ctx.translate(view.x, view.y)
  ctx.rotate(view.angle)
  ctx.scale(scale, scale)
  ctx.globalCompositeOperation = 'lighter'
  ctx.save()
  ctx.scale(1.42 + view.depth, 0.9 + view.depth)
  const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 35)
  halo.addColorStop(0, '#ffffff9e')
  halo.addColorStop(0.48, '#ffffff28')
  halo.addColorStop(1, '#ffffff00')
  ctx.fillStyle = halo
  ctx.fillRect(-36, -36, 72, 72)
  ctx.restore()
  ctx.globalAlpha *= 1 - 0.65 * view.depth ** 2
  ctx.fillStyle = '#ffffffde'
  ctx.beginPath()
  ctx.moveTo(19, 0)
  ctx.bezierCurveTo(16, -6, 5, -7, -12, bend - 1)
  ctx.bezierCurveTo(-18, bend - 1, -19, tail - 5, -26, tail - 6)
  ctx.lineTo(-22, tail)
  ctx.lineTo(-26, tail + 6)
  ctx.bezierCurveTo(-19, tail + 5, -18, bend + 1, -12, bend + 1)
  ctx.bezierCurveTo(5, 7, 16, 6, 19, 0)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(-12, bend)
  ctx.bezierCurveTo(2, -4, 14, -4, 17, 0)
  ctx.bezierCurveTo(10, -2, 4, -2, -12, bend)
  ctx.fill()
  ctx.restore()
}
