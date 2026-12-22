// Ground coordinates for one short stretch of trail. Its size is independent
// of the length of the document and the resolution of the display.
export const patch = { width: 320, length: 460 }
export function randomSource(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function clearance(a, b, p) {
  const x = b.x - a.x,
    y = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)))
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y)
}

// A jittered, unobstructed neighborhood graph. The gradient to each food
// source is only a heuristic. Successful journeys reinforce the actual edges.
function network(random, shoots) {
  const nodes = []
  for (let y = 10; y < patch.length; y += 17) {
    for (let x = 10; x < patch.width; x += 17) {
      const p = { x: x + 10 * random() - 5, y: y + 10 * random() - 5, links: [] }
      if (shoots.every((s) => distance(p, s) > s.r + 13)) nodes.push(p)
    }
  }
  const edges = []
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]
      if (b.y - a.y > 42) break
      const cost = distance(a, b)
      if (cost > 40 || shoots.some((s) => clearance(a, b, s) < s.r + 12)) continue
      const edge = { cost, scent: 0 }
      a.links.push({ to: b, edge })
      b.links.push({ to: a, edge })
      edges.push(edge)
    }
  }
  function target(x, y) {
    const point = { x, y }
    const end = nodes.reduce((a, b) => (distance(a, point) < distance(b, point) ? a : b))
    const costs = new Map([[end, 0]])
    const pending = new Set([end])
    while (pending.size) {
      let best
      for (const p of pending) if (!best || costs.get(p) < costs.get(best)) best = p
      pending.delete(best)
      for (const { to, edge } of best.links) {
        const cost = costs.get(best) + edge.cost
        if (cost >= (costs.get(to) ?? Infinity)) continue
        costs.set(to, cost)
        pending.add(to)
      }
    }
    return { end, costs }
  }
  // The nest and foraging sites sit on different arcs of the clearing.
  const site = (angle) =>
    target(
      patch.width * (0.5 + (0.33 + 0.1 * random()) * Math.cos(angle)),
      patch.length * (0.5 + (0.34 + 0.1 * random()) * Math.sin(angle)),
    )
  const bearing = random() * 2 * Math.PI
  const nest = site(bearing)
  const food = [site(bearing + 1.95 + random()), site(bearing - 1.95 - random())]
  if (random() < 0.35) food.push(site(bearing + 1.05))
  return { edges, nest, food }
}

// Keep a passable corridor between sheaths and around the edge of the patch.
function sprouts(random) {
  const shoots = []
  const count = 3 + Math.floor(random() * 5)
  for (let i = 0; i < 100 && shoots.length < count; i++) {
    const r = 12 + 27 * random() ** 1.5
    const p = {
      x: r + 48 + random() * (patch.width - 2 * (r + 48)),
      y: r + 48 + random() * (patch.length - 2 * (r + 48)),
      r,
    }
    if (shoots.some((s) => distance(p, s) < r + s.r + 51)) continue
    shoots.push({
      ...p,
      phase: random() * 2 * Math.PI,
      layers: 7 + Math.floor(random() * 7),
      twist: (random() < 0.5 ? -1 : 1) * (2.1 + 0.51 * random()),
      lean: 0.08 + 0.55 * random(),
      tip: 0.97 + 0.31 * random(),
    })
  }
  return shoots
}

export function colony(seed, count = 43) {
  const random = randomSource(seed ^ 0xa42bf)
  const shoots = sprouts(randomSource(seed ^ 0x87b14215))
  const { nest, food, edges } = network(random, shoots)
  function plan(start, goal) {
    let here = start,
      previous,
      length = 0
    const path = [start],
      trail = []
    while (here !== goal.end) {
      let sum = 0,
        chosen
      for (const link of here.links) {
        const { to, edge } = link
        const advance = (goal.costs.get(here) - goal.costs.get(to)) / edge.cost
        if (advance < 0.05) continue
        const alignment = previous
          ? ((here.x - previous.x) * (to.x - here.x) + (here.y - previous.y) * (to.y - here.y)) /
            (distance(previous, here) * edge.cost)
          : 0
        // Roulette-wheel selection balances the scent of productive
        // trails, heading persistence and exploration of shorter routes.
        const weight = (0.18 + edge.scent) ** 1.65 * Math.exp(3.2 * advance + 1.55 * alignment)
        sum += weight
        if (random() * sum < weight) chosen = link
      }
      if (!chosen) throw new Error('Disconnected foraging patch')
      previous = here
      here = chosen.to
      path.push(here)
      trail.push(chosen.edge)
      length += chosen.edge.cost
    }
    return { path, trail, length }
  }
  function reward(route) {
    for (const edge of route.trail) edge.scent = Math.min(4, edge.scent + 88 / route.length)
  }
  function evaporate(rate) {
    for (const edge of edges) edge.scent *= rate
  }
  // The first visitors see established traffic instead of a mass at the nest.
  for (let i = 0; i < 90; i++) {
    reward(plan(nest.end, food[i % food.length]))
    if (i % 6 === 0) evaporate(0.85)
  }
  function depart(ant, start, goal) {
    ant.route = plan(start, goal)
    ant.loaded = goal === nest
    ant.index = 0
    ant.walked = 0
    ant.offset = 3.5 + (random() - 0.5) * 7
    ant.pause = 0
  }
  function position(a, delta) {
    a.walked += delta
    a.phase += delta * 0.74
    while (a.walked >= a.route.trail[a.index].cost) {
      a.walked -= a.route.trail[a.index].cost
      if (++a.index === a.route.trail.length) {
        const endpoint = a.route.path.at(-1)
        reward(a.route)
        depart(a, endpoint, a.loaded ? food[Math.floor(random() * food.length)] : nest)
        a.pause = 0.15 + 0.65 * random()
      }
    }
    const from = a.route.path[a.index],
      to = a.route.path[a.index + 1]
    const f = a.walked / a.route.trail[a.index].cost
    const heading = Math.atan2(to.y - from.y, to.x - from.x)
    const turn = Math.atan2(Math.sin(heading - a.angle), Math.cos(heading - a.angle))
    a.angle += delta === 0 ? turn : turn * (1 - Math.exp(-0.28 * delta))
    const sway = a.offset + Math.sin(0.19 * a.phase)
    a.targetX = from.x + (to.x - from.x) * f - sway * Math.sin(a.angle)
    a.targetY = from.y + (to.y - from.y) * f + sway * Math.cos(a.angle)
  }
  const ants = Array.from({ length: count }, (_, i) => {
    const a = {
      speed: 18 + random() * 13,
      phase: random() * 6.28,
      angle: 0,
      size: 0.72 + random() * 0.48,
      abdomen: 0.8 + random() * 0.45,
      head: 0.85 + random() * 0.32,
      legs: 0.81 + random() * 0.48,
    }
    const source = food[i % food.length]
    if (random() < 0.5) depart(a, nest.end, source)
    else depart(a, source.end, nest)
    a.walked = random() * a.route.length
    position(a, 0)
    a.x = a.targetX
    a.y = a.targetY
    return a
  })
  // Legs may brush, but bodies need space to pass on a busy trail.
  // Project contacts back into free ground, including beside the nest.
  function separate(passes) {
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < ants.length; i++) {
        const a = ants[i]
        for (let j = 0; j < i; j++) {
          const b = ants[j]
          const dx = a.x - b.x,
            dy = a.y - b.y
          const min = (a.size + b.size) * 7.8
          if (dx * dx + dy * dy >= min * min) continue
          const d = Math.hypot(dx, dy) || 0.001
          const push = (0.5 * (min - d)) / d
          a.x += dx * push
          a.y += dy * push
          b.x -= dx * push
          b.y -= dy * push
        }
      }
      for (const a of ants) {
        for (const r of shoots) {
          const d = distance(a, r)
          if (d >= r.r + 8) continue
          a.x = r.x + ((a.x - r.x) * (r.r + 8)) / d
          a.y = r.y + ((a.y - r.y) * (r.r + 8)) / d
        }
        a.x = Math.max(3, Math.min(patch.width - 3, a.x))
        a.y = Math.max(3, Math.min(patch.length - 3, a.y))
      }
    }
  }
  separate(12)
  function advance(dt) {
    evaporate(Math.exp(-dt * 0.055))
    for (const a of ants) {
      if (a.pause > 0) a.pause -= dt
      else {
        if (random() < dt * 0.105) a.pause = 0.15 + 0.55 * random()
        position(a, a.speed * dt)
      }
      const follow = 1 - Math.exp(-9 * dt)
      a.x += (a.targetX - a.x) * follow
      a.y += (a.targetY - a.y) * follow
    }
    separate(4)
  }
  return { ants, shoots, nest: nest.end, food: food.map((f) => f.end), advance }
}
