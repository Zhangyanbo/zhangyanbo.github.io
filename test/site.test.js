import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { river, projectWorld } from '../static/river.js'
import { createSchool, swim } from '../static/school.js'
import { projectFish, waterPointer } from '../static/fish.js'
import { airState, waterState } from '../dist/states.js'
import { projectBird, pointerRay, location, populateAir, initialAir } from '../static/air.js'
import { createFlock, step } from '../static/flock.js'
import { parse } from 'yaml'
import { valley } from '../src/terrain.js'
import { escape } from '../src/markdown.js'
import { colony, patch } from '../static/ants.js'
import { cameraLens, framing, patchSeed, perspective, stand } from '../static/grove.js'
import { conduit, opening, waterPoint } from '../static/clearing.js'

const files = readdirSync('dist', { recursive: true })
const read = (path) => readFileSync('dist/' + path, 'utf8')
const pages = files.filter((path) => path.endsWith('.html'))
const index = (path) => (path.endsWith('/') ? path + 'index.html' : path)

test('Local links, figures, downloads and in-page anchors resolve', () => {
  const missing = []
  for (const path of pages) {
    const html = read(path)
    for (const [, attr] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (!/^(\/|#)/.test(attr)) continue
      const url = new URL(attr, 'http://localhost/' + path)
      const key = index(decodeURIComponent(url.pathname)).slice(1)
      if (
        !existsSync('dist/' + key) ||
        (url.hash && !read(key).includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'))
      ) {
        missing.push([path, attr])
      }
    }
  }
  assert.deepEqual(missing, [])
})

test('No subscription links, autodiscovery or feed files remain on any route', () => {
  assert.deepEqual(
    files.filter((f) => f.endsWith('.xml')),
    ['sitemap.xml'],
  )
  for (const path of pages)
    assert.doesNotMatch(read(path), /\bRSS\b|订阅|index\.xml|atom\+xml/i, path)
})

test('Insights and their labels share stable bilingual links and retain their order', () => {
  const { url } = parse(readFileSync('content/site.yaml', 'utf8'))
  const { notes, labels } = parse(readFileSync('content/insights.yaml', 'utf8'))
  const ids = notes.map((note) => note.id)
  for (const root of ['', 'en/']) {
    const path = root + 'insights/'
    const title = root ? 'Insights' : '顿悟'
    const html = read(path + 'index.html')
    assert.ok(html.includes(`href="/${path}" aria-current="page">${title}</a>`))
    assert.ok(html.includes(`class="locale" href="/${root ? '' : 'en/'}insights/"`))
    assert.ok(read('sitemap.xml').includes(`<loc>${url}/${path}</loc>`))
    const entries = [
      ...html.matchAll(/<article class="insight" id="([^"]+)">([\s\S]*?)<\/article>/g),
    ]
    assert.deepEqual(
      entries.map((m) => m[1]),
      ids,
    )
    for (const [i, [, id, content]] of entries.entries()) {
      const permalink = content.match(/<a class="insight-number"[^>]*>\d+<\/a>/)[0]
      assert.ok(permalink.includes(`href="#${id}"`))
      assert.ok(permalink.endsWith(`>${String(i + 1).padStart(2, '0')}</a>`))
      assert.match(content, /<div class="prose"><p>.+<\/p>/)
      const tags = [...content.matchAll(/<a rel="tag" href="([^"]+)">([^<]+)<\/a>/g)]
      assert.deepEqual(
        tags.map((m) => m[2]),
        notes[i].labels.map((zh) => (root ? labels[zh] : zh)),
      )
      for (const [j, [, link]] of tags.entries()) {
        const page = read(index(link.slice(1)))
        const selected = notes[i].labels[j]
        const matches = notes.filter((note) => note.labels.includes(selected))
        assert.deepEqual(
          [...page.matchAll(/<article class="insight" id="([^"]+)">/g)].map((m) => m[1]),
          matches.map((note) => note.id),
        )
        assert.ok(page.includes(permalink))
        assert.ok(page.includes(`href="/${path}">${root ? 'All insights' : '全部顿悟'}</a>`))
      }
    }
  }
  for (const path of pages) {
    const html = read(path)
    if (html.includes('http-equiv="refresh"')) continue
    const root = html.includes('<html lang="en">') ? 'en/' : ''
    assert.ok(html.includes(`href="/${root}insights/"`), path)
  }
})

test('The crane and fish marks keep a solid white moon in every SVG size', () => {
  const logo = read('mark.svg')
  const favicon = read('favicon.svg')
  const masthead = read('index.html').match(/class="brand"[^>]*>.*?(<svg[\s\S]*?<\/svg>)/)?.[1]
  assert.ok(masthead)
  for (const svg of [logo, masthead, favicon]) {
    assert.match(svg, /<circle class="lunar-disc"[^>]+fill="#fff"/)
    assert.match(svg, /fill="currentColor"/)
    assert.doesNotMatch(svg, /<image\b|<foreignObject\b|data:image/i)
  }
  for (const path of pages) {
    const html = read(path)
    if (html.includes('http-equiv="refresh"')) continue
    assert.ok(html.includes(masthead), path)
    assert.ok(html.includes('href="/favicon.svg"'), path)
  }
})

test('Publication records and both translations are on the site', () => {
  const config = parse(readFileSync('content/site.yaml', 'utf8'))
  const papers = parse(readFileSync('content/papers.yaml', 'utf8'))
  for (const root of ['', 'en/']) {
    const homePath = root ? '' : 'zh/'
    const home = read(homePath + 'index.html')
    assert.ok(home.includes('<link rel="canonical" href="' + config.url + '/' + homePath + '">'))
    assert.ok(home.includes('<html lang="' + (root ? 'en' : 'zh-CN') + '">'))
    assert.ok(home.includes('class="locale" href="' + (root ? '/zh/' : '/') + '"'))
    const research = read(root + 'research/index.html')
    assert.ok(research.includes('href="/' + homePath + '" class="brand"'))
    for (const slug of config.featured)
      if (existsSync('content/posts/' + slug + '/' + (root ? 'en' : 'zh') + '.md'))
        assert.ok(home.includes('href="/' + root + 'blog/' + slug + '/"'))
    assert.ok(home.indexOf('class="profile"') < home.indexOf('class="stories"'))
    assert.ok(home.indexOf('class="stories"') < home.indexOf('id="papers"'))
    for (const listing of [home, research]) {
      const block = listing.match(/<ul class="papers">([\s\S]*?)<\/ul>/)?.[1]
      assert.ok(block)
      const entries = [...block.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1])
      assert.equal(entries.length, papers.length)
      for (const [i, p] of papers.entries()) {
        const entry = entries[i]
        const destination = new URL(p.paper)
        assert.equal(destination.protocol, 'https:')
        assert.notEqual(destination.host, new URL(config.url).host)
        assert.doesNotMatch(destination.pathname, /\/pdf(?:\/|$)|\.pdf$/i)
        if (p.venue === 'arXiv') assert.match(p.paper, /^https:\/\/arxiv\.org\/abs\//)
        const title = `<h3><a href="${escape(p.paper)}">${escape(p.title)}</a></h3>`
        assert.ok(entry.includes(title), p.id)
        assert.ok(entry.includes(p.date.slice(0, 4) + '<span>' + escape(p.venue) + '</span>'), p.id)
        for (const url of [p.arxiv, p.workshop, p.code].filter(Boolean))
          assert.ok(entry.includes('href="' + escape(url) + '"'), p.id)
        assert.ok(entry.includes('href="/papers/' + p.id + '.bib"'), p.id)
        assert.ok(read('papers/' + p.id + '.bib').startsWith('@'))
      }
    }
  }
})

test('No publication detail routes or links are generated', () => {
  assert.ok(!pages.some((path) => path.split('/').includes('publication')))
  assert.doesNotMatch(read('sitemap.xml'), /\/publication\//)
  for (const path of pages) assert.doesNotMatch(read(path), /href="\/(?:en\/|zh\/)?publication\//)
})

test('English is the default and preferences load before styles on every page', () => {
  assert.ok(read('en/index.html').includes('content="0;url=/"'))
  assert.ok(read('Zhangyanbo/zh/index.html').includes('content="0;url=/zh/"'))
  assert.ok(read('Zhangyanbo/en/index.html').includes('content="0;url=/"'))
  for (const path of pages) {
    const html = read(path)
    if (html.includes('http-equiv="refresh"')) continue
    const init = html.indexOf("matchMedia('(prefers-color-scheme: dark)')")
    assert.ok(init >= 0 && init < html.indexOf('href="/style.css"'), path)
    const alternate = html.match(/<script data-alternate="([^"]+)"/)?.[1]
    if (path.endsWith('404.html') || !html.includes('rel="alternate"')) {
      assert.equal(alternate, undefined)
    } else {
      assert.equal(alternate, html.match(/class="locale" href="([^"]+)"/)[1], path)
      assert.notEqual(index(alternate.slice(1)), path)
    }
    assert.doesNotMatch(html, /localStorage/)
  }
  assert.doesNotMatch(read('site.js'), /localStorage/)
})

test('Only explicit choices write cookies and changing language never renews the theme', () => {
  const day = 86400000
  let now = 1000000000
  const events = {}
  const storage = new Map()
  const writes = []
  const redirects = []
  const listen = (name) => (event, handler) => {
    events[name + event] = handler
  }
  const root = { lang: 'en', dataset: {} }
  const system = { matches: false, addEventListener: listen('system') }
  const document = {
    documentElement: root,
    currentScript: { dataset: { alternate: '/insights/' } },
    get cookie() {
      return [...storage.values()].join('; ')
    },
    set cookie(value) {
      storage.set(value.split('=')[0], value.split(';')[0])
      writes.push(value)
    },
    addEventListener: listen(''),
    querySelector: (name) => ({ addEventListener: listen(name) }),
  }
  runInNewContext(readFileSync('src/preferences.js', 'utf8'), {
    document,
    window: { addEventListener: listen('') },
    location: {
      protocol: 'https:',
      search: '?ref=test',
      hash: '#poetry',
      replace: (url) => redirects.push(url),
    },
    matchMedia: () => system,
    Date: { now: () => now },
    setTimeout: (handler, delay) => {
      events.expire = handler
      events.delay = delay
    },
    clearTimeout: () => {},
  })
  events.DOMContentLoaded()
  assert.equal(root.dataset.theme, 'light')
  system.matches = true
  events.systemchange()
  assert.equal(root.dataset.theme, 'dark')
  assert.deepEqual(writes, [])
  assert.deepEqual(redirects, [])
  events['.themeclick']()
  assert.match(
    writes[0],
    /^nontrivial_theme=light\.\d+; Path=\/; Max-Age=86400; SameSite=Lax; Secure$/,
  )
  now += day / 2
  events['.localeclick']({ button: 0 })
  assert.match(writes[1], /^nontrivial_lang=zh; Path=\/; Max-Age=31536000; SameSite=Lax; Secure$/)
  events.pageshow({ persisted: true })
  assert.deepEqual(redirects, ['/insights/?ref=test#poetry'])
  assert.equal(root.dataset.theme, 'light')
  assert.equal(events.delay, day / 2)
  now += day / 2
  events.expire()
  assert.equal(root.dataset.theme, 'dark')
  assert.equal(writes.length, 2)
})

test('Translated articles also accept links to the other language’s sections', () => {
  for (const path of pages.filter((p) => /^(en\/)?blog\/[^/]+\/index\.html$/.test(p))) {
    const html = read(path)
    const other = html.match(/<script data-alternate="([^"]+)"/)?.[1]
    if (!other) continue
    const translated = read(index(other.slice(1)))
    const ids = [...translated.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    assert.equal(ids.length, new Set(ids).size, path)
    for (const [, id] of html.matchAll(/^<h[23] id="([^"]+)">/gm)) {
      assert.ok(ids.includes(id), path + '#' + id)
    }
  }
})

test('Markdown math, figures and references survive rendering', () => {
  for (const dir of readdirSync('content/posts', { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  )) {
    for (const lang of ['zh', 'en']) {
      const file = 'content/posts/' + dir.name + '/' + lang + '.md'
      if (!existsSync(file)) continue
      const src = readFileSync(file, 'utf8')
      const html = read((lang === 'zh' ? '' : 'en/') + 'blog/' + dir.name + '/index.html')
      assert.doesNotMatch(html, /katex-error|\{\{%|&lt;aside&gt;/)
      if (src.includes('\n$$\n')) assert.ok(html.includes('class="katex"'))
      if (src.includes('![')) assert.ok(html.includes('<img '))
      if (/^\[\^[^\]]+\]:/m.test(src)) assert.match(html, /class="footnotes"/)
    }
  }
})

test('All former site pages redirect to existing pages on the new domain', () => {
  assert.match(read('Zhangyanbo/index.html'), /content="0;url=\/"/)
  assert.match(read('Zhangyanbo/zh/blog/index.html'), /content="0;url=\/blog\/"/)
  for (const path of pages.filter((p) => p.startsWith('Zhangyanbo/'))) {
    const html = read(path)
    const target = html.match(/content="0;url=([^"]+)"/)?.[1]
    assert.ok(target && target.startsWith('/') && !target.startsWith('/Zhangyanbo/'), path)
    assert.doesNotMatch(read(index(target.split('#')[0]).slice(1)), /http-equiv="refresh"/)
  }
})

test('Private sources stay out of the public bundle', () => {
  assert.ok(
    !files.some((f) => /(^|\/)(main\.pdf|\.legacy|\.git|\.DS_Store)$|\.(md|yaml|yml)$/.test(f)),
  )
  for (const p of pages) assert.doesNotMatch(read(p), /localhost|127\.0\.0\.1|main\.pdf|HugoBlox/)
})

function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
}

const scene = { width: 1440, height: 1280 }

test('Flight wraps on the horizontal and depth axes, but turns back vertically', () => {
  for (const sign of [-1, 1]) {
    const b = createFlock(scene, seeded(37))[0]
    const { width, height, depth } = b.world
    const start = (size) => (sign > 0 ? size - 0.05 : 0.05)
    Object.assign(b, {
      x: start(width),
      y: start(height),
      z: start(depth),
      vx: 32 * sign,
      vy: 32 * sign,
      vz: 32 * sign,
    })
    step([b], 1 / 30)
    assert.ok(Math.abs(b.y - start(height)) < 3 && sign * b.vy < 0)
    for (const [position, size, v] of [
      [b.x, width, b.vx],
      [b.z, depth, b.vz],
    ]) {
      assert.ok(sign > 0 ? position < 3 : position > size - 3)
      assert.ok(sign * v > 0)
    }
  }
})

test('Boids respond to neighbors across seams, but ignore distant birds in depth', () => {
  const run = (offset, dz) => {
    const [a, b] = createFlock(scene, seeded(11))
    const { width, height, depth } = a.world
    Object.assign(a, { x: offset + 4, y: 304, z: offset + 4 })
    Object.assign(b, {
      x: (offset + width - 4) % width,
      y: 296,
      z: (offset + depth + dz) % depth,
    })
    step([a, b], 1 / 30)
    return [a.ax, a.ay, a.az]
  }
  assert.deepEqual(run(0, -4), run(200, -4))
  const near = run(0, -4),
    far = run(0, 220)
  assert.ok(near.every((a, i) => a > far[i]))
})

const viewport = { width: 1440, height: 720, bottom: 720, camera: 0 }

function atWorldPoint(x, elevation, z) {
  const [b] = createFlock(initialAir, seeded(33), airState)
  const unit = b.world.height / 2
  const origin = location({ ...b, z: 0 })
  return Object.assign(b, {
    x: b.world.width / 2 + x * unit,
    y: b.world.height - elevation * unit,
    z: (z - origin.z) * unit,
  })
}

test('Birds and the river bank stay registered as the camera retreats and reverses', () => {
  const terrain = river()
  const z = -1.9
  const bird = atWorldPoint(terrain.channel(z)[0], 0, z)
  const fixed = location(bird)
  const frames = [0, 0.4, 1.1, 0].map((camera) => {
    const image = projectBird(bird, { ...viewport, camera })
    let bank
    terrain.render(camera, (row, ink, distance) => {
      if (!bank && Math.abs(distance - (camera - z)) < 1e-8) bank = row
    })
    assert.ok(bank && image)
    assert.ok(Math.hypot(image.x - bank[0], image.y - bank[1]) < 1e-8)
    assert.deepEqual(location(bird), fixed)
    return image
  })
  assert.ok(frames[0].span > frames[1].span && frames[1].span > frames[2].span)
  assert.ok(frames[0].ink > frames[1].ink && frames[1].ink > frames[2].ink)
  assert.deepEqual(frames[3], frames[0])
})

test('The same fixed flight volume covers the whole journey, with a near cutoff and distant mist', () => {
  const travel = 9
  const flock = populateAir(airState, travel)
  assert.ok(flock[0].world.depth > flock[0].world.width)
  for (const camera of [0, 3, 6, travel]) {
    const birds = flock.filter((b) => projectBird(b, { ...viewport, camera })?.ink > 0.2)
    assert.ok(birds.length > 25)
  }
  const bird = atWorldPoint(0.5, 0.73, -2)
  const p = location(bird)
  for (const distance of [-1, 0.5, 1, 5]) {
    assert.equal(projectBird(bird, { ...viewport, camera: p.z + distance }), null)
  }
  assert.equal(projectBird(bird, { ...viewport, visibility: () => 0 }).ink, 0)
  const mobile = { width: 390, bottom: 844, height: 473, camera: 1 }
  const image = projectBird(bird, mobile)
  const uv = projectWorld(p.x, p.elevation, mobile.camera - p.z)
  assert.ok(Math.abs(image.x - (uv.x * 390) / 1440) < 1e-8)
  assert.ok(Math.abs(image.y - (844 - 473 + (uv.y * 473) / 720)) < 1e-8)
})

test('Reflow extends the volume downstream while preserving every existing trajectory', () => {
  let flock = populateAir(airState, 4)
  for (const travel of [8, 9, 11]) {
    step(flock, 1 / 30)
    const depth = flock[0].world.depth
    const before = flock.map(location)
    const next = populateAir(airState, travel, flock)
    assert.ok(next.length > flock.length)
    assert.deepEqual(next.slice(0, flock.length).map(location), before)
    assert.ok(next.slice(flock.length).every((b) => b.z >= depth))
    assert.equal(populateAir(airState, 4, next), next)
    flock = next
  }
})

test('Pointer rays reach the bird at its actual depth and steer it away from the camera', () => {
  for (const camera of [0, 1]) {
    const view = { ...viewport, camera }
    const b = atWorldPoint(0.5, 0.73, -2)
    const control = atWorldPoint(0.5, 0.73, -2)
    const image = projectBird(b, view)
    const hit = pointerRay(b, image, view)
    assert.ok(Math.hypot(hit.x - b.x, hit.y - b.y) < 1e-8)
    step([b], 1 / 30, {
      power: 1,
      ray: (bird) => pointerRay(bird, { x: image.x + 15, y: image.y }, view),
    })
    step([control], 1 / 30)
    assert.ok(b.vx < control.vx && b.vz < control.vz)
  }
})

test('The preferred flight band allows occasional lower flights, without top-to-bottom jumps', () => {
  const flock = createFlock(initialAir, seeded(1289312), airState)
  const { width, height, depth } = flock[0].world
  let high = 0,
    low = 0
  const columns = [0, 0, 0]
  for (let i = 0; i < 720; i++) {
    const before = flock.map((b) => b.y)
    step(flock, 1 / 30)
    for (const [j, b] of flock.entries()) {
      assert.ok(Math.abs(b.y - before[j]) < 6)
      assert.ok(b.x >= 0 && b.x < width && b.y >= 0 && b.y < height && b.z >= 0 && b.z < depth)
      columns[Math.floor((b.x * 3) / width)]++
      if (b.y < 0.6 * height) high++
      else low++
    }
  }
  assert.ok(high > low * 1.5 && low > 0.01 * (high + low))
  assert.ok(columns.every((n) => n > 0.14 * (high + low)))
})

test('The top and bottom are not neighbors, even under the pointer', () => {
  const run = (withNeighbor) => {
    const [a, b] = createFlock(scene, seeded(19))
    Object.assign(a, { x: 200, y: 3, z: 160 })
    Object.assign(b, { x: 200, y: scene.height - 3, z: 160 })
    step(withNeighbor ? [a, b] : [a], 1 / 30, withNeighbor ? { x: b.x, y: b.y, power: 1 } : null)
    return [a.vx, a.vy, a.vz]
  }
  assert.deepEqual(run(true), run(false))
})

test('Every non-redirect page gets the landscape, sticky navigation and its own stable seed', () => {
  const seeds = new Set()
  for (const path of pages) {
    const html = read(path)
    if (html.includes('http-equiv="refresh"')) continue
    const { seed, file } = valley(path.replace(/index\.html$/, ''))
    assert.ok(!seeds.has(seed), path)
    seeds.add(seed)
    assert.ok(html.includes('data-seed="' + seed + '"'), path)
    assert.ok(html.includes('<header class="mast">'), path)
    assert.doesNotMatch(html, /data-(play|pause)|<video|__preview/)
    if (/^(?:en\/)?blog\/[^/]+\/index.html$/.test(path)) {
      assert.match(html, /<div class="grove" aria-hidden="true">/)
      assert.ok(html.includes('src="/trail.js"') && html.includes('class="foragers"'), path)
      assert.doesNotMatch(html, /flight\.js|class="river"|class="birds"/)
      continue
    }
    assert.ok(html.includes('src="/' + file + '"'), path)
    assert.ok(html.includes('src="/flight.js"'), path)
    assert.match(html, /<body[^>]*>\s*<div class="sky" aria-hidden="true">/)
    for (const name of ['daylight', 'moonlight', 'sky-light'])
      assert.ok(html.includes('class="' + name + '"'))
    assert.ok(html.includes('url(#vapour)'))
  }
  assert.ok(seeds.has(0))
  const indexed = read('sitemap.xml').match(/<loc>/g).length
  assert.equal(seeds.size, indexed + 2) // The two localized 404 pages are not indexed.
})

test('A fixed seed reproduces mountains and banks, including the water used by fish', () => {
  const sample = (seed) => {
    const model = river(seed)
    const frame = []
    model.render(0, (row, ink, d) => {
      const [left, right] = model.channel(-d)
      const bank = row[4] < row[0] ? left : right
      assert.ok(Math.abs(projectWorld(bank, 0, d).x - row[0]) < 1e-8)
      frame.push([row[0], row.at(-3)])
    })
    return frame
  }
  const a = valley('blog/s4ai/').seed
  const b = valley('research/').seed
  assert.deepEqual(sample(a), sample(a))
  assert.notDeepEqual(sample(a), sample(b))
})

test('The camera can preload, jump or reverse without changing a river reach', () => {
  const model = river()
  function survey(camera) {
    const points = []
    model.render(camera, (row, ink) => points.push([row[0], row[1], row[5], ink]))
    return points
  }
  const first = survey(0)
  assert.ok(first[0][3] < first.at(-1)[3])
  assert.ok(model.preload(0, 1, 5))
  assert.notDeepEqual(survey(80), first)
  model.preload(80, -1, 10)
  assert.deepEqual(survey(0), first)
  const centers = Array.from({ length: 120 }, (_, i) => {
    const [a, b] = model.channel(i * 0.08)
    assert.ok(b - a > 0.5)
    return (a + b) / 2
  })
  assert.ok(Math.max(...centers) - Math.min(...centers) > 0.33)
  assert.doesNotMatch(read('art/valley.svg'), /NaN|Infinity|undefined/)
})

test('Warm starts retain local alignment and multiple simultaneous flight directions', () => {
  const flock = createFlock(initialAir, seeded(37), airState)
  let pairwise = 0
  for (const b of flock) {
    let min = Infinity,
      nearest
    for (const c of flock) {
      if (c === b || b.kind !== c.kind) continue
      const d = (c.x - b.x) ** 2 + (c.y - b.y) ** 2 + (c.z - b.z) ** 2
      if (d < min) {
        min = d
        nearest = c
      }
    }
    const c = nearest
    pairwise +=
      (b.vx * c.vx + b.vy * c.vy + b.vz * c.vz) /
      (Math.hypot(b.vx, b.vy, b.vz) * Math.hypot(c.vx, c.vy, c.vz))
  }
  assert.ok(pairwise / flock.length > 0.6)
  for (const kind of ['crane', 'swallow']) {
    const group = flock.filter((b) => b.kind === kind)
    const component = (fn) => group.reduce((a, b) => a + fn(b.angle), 0) / group.length
    assert.ok(Math.hypot(component(Math.cos), component(Math.sin)) < 0.76)
  }
})

test('No underwater face wraps and no fish can jump to the other side', () => {
  for (const sign of [-1, 1]) {
    const [b] = createSchool(1500, seeded(76))
    const { width, height, depth } = b.world
    const edge = (size) => (sign > 0 ? size - 0.01 : 0.01)
    Object.assign(b, {
      x: edge(width),
      y: edge(height),
      z: edge(depth),
      vx: sign * 38,
      vy: sign * 38,
      vz: sign * 38,
    })
    swim([b], 0.03)
    for (const [p, size, v] of [
      [b.x, width, b.vx],
      [b.y, height, b.vy],
      [b.z, depth, b.vz],
    ]) {
      assert.ok(Math.abs(p - edge(size)) < 2 && p >= 0 && p <= size && v * sign < 0)
    }
  }
})

test('A school mills in three dimensions at first paint and has a reversible pointer projection', () => {
  const fish = createSchool(5000, seeded(59), waterState)
  const view = { width: 1440, height: 648, bottom: 900, camera: 0, channel: river().channel }
  const shoal = fish.filter((b) => projectFish(b, view))
  assert.ok(shoal.length > 270)
  let order = 0
  for (const b of shoal) {
    let dx = 0,
      dy = 0
    for (const c of fish) {
      if (b === c || b.large !== c.large) continue
      const d2 = (c.x - b.x) ** 2 + (c.y - b.y) ** 2 + (c.z - b.z) ** 2
      const w = Math.max(0, 1 - d2 / (260 * 260))
      dx += (c.x - b.x) * w
      dy += (c.y - b.y) * w
    }
    order += Math.abs(dy * b.vx - dx * b.vy) / (Math.hypot(dx, dy) * Math.hypot(b.vx, b.vy) || 1)
  }
  assert.ok(order / shoal.length > 0.8)
  const b = { ...shoal[0], y: 1600 }
  const shallow = projectFish({ ...b, z: 10 }, view),
    deep = projectFish({ ...b, z: 120 }, view)
  assert.ok(deep.y > shallow.y && deep.ink < shallow.ink && deep.span < shallow.span)
  const point = projectFish({ ...b, z: b.world.depth * 0.32 }, view)
  const world = waterPointer(point, b.world, view)
  assert.ok(Math.hypot(b.x - world.x, b.y - world.y) < 0.001)
})

test('Only the same species steer together and follow, mixed pairs only separate', () => {
  function pair(kind, otherKind, separation, vy) {
    const [one, two] = createFlock(scene, seeded(53))
    one.world.random = () => 0.5
    one.world.altitude = 200 / scene.height
    Object.assign(one, { kind, x: 300, y: 200, z: 210, vx: 55, vy: 0, vz: 0 })
    Object.assign(two, {
      kind: otherKind,
      x: 300 + separation * one.world.scale,
      y: 200,
      z: 210,
      vx: 55,
      vy,
      vz: 0,
    })
    step([one, two], 1 / 30)
    return one
  }
  for (const kind of ['swallow', 'crane']) {
    const other = kind === 'crane' ? 'swallow' : 'crane'
    const opposite = pair(kind, other, 52, -30)
    const mixed = pair(kind, other, 52, 30)
    assert.ok(mixed.ax < 0 && mixed.ay === 0)
    assert.equal(mixed.ax, opposite.ax)
    assert.equal(pair(kind, other, 140, 30).ax, 0)
    const close = pair(kind, kind, 70, 30)
    assert.ok(close.ay > 18)
    const leader = pair(kind, kind, kind === 'crane' ? 214 : 145, 0)
    assert.ok(leader.ax > 0)
  }
})

test('Science for AI opens with prose and keeps the three numbered figures', () => {
  for (const root of ['', 'en/']) {
    const html = read(root + 'blog/s4ai/index.html')
    assert.match(html, /class="prose">\s*<p>/)
    assert.doesNotMatch(html, /cover\.webp/)
    assert.deepEqual(
      Array.from(html.matchAll(/<img[^>]* src="\/posts\/s4ai\/(.+?)"/g), (m) => m[1]),
      ['pfg.png', 'ebm.png', 'diffevo.png'],
    )
  }
})

test('The overhead camera keeps a constant ground scale at every point and resizes continuously', () => {
  for (const width of [320, 390, 800, 1119, 1120, 1440, 1920]) {
    const view = perspective(width, 0, 482)
    for (const [x, y] of [
      [0, 0],
      [90, 75],
      [150, 350],
    ]) {
      const a = view.place(x, y),
        b = view.place(x + 10, y),
        c = view.place(x, y + 10)
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - view.k * 10) < 1e-6)
      assert.ok(Math.abs(Math.hypot(a.x - c.x, a.y - c.y) - view.k * 10) < 1e-6)
      const next = perspective(width + 1, 0, 482).place(x, y)
      assert.ok(Math.hypot(next.x - a.x, next.y - a.y) < 5)
    }
  }
})

test('Each reach has a repeatable colony that forages locally around bamboo shoots', () => {
  const root = valley('blog/s4ai/').seed
  let previous
  for (const n of [0, 1, 9, 30]) {
    const seed = patchSeed(root, n)
    const model = colony(seed, 38)
    assert.deepEqual(model.shoots, colony(seed, 38).shoots)
    assert.notDeepEqual(model.shoots, previous)
    previous = model.shoots
    const start = model.ants.map((a) => a.loaded)
    let changed = false
    for (let i = 0; i < 450; i++) {
      model.advance(0.05)
      for (const [j, a] of model.ants.entries()) {
        if (a.loaded !== start[j]) changed = true
        assert.ok(a.x > 0 && a.x < patch.width && a.y > 0 && a.y < patch.length)
        for (const r of model.shoots) assert.ok(Math.hypot(a.x - r.x, a.y - r.y) >= r.r + 7.99)
      }
    }
    assert.ok(changed)
  }
})

test('Every article has a single opening and independently seeded stands and colonies', () => {
  const art = new Map()
  const layouts = new Set()
  for (const path of pages) {
    const slug = path.match(/^(?:en\/)?blog\/([^/]+)\/index.html$/)?.[1]
    if (!slug) continue
    const html = read(path)
    const motif = html.match(/data-art="([^"]+)"/)?.[1]
    assert.ok(motif && html.includes('href="/clearing.js"'), path)
    if (art.has(slug)) assert.equal(art.get(slug), motif)
    art.set(slug, motif)
    const root = Number(html.match(/data-seed="(\d+)"/)[1])
    for (const i of [0, 1, 2, 29]) {
      const seed = patchSeed(root, i)
      const plants = stand(seed)
      assert.deepEqual(plants, stand(seed))
      const layout = JSON.stringify(plants.map(({ side, x, y, radius }) => [side, x, y, radius]))
      assert.ok(!layouts.has(layout), path)
      layouts.add(layout)
    }
    const sample = () => {
      const { ants, shoots } = colony(patchSeed(root, 0))
      return { shoots, ants: ants.map((a) => [a.x, a.y, a.size, a.abdomen, a.head, a.legs]) }
    }
    assert.deepEqual(sample(), sample())
  }
  assert.equal(art.get('scientific-taste'), 'rings')
  for (const name of ['observer', 'via-negativa', 'field', 'depth', 'tree', 'diffusion'])
    assert.ok([...art.values()].includes(name), name)
})

test('The overhead lens projects culms outwards and higher nodes have stronger parallax', () => {
  const still = cameraLens(1440, 900, 1100)
  const moved = cameraLens(1440, 900, 1200)
  for (const x of [170, 1300]) {
    const foot = still.project(x, 1440, 0)
    assert.deepEqual(foot, { x, y: 340, m: 1 })
    const high = still.project(x, 1440, 300)
    assert.ok(Math.abs(high.x - 720) > Math.abs(foot.x - 720))
    const next = moved.project(x, 1440, 300)
    assert.ok(high.y - next.y > 100)
    assert.equal(high.x, next.x)
  }
})

test('The inlet is always offscreen and the drop lands at the same point across aspect ratios', () => {
  for (const width of [240, 280, 320, 375, 430, 768, 1120, 1440, 2560, 3840]) {
    const frame = opening(width, width < 721 ? 68 : 84, 352)
    assert.equal(frame.scale, framing(width).scale)
    for (const height of [340, 820, 1080, 1600]) {
      for (const scroll of [0, 76, 185]) {
        const lens = cameraLens(width, height, scroll)
        const { lip, scale, bearing, length } = conduit(frame, lens)
        assert.ok(lip.x - length * scale * Math.cos(bearing) < -21 * scale)
        assert.ok(lip.y - length * scale * Math.sin(bearing) < -21 * scale)
        const pool = waterPoint(frame, lens, 0)
        assert.equal(pool.m, 1)
        assert.ok(Math.hypot(pool.x - frame.x, pool.y - frame.y + scroll) < 1e-9)
        const middle = waterPoint(frame, lens, 0.5)
        assert.ok(pool.m < middle.m && middle.m < lip.m)
      }
    }
  }
})
