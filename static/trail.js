import { colony } from './ants.js'
import {
  perspective,
  drawGrove,
  patchSeed,
  framing,
  stand,
  cameraLens,
  drawCanopy,
} from './grove.js'
import { opening, drawOpening, drawSpout, drawDrop } from './clearing.js'
const forest = document.querySelector('.grove')
const bamboo = forest.querySelector('.bamboo')
const canvas = forest.querySelector('.foragers')
const ctx = canvas.getContext('2d')
const seed = Number(bamboo.dataset.seed)
const art = bamboo.dataset.art
const drip = art === 'rings' ? document.createElement('canvas') : null
if (drip) {
  drip.className = 'drip'
  forest.append(drip)
}
const compact = matchMedia('(max-width: 1119px)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ground = bamboo.getContext('2d')
const article = document.querySelector('.essay')
const patches = new Map()
let width,
  height,
  header,
  clearing,
  lens,
  span,
  ratio,
  pad,
  bleed,
  night,
  small,
  last,
  request,
  frame,
  previous = 0,
  preparing = false
let visible = [],
  rectangles = [],
  obstacles = [],
  scroll = 0
const idle = window.requestIdleCallback?.bind(window) ?? ((fn) => setTimeout(fn, 40))

// Cache only the nearby reaches, including the next one in the direction
// of travel. World coordinates and colony states never follow the camera.
function reach(index) {
  const saved = patches.get(index)
  if (saved?.image) return saved
  const key = patchSeed(seed, index)
  const view = perspective(width, index, key)
  const model = saved?.model ?? colony(key, 25 + (key % 18))
  const image = document.createElement('canvas')
  image.width = Math.ceil(width * ratio)
  image.height = Math.ceil((span + 2 * bleed) * ratio)
  const pen = image.getContext('2d')
  pen.scale(ratio, ratio)
  pen.translate(0, bleed)
  drawGrove(pen, view, model, key, night, seed)
  if (index === 0) drawOpening(pen, clearing, art, night, seed)
  const tile = { index, view, model, image, plants: saved?.plants ?? stand(key) }
  patches.set(index, tile)
  return tile
}

function measure() {
  rectangles = []
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  function add(rect) {
    if (rect.width > 0 && rect.height > 0)
      rectangles.push({
        x: rect.left,
        right: rect.right,
        top: rect.top + scrollY,
        bottom: rect.bottom + scrollY,
      })
  }
  if (small) {
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent.trim() || node.parentElement.closest('.katex,pre,table,.rail')) continue
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) add(r)
    }
  }
  for (const node of document.querySelectorAll(
    small ? 'figure,img,pre,table,.katex,.mobile-toc,footer' : 'figcaption,footer',
  ))
    add(node.getBoundingClientRect())
}

function camera() {
  frame = null
  const y = Math.max(0, scrollY)
  const fromHeader = article.getBoundingClientRect().top
  const toFooter = article.getBoundingClientRect().bottom
  forest.style.setProperty('--light-top', fromHeader + 'px')
  forest.style.setProperty('--light-end', toFooter + 'px')
  obstacles = rectangles.filter((r) => r.bottom >= y - 54 && r.top <= y + height + 54)
  // Keep the opening attached to the text until it has left the screen.
  scroll = Math.min(y, header) + Math.max(0, y - header) * (reduced.matches ? 1 : span / 980)
  if (drip) {
    const { x, y: cy, scale } = clearing
    drip.style.transform = `translate(${x - 50 * scale}px,${cy - scroll - 100 * scale}px)`
  }
  const direction = scroll < previous ? -1 : 1
  previous = scroll
  const first = Math.max(0, Math.floor((scroll - pad) / span))
  const last = Math.floor((scroll + height + pad) / span)
  visible = []
  const nearby = []
  lens = cameraLens(width, height, scroll)
  ground.clearRect(0, 0, width, height)
  for (let i = first; i <= last; i++) {
    const tile = reach(i)
    nearby.push(tile)
    const top = i * span - scroll
    if (top < height + bleed && top + span > -bleed)
      ground.drawImage(
        tile.image,
        0,
        top - bleed,
        tile.image.width / ratio,
        tile.image.height / ratio,
      )
    if (top < height && top + span > 0) visible.push(tile)
  }
  if (drip && scroll < header) drawSpout(ground, clearing, lens, night, seed)
  drawCanopy(ground, lens, nearby, night)
  for (const index of patches.keys())
    if (index < first - 1 || index > last + 1) patches.delete(index)
  if (!preparing && !reduced.matches) {
    preparing = true
    idle(() => {
      preparing = false
      const next = direction > 0 ? last + 1 : first - 1
      if (next >= 0 && Math.abs(next * span - scroll) < height + 2 * span) reach(next)
    })
  }
  draw()
}
function move() {
  if (!frame) frame = requestAnimationFrame(camera)
}
function insect(a, p, view, opacity) {
  const angle = a.angle + view.angle
  const k = Math.min(1.23, p.k) * a.size * 0.92
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate(p.x, p.y)
  ctx.rotate(angle)
  ctx.scale(k, k)
  ctx.lineCap = 'round'
  ctx.lineWidth = 0.86
  ctx.strokeStyle = night ? '#e7836d' : '#6e211c'
  ctx.fillStyle = night ? '#dc6953' : '#8a2119'
  ctx.beginPath()
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const phase = Math.sin(a.phase + Math.PI * i) * side
      ctx.moveTo(0.5 + 1.55 * i, side * 0.7)
      ctx.lineTo(i * 3.45 + phase, side * 3.45)
      ctx.lineTo(i * 6.1 + phase * 1.65, side * a.legs * (4.8 + 0.65 * phase))
    }
    ctx.moveTo(5.5, side)
    ctx.lineTo(7.2, side * 2.5)
    ctx.lineTo(9.4, side * (3.9 + 0.38 * Math.cos(a.phase)))
  }
  ctx.moveTo(-5, 0)
  ctx.lineTo(5, 0)
  ctx.stroke()
  for (const [x, rx, ry] of [
    [-4.4, 3.35 * a.abdomen, 2.48 * a.abdomen],
    [0.85, 2.04, 1.56],
    [4.69, 2.03 * a.head, 1.94 * a.head],
  ]) {
    ctx.beginPath()
    ctx.ellipse(x, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (a.loaded) {
    ctx.fillStyle = night ? '#d9cd9d' : '#957745'
    ctx.beginPath()
    ctx.ellipse(7.62, 0, 1.72, 1.04, 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function visibility(x, y) {
  let d = 33
  const row = y + scrollY
  for (const r of obstacles) {
    const dy = Math.max(r.top - row, row - r.bottom, 0)
    if (dy >= d) continue
    d = Math.min(d, Math.hypot(Math.max(r.x - x, x - r.right, 0), dy))
    if (d < 8) return 0
  }
  const t = (d - 8) / 25
  return t * t * (3 - 2 * t)
}
function draw() {
  if (drip && scroll < header)
    drawDrop(
      drip.getContext('2d'),
      reduced.matches ? 0 : performance.now() / 1000,
      night,
      clearing,
      lens,
    )
  ctx.clearRect(0, 0, width, height)
  for (const { view, model, index } of visible) {
    const top = index * span - scroll
    for (const a of model.ants) {
      const p = view.place(a.x, a.y)
      p.y += top
      if (p.y < 0 || p.y > height + 15) continue
      const opacity = visibility(p.x, p.y)
      if (opacity > 0.015) insect(a, p, view, opacity)
    }
  }
}
function tick(now) {
  const dt = Math.min(0.08, (now - last) / 1000)
  if (dt >= 0.031) {
    for (const tile of visible) tile.model.advance(dt)
    if (!frame) draw()
    last = now
  }
  request = requestAnimationFrame(tick)
}
function motion() {
  cancelAnimationFrame(request)
  if (!document.hidden && !reduced.matches) {
    last = performance.now()
    request = requestAnimationFrame(tick)
  }
}
function resize() {
  const w = forest.clientWidth,
    h = forest.clientHeight
  if (!w || !h) return
  const dark = document.documentElement.dataset.theme === 'dark'
  const scale = Math.min(2, devicePixelRatio, Math.sqrt(3600000 / (w * h)))
  const top = article.getBoundingClientRect().top + scrollY
  if (width !== w || night !== dark || ratio !== scale || top !== header) {
    for (const tile of patches.values()) tile.image = null
  }
  width = w
  height = h
  night = dark
  ratio = scale
  header = top
  clearing = opening(w, document.querySelector('.mast').offsetHeight, header)
  if (drip) {
    const s = clearing.scale
    drip.width = Math.ceil(100 * s * ratio)
    drip.height = Math.ceil(150 * s * ratio)
    drip.style.width = 100 * s + 'px'
    drip.style.height = 150 * s + 'px'
    const pen = drip.getContext('2d')
    pen.setTransform(drip.width / 100, 0, 0, drip.height / 150, 0, 0)
    pen.translate(50, 100)
  }
  small = compact.matches
  span = framing(w).span
  // Branches can extend into the next reach. Cached ground needs only
  // enough extra space for a fallen leaf at its border.
  pad = Math.ceil(340 * clearing.scale)
  bleed = Math.ceil(72 * clearing.scale)
  for (const layer of [bamboo, canvas]) {
    layer.width = Math.round(w * ratio)
    layer.height = Math.round(h * ratio)
    layer.getContext('2d').setTransform(layer.width / w, 0, 0, layer.height / h, 0, 0)
  }
  measure()
  camera()
  motion()
}
new ResizeObserver(resize).observe(forest)
new ResizeObserver(() => {
  measure()
  move()
}).observe(article)
new MutationObserver(resize).observe(document.documentElement, { attributeFilter: ['data-theme'] })
reduced.addEventListener('change', () => {
  motion()
  move()
})
document.addEventListener('visibilitychange', motion)
window.addEventListener('scroll', move, { passive: true })
resize()
