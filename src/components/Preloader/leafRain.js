import { seededRandom } from '../../lib/random'

// Gold leaf sketches around a clear V: its point sits below the logo and its arms run up
// to the top corners, with leaves thinning out along them. Broad, overlapping leaves, no
// two alike, many in groups of three. They start at scattered spots and spread outwards,
// like raindrops landing on water.

export const RAIN_TIME = 3 // seconds until the last leaf is finished
const LEAF_TIME = 0.9 // seconds to sketch one leaf
const LOGO_MARGIN = 20 // px kept clear around the logo
const EDGE_FADE = 85 // px either side of the V's arms over which the leaves thin out
const UP = -Math.PI / 2

// Placed front to back; each layer tucks in behind the ones before it.
// `covered` is how much of a leaf may be hidden. `tries` is for a laptop-sized screen and
// scales with the area. Raise either for more leaves.
const LAYERS = [
  { group: true, length: [70, 124], tries: 250, covered: 0.12, veins: 5, weight: 1.5, color: '#d9a441' },
  { group: false, length: [48, 96], tries: 400, covered: 0.3, veins: 4, weight: 1.2, color: '#b8933f' },
  { group: false, length: [32, 64], tries: 450, covered: 0.38, veins: 3, weight: 1, color: '#8a823f' },
]

const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = (t) => Math.min(1, Math.max(0, t))

// --- Leaf shape --------------------------------------------------------------------
// u runs from the base (0) to the tip (1), v is sideways. Both in leaf lengths.

const outline = (u) => 0.31 * ((u ** 0.55 * (1 - u) ** 0.95) / 0.373)

// Where the leaf is widest: nearer the base (below 1) or nearer the tip (above 1)
const FULLNESS = [0.75, 0.9, 1.05, 1.3]
// isInside runs hundreds of thousands of times, so it reads widths from a table.
const WIDTHS = FULLNESS.map((k) => Array.from({ length: 101 }, (_, i) => outline((i / 100) ** k)))

const halfWidth = (leaf, u, side) => outline(u ** FULLNESS[leaf.shape]) * (side > 0 ? leaf.right : leaf.left)
const centre = (leaf, u) => leaf.bend * Math.sin(Math.PI * u) + leaf.hook * u ** 3

// No two leaves alike: slim or broad, curved, hooked at the tip, some turned side-on.
function randomShape(random) {
  const width = lerp(0.72, 1.14, random())
  const turned = random() < 0.3 ? lerp(0.35, 0.7, random()) : lerp(0.85, 1, random())
  const flip = random() < 0.5
  return {
    shape: Math.floor(random() * FULLNESS.length),
    left: width * (flip ? turned : 1),
    right: width * (flip ? 1 : turned),
    bend: (random() - 0.5) * 0.22,
    hook: (random() - 0.5) * 0.24,
    ripple: random() * 0.014, // unevenness of the edge
  }
}

// Leans towards up, but plenty point sideways and some hang down.
function randomAngle(random) {
  const pick = random()
  if (pick < 0.42) return UP + (random() - 0.5) * 1.3
  if (pick < 0.78) return UP + (random() < 0.5 ? -1 : 1) * lerp(0.65, 1.9, random())
  return random() * Math.PI * 2
}

function toScreen(leaf, u, v) {
  const { cos, sin } = leaf
  return [leaf.x + leaf.length * (u * cos - v * sin), leaf.y + leaf.length * (u * sin + v * cos)]
}

function isInside(leaf, x, y) {
  const dx = (x - leaf.x) / leaf.length
  const dy = (y - leaf.y) / leaf.length
  const u = dx * leaf.cos + dy * leaf.sin
  if (u <= 0 || u >= 1) return false
  const v = dy * leaf.cos - dx * leaf.sin
  if (Math.abs(v) > 0.6) return false
  const off = v - centre(leaf, u)
  return Math.abs(off) < WIDTHS[leaf.shape][Math.round(u * 100)] * (off > 0 ? leaf.right : leaf.left)
}

// Could these two leaves overlap at all? Compares the circles around them.
function isNear(a, b) {
  const dx = a.x + (a.cos * a.length) / 2 - b.x - (b.cos * b.length) / 2
  const dy = a.y + (a.sin * a.length) / 2 - b.y - (b.sin * b.length) / 2
  const reach = (a.length + b.length) * 0.58
  return dx * dx + dy * dy < reach * reach
}

// Points spread over a leaf, used to check what it touches
const SAMPLES = [0.02, 0.2, 0.4, 0.6, 0.8, 1].flatMap((u) =>
  [-0.9, 0, 0.9].map((side) => [u, side]),
)

// --- Where the leaves go -------------------------------------------------------------

// How far a point is below the V's arms, measured square to them. Negative is inside the V.
function belowArms(x, y, { width, tipY }) {
  const half = width / 2
  const armY = tipY * (1 - Math.abs(x - half) / half)
  return ((y - armY) * half) / Math.hypot(half, tipY)
}

function isClearOfLogo(x, y, { logo }) {
  const dx = Math.max(logo.left - x, 0, x - logo.right)
  const dy = Math.max(logo.top - y, 0, y - logo.bottom)
  return Math.hypot(dx, dy) > LOGO_MARGIN
}

function placeLeaves(area, random) {
  const { width, height } = area
  const scale = lerp(0.7, 1, clamp01((width - 380) / 900))
  const fade = EDGE_FADE * scale
  const crowd = (width * height) / (1280 * 800) / scale ** 2
  const leaves = []
  const stems = []
  const between = ([min, max]) => lerp(min, max, random())

  function fits(leaf, limit) {
    const points = []
    for (const [u, side] of SAMPLES) {
      const point = toScreen(leaf, u, side * halfWidth(leaf, u, side) + centre(leaf, u))
      if (!isClearOfLogo(...point, area)) return false
      points.push(point)
    }
    const near = leaves.filter((other) => isNear(other, leaf))
    let spare = Math.floor(limit * points.length)
    return points.every(([x, y]) => !near.some((other) => isInside(other, x, y)) || spare-- > 0)
  }

  // Sparse inside the V, full outside it, with a ragged change between the two.
  function survivesEdge(x, y) {
    const ragged = 0.3 * Math.sin(x / 71 + 1) + 0.2 * Math.sin(x / 29 + y / 43)
    const depth = clamp01((belowArms(x, y, area) / fade + 0.7 + ragged) / 2)
    return random() < depth ** 2 * (3 - 2 * depth)
  }

  for (const layer of LAYERS) {
    for (let i = 0; i < layer.tries * crowd; i++) {
      const x = lerp(-30, width + 30, random())
      const y = lerp(0, height + 60, random())
      const length = between(layer.length) * scale
      if (!survivesEdge(x, y)) continue
      const make = (angle, size, stalk) => ({
        x: x + Math.cos(angle) * stalk * length,
        y: y + Math.sin(angle) * stalk * length,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
        length: length * size,
        ...randomShape(random),
        node: { x, y },
        layer,
      })

      const angle = randomAngle(random)
      if (!layer.group) {
        const leaf = make(angle, 1, 0)
        if (fits(leaf, layer.covered)) leaves.push(leaf)
        continue
      }

      // Usually three leaves on a stem, never quite symmetrical; sometimes one is missing.
      const group = [
        make(angle, 1, lerp(0.1, 0.24, random())),
        make(angle - lerp(0.8, 1.6, random()), lerp(0.62, 0.98, random()), 0.06),
        make(angle + lerp(0.8, 1.6, random()), lerp(0.62, 0.98, random()), 0.06),
      ]
      if (random() < 0.25) group.splice(1 + Math.floor(random() * 2), 1)
      if (!group.every((leaf) => fits(leaf, layer.covered))) continue
      const stemLength = length * lerp(0.35, 0.8, random())
      const stemClear = [0.5, 1].every((t) =>
        isClearOfLogo(x - Math.cos(angle) * stemLength * t, y - Math.sin(angle) * stemLength * t, area),
      )
      if (!stemClear) continue
      stems.push({ x, y, angle: angle + Math.PI, length: stemLength, behind: leaves.length, layer })
      leaves.push(...group)
    }
  }
  return { leaves, stems }
}

// Well-spread places where drops land, each at its own moment.
function pickDrops(leaves, area, random) {
  const visible = leaves.map((l) => l.node).filter(({ x, y }) => x > 0 && x < area.width && y > 0 && y < area.height)
  const nodes = visible.length ? visible : leaves.map((l) => l.node)
  const count = Math.round(lerp(7, 12, clamp01((area.width - 400) / 1000)))
  const drops = [nodes[Math.floor(random() * nodes.length)]]
  while (drops.length < count) {
    const distance = (n) => Math.min(...drops.map((d) => Math.hypot(d.x - n.x, d.y - n.y)))
    drops.push(nodes.reduce((best, n) => (distance(n) > distance(best) ? n : best)))
  }
  return drops.map(({ x, y }, i) => ({ x, y, time: (i / count) * 0.9 + random() * 0.1 }))
}

// --- Turning leaves into pencil lines ------------------------------------------------

// `shape(t)` gives the path, `from`/`to` when it is drawn, `hiddenBy` the leaves in front.
function sketchLine(shape, { from, to, weight, color, steps, hiddenBy, wobble }, random) {
  const phase = random() * 6.28
  const points = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const [x, y] = shape(t)
    points.push([x + wobble * Math.sin(t * 7 + phase), y + wobble * Math.sin(t * 9 + phase * 2)])
  }
  const shown = points.slice(1).map(([x, y], i) => {
    const midX = (x + points[i][0]) / 2
    const midY = (y + points[i][1]) / 2
    return !hiddenBy.some((leaf) => isInside(leaf, midX, midY))
  })
  return { points, shown, from, to, weight, color, drawn: 0 }
}

function leafLines(leaf, from, hiddenBy, random) {
  const { weight, color } = leaf.layer
  const veins = leaf.layer.veins + Math.floor(random() * 3) - 1
  const at = (t) => from + t * LEAF_TIME
  const line = (shape, a, b, thickness, steps, wobble) =>
    sketchLine(
      shape,
      { from: at(a), to: at(b), weight: thickness, color, steps, hiddenBy, wobble: wobble * leaf.length },
      random,
    )
  const edge = (side) => (t) => {
    const u = t ** 1.5 // more points near the rounded base
    const uneven = leaf.ripple * Math.sin(u * 17 + side) * Math.sin(Math.PI * u)
    return toScreen(leaf, u, side * halfWidth(leaf, u, side) + uneven + centre(leaf, u))
  }

  const lines = [
    line(edge(1), 0, 0.6, weight, 26, 0.006),
    line(edge(-1), 0.05, 0.65, weight, 26, 0.006),
    line((t) => toScreen(leaf, t * 0.95, centre(leaf, t * 0.95)), 0.25, 0.75, weight * 0.8, 14, 0.003),
  ]
  for (let i = 0; i < veins; i++) {
    for (const side of [1, -1]) {
      const u = lerp(0.08, 0.64, i / (veins - 1)) + random() * 0.05
      const end = u + lerp(0.15, 0.24, random()) * (1 - u * 0.4)
      const reach = side * lerp(0.72, 0.92, random()) * halfWidth(leaf, end, side)
      const vein = (t) => {
        const along = lerp(u, end, t ** 1.25) // bends towards the tip as it nears the edge
        return toScreen(leaf, along, reach * t + centre(leaf, along))
      }
      lines.push(line(vein, 0.45 + u * 0.4, 0.68 + u * 0.48, weight * 0.55, 8, 0.002))
    }
  }
  return lines
}

function stemLine(stem, from, hiddenBy, random) {
  const { x, y, angle, length, layer } = stem
  const bend = (random() - 0.5) * 0.5
  const shape = (t) => [
    x + Math.cos(angle + bend * t) * length * t,
    y + Math.sin(angle + bend * t) * length * t,
  ]
  return sketchLine(
    shape,
    { from, to: from + 0.5, weight: layer.weight, color: layer.color, steps: 12, hiddenBy, wobble: 0.4 },
    random,
  )
}

function stalkLine(leaf, from, hiddenBy, random) {
  const shape = (t) => [lerp(leaf.node.x, leaf.x, t), lerp(leaf.node.y, leaf.y, t)]
  const { weight, color } = leaf.layer
  return sketchLine(shape, { from, to: from + 0.1, weight, color, steps: 4, hiddenBy, wobble: 0 }, random)
}

function buildLines(area) {
  const random = seededRandom(11)
  const { leaves, stems } = placeLeaves(area, random)
  if (!leaves.length) return []
  const drops = pickDrops(leaves, area, random)

  // Everything starts when the first ripple reaches it.
  const speed = Math.max(area.width, area.height) / 3.4
  const arrival = ({ x, y }) => Math.min(...drops.map((d) => d.time + Math.hypot(x - d.x, y - d.y) / speed))
  const last = Math.max(...leaves.map((leaf) => arrival(leaf.node)))
  const startOf = (node) => (arrival(node) / last) * (RAIN_TIME - LEAF_TIME)

  const lines = stems.flatMap((stem) => stemLine(stem, startOf(stem), leaves.slice(0, stem.behind), random))
  leaves.forEach((leaf, i) => {
    const inFront = leaves.slice(0, i).filter((other) => isNear(other, leaf))
    const from = startOf(leaf.node)
    if (leaf.layer.group) lines.push(stalkLine(leaf, from, inFront, random))
    lines.push(...leafLines(leaf, from, inFront, random))
  })
  return lines.filter((line) => line.shown.includes(true))
}

// --- Canvas --------------------------------------------------------------------------

export function createLeafRain(canvas, logo) {
  const context = canvas.getContext('2d')
  let lines = []

  function setup() {
    const box = canvas.getBoundingClientRect()
    const mark = logo.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(box.width * ratio)
    canvas.height = Math.round(box.height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.lineCap = 'round'

    const bottom = mark.bottom - box.top
    lines = buildLines({
      width: box.width,
      height: box.height,
      logo: { left: mark.left - box.left, right: mark.right - box.left, top: mark.top - box.top, bottom },
      tipY: lerp(bottom, box.height, 0.5),
    })
  }

  // Only adds what is new since the last call, so it stays cheap on phones.
  function draw(time) {
    for (const line of lines) {
      const last = line.points.length - 1
      const target = Math.floor(clamp01((time - line.from) / (line.to - line.from)) * last)
      if (target <= line.drawn) continue
      context.strokeStyle = line.color
      for (let i = line.drawn; i < target; i++) {
        if (!line.shown[i]) continue
        // Lighter at both ends, like a pencil being put down and lifted
        context.lineWidth = line.weight * (0.6 + 0.4 * Math.sin((Math.PI * (i + 0.5)) / last))
        context.beginPath()
        context.moveTo(...line.points[i])
        context.lineTo(...line.points[i + 1])
        context.stroke()
      }
      line.drawn = target
    }
  }

  function resize(time) {
    setup()
    draw(time)
  }

  setup()
  return { draw, resize }
}
