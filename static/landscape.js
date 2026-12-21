import { cameraTravel, riverWidth, riverHeight } from './river.js'

// The camera looks upstream. Moving it downstream increases the distance
// of every visible strip. Only the newly exposed foreground needs sampling.
export function landscape(canvas, terrain) {
  const ctx = canvas.getContext('2d')
  const idle = window.requestIdleCallback?.bind(window) ?? ((fn) => setTimeout(fn, 24))
  let position,
    direction = 1,
    pending = false

  function preload() {
    if (pending) return
    pending = true
    idle(() => {
      pending = false
      if (terrain.preload(position, direction, 6)) preload()
    })
  }
  // Store the projected ridges for occlusion. Each strip has uniform
  // horizontal spacing, so sampling a given ray only takes two points.
  const slopes = []
  function visibility(x, y, distance) {
    if (y < 0) return 1
    let clearance = 100
    for (let k = slopes.length - 1; k >= 0; k--) {
      const { row, d } = slopes[k]
      if (d > distance) break
      const t = (x - row[0]) / (row[4] - row[0])
      if (t < 0 || t >= row.length / 4 - 1) continue
      const i = Math.floor(t) * 4 + 1
      const surface = row[i] + (row[i + 4] - row[i]) * (t % 1)
      clearance = Math.min(clearance, surface - y)
      if (clearance <= 0) return 0
    }
    return Math.min(1, clearance / 9)
  }
  function paint(row, ink, d) {
    if (ink < 0.008) return
    slopes.push({ row, d })
    ctx.beginPath()
    ctx.moveTo(row[0], row[1])
    for (let j = 4; j < row.length; j += 4) ctx.lineTo(row[j], row[j + 1])
    ctx.lineWidth = 1
    // Close only the fill, so there are no vertical lines on the river.
    ctx.lineTo(row[row.length - 4], 1200)
    ctx.lineTo(row[0], 1200)
    ctx.globalAlpha = 1
    ctx.fill()
    ctx.globalAlpha = ink
    ctx.beginPath()
    ctx.moveTo(row[0], row[1])
    for (let j = 4; j < row.length; j += 4) ctx.lineTo(row[j], row[j + 1])
    ctx.stroke()
    ctx.beginPath()
    for (let j = 0; j < row.length; j += 4) {
      ctx.moveTo(row[j], row[j + 1])
      ctx.lineTo(row[j + 2], row[j + 3])
    }
    ctx.lineWidth = 0.74
    ctx.stroke()
  }

  return (scroll, resize = false) => {
    const camera = cameraTravel(scroll)
    if (!resize && camera === position) return { position, visibility }
    if (position !== undefined && position !== camera) direction = Math.sign(camera - position)
    position = camera
    if (resize || !canvas.width) {
      const ratio = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt(2800000 / (canvas.clientWidth * canvas.clientHeight)),
      )
      canvas.width = Math.round(canvas.clientWidth * ratio)
      canvas.height = Math.round(canvas.clientHeight * ratio)
      ctx.setTransform(canvas.width / riverWidth, 0, 0, canvas.height / riverHeight, 0, 0)
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = '#282a2c'
      ctx.lineJoin = 'round'
    }
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, riverWidth, riverHeight)
    slopes.length = 0
    terrain.render(position, paint)
    preload()
    return { position, visibility }
  }
}
