import { seededRandom } from '../../lib/random'
import {
  centre,
  clamp01,
  halfWidth,
  isInside,
  isNear,
  LEAF_TIME,
  leafLines,
  lerp,
  randomShape,
  stalkLine,
  stemLine,
  strokeLine,
  toScreen,
} from './leafSketch'

// Gold leaf sketches around a clear V: its point sits below the logo and its arms run up
// to the top corners, with leaves thinning out along them. Broad, overlapping leaves, no
// two alike, many in groups of three. They start at scattered spots and spread outwards,
// like raindrops landing on water.

export const RAIN_TIME = 3 // seconds until the last leaf is finished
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


// Leans towards up, but plenty point sideways and some hang down.
function randomAngle(random) {
  const pick = random()
  if (pick < 0.42) return UP + (random() - 0.5) * 1.3
  if (pick < 0.78) return UP + (random() < 0.5 ? -1 : 1) * lerp(0.65, 1.9, random())
  return random() * Math.PI * 2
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

// Every leaf with its pencil lines, front to back. A stem belongs to its group's first leaf.
function buildLeaves(area) {
  const random = seededRandom(11)
  const { leaves, stems } = placeLeaves(area, random)
  if (!leaves.length) return []
  const drops = pickDrops(leaves, area, random)

  // Everything starts when the first ripple reaches it.
  const speed = Math.max(area.width, area.height) / 3.4
  const arrival = ({ x, y }) => Math.min(...drops.map((d) => d.time + Math.hypot(x - d.x, y - d.y) / speed))
  const last = Math.max(...leaves.map((leaf) => arrival(leaf.node)))
  const startOf = (node) => (arrival(node) / last) * (RAIN_TIME - LEAF_TIME)

  leaves.forEach((leaf, i) => {
    const inFront = leaves.slice(0, i).filter((other) => isNear(other, leaf))
    const from = startOf(leaf.node)
    leaf.lines = leafLines(leaf, from, inFront, random)
    if (leaf.layer.group) leaf.lines.push(stalkLine(leaf, from, inFront, random))
  })
  for (const stem of stems) {
    const inFront = leaves.slice(0, stem.behind)
    leaves[stem.behind].lines.push(stemLine(stem, startOf(stem), inFront, random))
  }
  return leaves
}

// --- Canvas --------------------------------------------------------------------------

export function createLeafRain(canvas, logo) {
  const context = canvas.getContext('2d')
  let leaves = []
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
    leaves = buildLeaves({
      width: box.width,
      height: box.height,
      logo: { left: mark.left - box.left, right: mark.right - box.left, top: mark.top - box.top, bottom },
      tipY: lerp(bottom, box.height, 0.5),
    })
    lines = leaves.flatMap((leaf) => leaf.lines).filter((line) => line.shown.includes(true))
  }

  // Only adds what is new since the last call, so it stays cheap on phones.
  function draw(time) {
    for (const line of lines) {
      const last = line.points.length - 1
      const target = Math.floor(clamp01((time - line.from) / (line.to - line.from)) * last)
      if (target <= line.drawn) continue
      strokeLine(context, line, line.drawn, target)
      line.drawn = target
    }
  }

  function resize(time) {
    setup()
    draw(time)
  }

  setup()
  return { draw, resize, getLeaves: () => leaves }
}
