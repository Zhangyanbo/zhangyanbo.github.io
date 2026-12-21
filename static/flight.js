import { cameraTravel, river } from './river.js'
import { landscape } from './landscape.js'
import { populateAir, projectBird, pointerRay } from './air.js'
import { step } from './flock.js'
import { traceBird } from './birds.js'
import { airState, waterState } from './states.js'
import { createSchool, swim } from './school.js'
import { projectFish, drawFish, waterPointer, limits, riverClip } from './fish.js'

const sky = document.querySelector('.sky')
const canvas = sky.querySelector('.birds')
const land = sky.querySelector('.land')
const sunlight = sky.querySelector('.sky-light')
const grid = sky.querySelector('.river')
const terrain = river(Number(grid.dataset.seed))
const paintTerrain = landscape(grid, terrain)
const pageContent = document.querySelector('main').firstElementChild
const rail = document.querySelector('.rail')
const ctx = canvas.getContext('2d')
const viewpoint = { camera: 0, height: 0, channel: terrain.channel }
let school, schoolLength
const night = () => document.documentElement.dataset.theme === 'dark'
// Fill each brush stroke separately so overlapping strokes keep their ink.
const brush = {
  moveTo(x, y) {
    ctx.beginPath()
    ctx.moveTo(x, y)
  },
  bezierCurveTo: (...points) => ctx.bezierCurveTo(...points),
  lineTo: (...points) => ctx.lineTo(...points),
  closePath() {
    ctx.closePath()
    ctx.fill()
  },
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let flock, request, last, pointer, width, height, content, visibleContent

// Cache the bounds of actual text, including short lines and links. They affect
// the opacity of the ink only, never the direction in which a bird travels.
function measureText() {
  const range = document.createRange()
  // A formula can have hundreds of glyph nodes. Measure the block once
  // and keep the sticky table of contents in viewport coordinates.
  const nodes = document.createTreeWalker(pageContent, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT
      if (node.matches('.rail,.katex,.katex-block,.table-wrap,pre')) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_SKIP
    },
  })
  content = []
  const scroll = scrollY
  function add(rect, fixed = false) {
    const offset = fixed ? 0 : scroll
    content.push({
      fixed,
      left: rect.left,
      right: rect.right,
      top: rect.top + offset,
      bottom: rect.bottom + offset,
    })
  }
  for (const el of document.querySelectorAll('.mast .brand, .mast nav')) {
    add(el.getBoundingClientRect(), true)
  }
  while (nodes.nextNode()) {
    const node = nodes.currentNode
    if (!node.textContent.trim()) continue
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) add(rect)
  }
  for (const el of document.querySelectorAll(
    'footer,.contact,.story .icon,main img,.katex-block,.katex:not(.katex-display > .katex),.table-wrap,pre',
  )) {
    add(el.getBoundingClientRect())
  }
}
let queued = false
function camera(resize = false) {
  queued = false
  const y = Math.max(0, scrollY)
  // Check each silhouette against this screen of text only, even on a long post.
  visibleContent = content.filter((r) => r.fixed || (r.top < y + height + 160 && r.bottom > y - 160))
  if (rail && rail.offsetWidth) {
    const { left, right, top, bottom } = rail.getBoundingClientRect()
    visibleContent.push({ fixed: true, left, right, top, bottom })
  }
  const bounds = sunlight.getBoundingClientRect()
  const open = height - pageContent.getBoundingClientRect().bottom
  const light = opacity({
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
    span: bounds.width * 0.24,
    ink: 1,
  })
  sunlight.style.opacity = 0.08 + 0.92 * Math.max(light, Math.max(0, 1 - y / 104))
  land.style.setProperty('--open', Math.max(-110, open - 88) + 'px')
  if (resize) {
    const travel = cameraTravel(Math.max(0, document.body.scrollHeight - height))
    schoolLength = 1000 * (3.25 + travel)
    flock = populateAir(airState, travel, flock)
  }
  viewpoint.width = width
  viewpoint.bottom = height
  viewpoint.height = land.clientHeight
  const { position, visibility } = paintTerrain(reduced.matches ? 0 : y, resize)
  viewpoint.camera = position
  viewpoint.visibility = visibility
  viewpoint.clip = riverClip(viewpoint)
}
function onScroll() {
  if (queued) return
  queued = true
  if (reduced.matches)
    requestAnimationFrame(() => {
      if (queued) {
        camera()
        draw()
      }
    })
}
function resize() {
  if (flock && width === sky.clientWidth && height === sky.clientHeight) {
    measureText()
    camera(true)
    draw()
    return
  }
  width = sky.clientWidth
  height = sky.clientHeight
  const ratio = Math.min(2, devicePixelRatio, Math.sqrt(4800000 / (width * height)))
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  measureText()
  camera(true)
  draw()
}
function opacity(b) {
  const row = b.y + scrollY
  const pad = b.span * 0.44 + 4
  const fade = width < 600 ? 17 : Math.min(65, width * 0.08)
  let distance = pad + fade
  for (const r of visibleContent) {
    const y = r.fixed ? b.y : row
    const dy = Math.max(r.top - y, y - r.bottom, 0)
    if (dy >= distance) continue
    const dx = Math.max(r.left - b.x, b.x - r.right, 0)
    if (dx < distance) distance = Math.min(distance, Math.sqrt(dx * dx + dy * dy))
    if (distance <= pad) break
  }
  const a = Math.max(0, (distance - pad) / fade)
  return b.ink * (0.045 + 0.955 * a * a * (3 - 2 * a))
}

function silhouette(b, view, x, y) {
  const k = view.span / 50
  ctx.save()
  ctx.globalAlpha = opacity({ ...view, x, y })
  ctx.translate(x, y)
  ctx.scale(k, k)
  traceBird(brush, b, view)
  ctx.restore()
}
function draw() {
  ctx.clearRect(0, 0, width, height)
  if (night()) {
    if (!school || school[0].world.height < schoolLength)
      school = createSchool(schoolLength, Math.random, waterState)
    ctx.save()
    ctx.clip(viewpoint.clip)
    const visible = []
    for (const b of school) {
      const fish = projectFish(b, viewpoint)
      if (fish && fish.ink > 0.02) visible.push([b, fish])
    }
    visible.sort((a, b) => b[0].z - a[0].z)
    for (const [b, fish] of visible) {
      ctx.globalAlpha = opacity(fish)
      drawFish(ctx, b, fish)
    }
    ctx.restore()
    return
  }
  ctx.fillStyle = '#191a1b'
  for (const b of flock) {
    const view = projectBird(b, viewpoint)
    if (view && view.ink > 0.015) silhouette(b, view, view.x, view.y)
  }
}
function tick(now) {
  // Reproject the terrain and flock in one frame, even on displays
  // refreshing faster than the simulation.
  const moved = queued
  if (moved) camera()
  const dt = Math.min(0.05, (now - last) / 1000)
  if (dt >= 0.016) {
    last = now
    if (pointer?.leaving && (pointer.power -= dt * 2.5) <= 0) pointer = null
    if (night() && school) {
      swim(
        school,
        dt,
        pointer ? waterPointer(pointer, school[0].world, viewpoint) : null,
        limits(viewpoint),
      )
    } else
      step(
        flock,
        dt,
        pointer ? { power: pointer.power, ray: (b) => pointerRay(b, pointer, viewpoint) } : null,
      )
  }
  if (moved || dt >= 0.016) draw()
  request = requestAnimationFrame(tick)
}
function motion() {
  cancelAnimationFrame(request)
  if (!reduced.matches && !document.hidden) {
    last = performance.now()
    request = requestAnimationFrame(tick)
  }
}
function point(e) {
  pointer = { x: e.clientX, y: e.clientY, power: 1 }
}
function release() {
  if (pointer) pointer.leaving = true
}
window.addEventListener('pointermove', point, { passive: true })
window.addEventListener('pointerdown', point, { passive: true })
window.addEventListener('pointercancel', release)
document.addEventListener('pointerleave', release)
window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') release()
})
window.addEventListener('blur', release)
window.addEventListener('scroll', onScroll, { passive: true })
reduced.addEventListener('change', () => {
  motion()
  camera()
  draw()
})
document.addEventListener('visibilitychange', motion)
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ['data-theme'] })
const observer = new ResizeObserver(resize)
observer.observe(sky)
observer.observe(document.body)
resize()
document.fonts.ready.then(() => {
  measureText()
  camera()
  draw()
})
motion()
sky.classList.add('live')
