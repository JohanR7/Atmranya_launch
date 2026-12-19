import { clamp01, lerp } from '../../lib/math'
import { seededRandom } from '../../lib/random'
import { branches, colour, POINT_SPACING } from './leafArt'

// Gold pencil branches around a clear V: its point sits below the logo and its arms run up
// to the top corners, with the branches thinning out along them. The big ones are rooted at
// the borders of the screen and grow first; smaller ones follow from behind them, further
// in. Each grows upwards, from the cut end of its stem to the tips of its leaves.

export const RAIN_TIME = 3 // seconds until the last branch is finished
export const GREEN = '#1e5a3d'
const LOGO_MARGIN = 20 // px kept clear around the logo
const EDGE_FADE = 85 // px either side of the V's arms over which the branches thin out
const SHARPNESS = 1.4 // px kept for every px shown, so turned drawings stay crisp
const UP = -Math.PI / 2

// Placed front to back, biggest first; each layer tucks in behind the ones before it.
// `size` is px on screen per px of the drawing. `covered` is how much of a branch may be
// hidden. `tries` is for a laptop-sized screen and scales with the area. Raise `covered` or
// `tries` for more branches.
// `starts` is when its lowest and its highest branch begin to grow, and `grows` how long
// each takes, both in seconds. The last has to be done by RAIN_TIME.
const LAYERS = [
  { size: [0.56, 0.72], tries: 900, covered: 0.12, color: '#d9a441', starts: [0, 0.55], grows: 1.25 },
  { size: [0.38, 0.48], tries: 1100, covered: 0.34, color: '#b8933f', starts: [0.85, 1.35], grows: 1 },
  { size: [0.26, 0.34], tries: 1300, covered: 0.42, color: '#8a823f', starts: [1.6, 2.05], grows: 0.9 },
]

// --- Where the branches go -----------------------------------------------------------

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

// Remembers which parts of the screen already have something on them.
function createGrid({ width, height }) {
  const step = 8
  const columns = Math.ceil(width / step)
  const rows = Math.ceil(height / step)
  const taken = new Uint8Array(columns * rows)
  return {
    has(x, y) {
      const column = Math.floor(x / step)
      const row = Math.floor(y / step)
      return column >= 0 && row >= 0 && column < columns && row < rows && taken[row * columns + column] > 0
    },
    add(x, y, radius) {
      const reach = Math.max(radius, step / 2)
      for (let row = Math.max(0, Math.round((y - reach) / step)); row < Math.min(rows, (y + reach) / step); row++) {
        for (let column = Math.max(0, Math.round((x - reach) / step)); column < Math.min(columns, (x + reach) / step); column++) {
          taken[row * columns + column] = 1
        }
      }
    },
  }
}

// Puts a drawing on the screen with its stem starting at x, y and growing towards `angle`.
function pose(kind, x, y, angle, size, mirrored, layer) {
  const { base, angle: drawnAngle, points } = branches[kind]
  const turn = angle - (mirrored ? Math.PI - drawnAngle : drawnAngle)
  const cos = Math.cos(turn) * size
  const sin = Math.sin(turn) * size
  const side = mirrored ? -1 : 1
  const matrix = [cos * side, sin * side, -sin, cos]
  const toScreen = (px, py) => [
    x + matrix[0] * (px - base[0]) + matrix[2] * (py - base[1]),
    y + matrix[1] * (px - base[0]) + matrix[3] * (py - base[1]),
  ]
  // Every `step`th point on the screen: [x, y, when it grows from 0 to 1]
  const pointsOnScreen = (step) => {
    const list = []
    for (let i = 0; i < points.length; i += 3 * step) list.push([...toScreen(points[i], points[i + 1]), points[i + 2] / 1000])
    return list
  }
  return { kind, x, y, size, matrix, toScreen, pointsOnScreen, layer }
}

// A spot just outside the left, right or bottom border, and a way to grow in from there
function rootAtBorder({ width, height }, random) {
  const out = lerp(4, 50, random())
  const along = random() * (width + height * 2)
  if (along < width) return { x: along, y: height + out, angle: UP + (random() - 0.5) * 1.2 }
  const left = along < width + height
  const lean = lerp(0.1, 1.1, random())
  return {
    x: left ? -out : width + out,
    y: height * lerp(0.12, 1.05, random()),
    angle: UP + (left ? lean : -lean),
  }
}

function placeBranches(area, random) {
  const { width, height } = area
  const scale = lerp(0.7, 1, clamp01((width - 380) / 900))
  const fade = EDGE_FADE * scale
  const crowd = (width * height) / (1280 * 800) / scale ** 2
  const grid = createGrid(area)
  const placed = []

  // Full outside the V, with a ragged edge that a few leaf tips reach over.
  const reachesIn = (x, y) => {
    const ragged = 0.4 * Math.sin(x / 71 + 1) + 0.3 * Math.sin(x / 29 + y / 43)
    return belowArms(x, y, area) < fade * (ragged - 0.35)
  }

  // `slack` makes it less strict, for a rough check on a few points
  function fits(points, limit, slack = 0) {
    let seen = 0
    let hidden = 0
    let inside = 0
    for (const [x, y] of points) {
      if (!isClearOfLogo(x, y, area)) return false
      if (x < 0 || y < 0 || x > width || y > height) continue
      seen++
      if (grid.has(x, y)) hidden++
      if (reachesIn(x, y)) inside++
    }
    return seen > points.length * (0.22 - slack) && hidden <= seen * (limit + slack) && inside <= seen * (0.07 + slack)
  }

  LAYERS.forEach((layer, depth) => {
    const tries = Math.round(layer.tries * crowd)
    const before = placed.length
    for (let i = 0; i < tries; i++) {
      const atBorder = depth === 0 || random() < 0.25
      const { x, y, angle } = atBorder
        ? rootAtBorder(area, random)
        : { x: random() * width, y: random() * height, angle: UP + (random() - 0.5) * 2 }
      const size = lerp(...layer.size, random()) * scale
      const kind = Math.floor(random() * branches.length)
      const mirrored = random() < 0.5

      // Away from the border, stems come out from behind other leaves where they can
      if (!atBorder && !grid.has(x, y) && i < tries * 0.8) continue
      const twin = placed.some((other, n) => n >= before && other.kind === kind && Math.hypot(other.x - x, other.y - y) < 420 * scale)
      if (twin && i < tries * 0.8) continue

      const branch = pose(kind, x, y, angle, size, mirrored, layer)
      if (!fits(branch.pointsOnScreen(11), layer.covered, 0.15)) continue
      branch.points = branch.pointsOnScreen(1)
      if (!fits(branch.points, layer.covered)) continue
      branch.visible = branch.points.filter(([px, py]) => !grid.has(px, py))
      for (const [px, py] of branch.points) grid.add(px, py, POINT_SPACING * size * 0.5)
      placed.push(branch)
    }
  })
  return placed
}

// Every branch, front to back, with the moment it starts growing: layer by layer, and in
// each from the bottom of the screen up
function growBranches(area) {
  const placed = placeBranches(area, seededRandom(11))
  for (const branch of placed) {
    const { starts, grows } = branch.layer
    branch.start = lerp(...starts, clamp01(1 - branch.y / area.height))
    branch.time = grows
  }
  return placed
}

// --- Pieces --------------------------------------------------------------------------

// The stems and leaves, front to back, each with its picture in its layer's colour. They
// are separate so the wind can pluck them one by one.
function cutPieces(sheet, placed, ratio) {
  const pieces = []
  for (const [depth, layer] of LAYERS.entries()) {
    const inLayer = placed.filter((branch) => branch.layer === layer)
    if (!inLayer.length) continue
    const kinds = [...new Set(inLayer.map((branch) => branch.kind))]
    const parts = kinds.flatMap((kind) => branches[kind].parts)
    const density = Math.min(1, Math.max(...inLayer.map((branch) => branch.size)) * ratio * SHARPNESS)
    const pictures = colour(sheet, parts, density, GREEN, layer.color)
    for (const { kind, matrix, toScreen, size } of inLayer) {
      for (const part of branches[kind].parts) {
        const [left, top, width, height] = part.at
        const [x, y] = toScreen(left + width / 2, top + height / 2)
        const piece = {
          x,
          y,
          depth,
          matrix,
          picture: pictures[parts.indexOf(part)],
          box: [-width / 2, -height / 2, width, height],
          extent: Math.max(width, height) * size,
        }
        if (part.leaf) {
          const [baseX, baseY] = toScreen(part.leaf[0], part.leaf[1])
          const [tipX, tipY] = toScreen(part.leaf[2], part.leaf[3])
          piece.leaf = { angle: Math.atan2(tipY - baseY, tipX - baseX), length: Math.hypot(tipX - baseX, tipY - baseY) }
        }
        pieces.push(piece)
      }
    }
  }
  return pieces
}

// Draws a piece around the origin of the context
export function drawPiece(context, { matrix, picture, box }) {
  context.transform(...matrix, 0, 0)
  context.drawImage(picture.image, picture.x, picture.y, picture.width, picture.height, ...box)
}

// --- Canvas --------------------------------------------------------------------------

// A soft round dab. Growing is done by dabbing the finished drawing into view.
function createBrush() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  const soft = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  soft.addColorStop(0, '#000')
  soft.addColorStop(0.5, '#000')
  soft.addColorStop(1, 'transparent')
  context.fillStyle = soft
  context.fillRect(0, 0, 64, 64)
  return canvas
}

// Without the `sheet` of drawings the canvas stays empty.
export function createLeafRain(canvas, logo, sheet) {
  const context = canvas.getContext('2d')
  const brush = createBrush()
  let stages = [] // per layer: the drawing with it and the layers before it, and its dabs
  let fresh // what has grown since the last frame
  let pieces = []
  let ratio

  function setup() {
    const box = canvas.getBoundingClientRect()
    const mark = logo.getBoundingClientRect()
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(box.width * ratio)
    canvas.height = Math.round(box.height * ratio)

    const bottom = mark.bottom - box.top
    const area = {
      width: box.width,
      height: box.height,
      logo: { left: mark.left - box.left, right: mark.right - box.left, top: mark.top - box.top, bottom },
      tipY: lerp(bottom, box.height, 0.5),
    }
    const placed = sheet ? growBranches(area) : []
    pieces = cutPieces(sheet, placed, ratio)

    const newLayer = (density) => {
      const layer = document.createElement('canvas')
      layer.width = Math.round(box.width * density)
      layer.height = Math.round(box.height * density)
      return layer.getContext('2d')
    }
    stages = LAYERS.map((layer, depth) => {
      const picture = newLayer(ratio)
      picture.fillStyle = GREEN
      picture.fillRect(0, 0, canvas.width, canvas.height)
      for (const piece of [...pieces].reverse()) {
        if (piece.depth > depth) continue
        picture.setTransform(ratio, 0, 0, ratio, piece.x * ratio, piece.y * ratio)
        drawPiece(picture, piece)
      }
      const dabs = placed
        .filter((branch) => branch.layer === layer)
        .flatMap(({ visible, size, start, time }) =>
          visible.map(([x, y, when]) => ({ x, y, radius: POINT_SPACING * size * 1.15, time: start + when * time })),
        )
        .sort((a, b) => a.time - b.time)
      return { picture: picture.canvas, dabs, next: 0 }
    })
    fresh = newLayer(ratio)
  }

  // Only adds what has grown since the last call.
  function draw(time) {
    if (time >= RAIN_TIME) {
      context.drawImage(stages.at(-1).picture, 0, 0)
      return
    }
    for (const stage of stages) {
      const { dabs, picture } = stage
      if (!(dabs[stage.next]?.time <= time)) continue
      fresh.setTransform(1, 0, 0, 1, 0, 0)
      fresh.globalCompositeOperation = 'source-over'
      fresh.clearRect(0, 0, canvas.width, canvas.height)
      fresh.scale(ratio, ratio)
      for (; stage.next < dabs.length && dabs[stage.next].time <= time; stage.next++) {
        const { x, y, radius } = dabs[stage.next]
        fresh.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2)
      }
      fresh.setTransform(1, 0, 0, 1, 0, 0)
      fresh.globalCompositeOperation = 'source-in'
      fresh.drawImage(picture, 0, 0)
      context.drawImage(fresh.canvas, 0, 0)
    }
  }

  function resize(time) {
    setup()
    draw(time)
  }

  setup()
  return { draw, resize, getPieces: () => pieces }
}
