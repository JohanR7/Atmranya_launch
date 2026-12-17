// One pencil-sketched leaf: its shape, and the lines that draw it.

export const LEAF_TIME = 0.9 // seconds to sketch one leaf

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp01 = (t) => Math.min(1, Math.max(0, t))

// --- Leaf shape --------------------------------------------------------------------
// u runs from the base (0) to the tip (1), v is sideways. Both in leaf lengths.

const outline = (u) => 0.31 * ((u ** 0.55 * (1 - u) ** 0.95) / 0.373)

// Where the leaf is widest: nearer the base (below 1) or nearer the tip (above 1)
const FULLNESS = [0.75, 0.9, 1.05, 1.3]
// isInside runs hundreds of thousands of times, so it reads widths from a table.
const WIDTHS = FULLNESS.map((k) => Array.from({ length: 101 }, (_, i) => outline((i / 100) ** k)))

export const halfWidth = (leaf, u, side) => outline(u ** FULLNESS[leaf.shape]) * (side > 0 ? leaf.right : leaf.left)
export const centre = (leaf, u) => leaf.bend * Math.sin(Math.PI * u) + leaf.hook * u ** 3

// No two leaves alike: slim or broad, curved, hooked at the tip, some turned side-on.
export function randomShape(random) {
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

export function toScreen(leaf, u, v) {
  const { cos, sin } = leaf
  return [leaf.x + leaf.length * (u * cos - v * sin), leaf.y + leaf.length * (u * sin + v * cos)]
}

export function isInside(leaf, x, y) {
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
export function isNear(a, b) {
  const dx = a.x + (a.cos * a.length) / 2 - b.x - (b.cos * b.length) / 2
  const dy = a.y + (a.sin * a.length) / 2 - b.y - (b.sin * b.length) / 2
  const reach = (a.length + b.length) * 0.58
  return dx * dx + dy * dy < reach * reach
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

export function leafLines(leaf, from, hiddenBy, random) {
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

export function stemLine(stem, from, hiddenBy, random) {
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

export function stalkLine(leaf, from, hiddenBy, random) {
  const shape = (t) => [lerp(leaf.node.x, leaf.x, t), lerp(leaf.node.y, leaf.y, t)]
  const { weight, color } = leaf.layer
  return sketchLine(shape, { from, to: from + 0.1, weight, color, steps: 4, hiddenBy, wobble: 0 }, random)
}

// Draws segments `start` to `end` of a line. Lighter at both ends, like a pencil being put
// down and lifted.
export function strokeLine(context, line, start, end, wholeLine = false) {
  const last = line.points.length - 1
  context.strokeStyle = line.color
  for (let i = start; i < end; i++) {
    if (!wholeLine && !line.shown[i]) continue
    context.lineWidth = line.weight * (0.6 + 0.4 * Math.sin((Math.PI * (i + 0.5)) / last))
    context.beginPath()
    context.moveTo(...line.points[i])
    context.lineTo(...line.points[i + 1])
    context.stroke()
  }
}

// Fills the inside of a leaf
export function fillLeaf(context, leaf, color) {
  context.fillStyle = color
  context.beginPath()
  for (const side of [1, -1]) {
    for (let i = 0; i <= 26; i++) {
      const u = (side > 0 ? i / 26 : 1 - i / 26) ** 1.5
      context.lineTo(...toScreen(leaf, u, side * halfWidth(leaf, u, side) + centre(leaf, u)))
    }
  }
  context.fill()
}
