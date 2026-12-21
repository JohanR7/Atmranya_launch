import { clamp01, lerp } from '../../lib/math'
import { seededRandom } from '../../lib/random'
import { branches, colour, POINT_SPACING } from './leafArt'

// Gold pencil branches around a clear V: its point sits below the logo and its arms run up
// to the top corners, with the branches thinning out along them. The big ones are rooted at
// the borders of the screen; smaller ones fill in behind them. They all grow together at
// one pace, in from the borders, like plants in a time-lapse: the shoots push out, swaying as
// they go, and their leaves come out of them as narrow buds that swing open.

export const RAIN_TIME = 3.6 // seconds until the last branch is finished
export const GREEN = '#1e5a3d'
export const GOLD = '#8a783c' // the pencil, the same on every branch
const LOGO_MARGIN = 20 // px kept clear around the logo
const TOP_MARGIN = 10 // px kept clear at the top, so no branch is cut off there
const EDGE_FADE = 85 // px either side of the V's arms over which the branches thin out
const SHARPNESS = 1.4 // px kept for every px shown, so turned drawings stay crisp
const UP = -Math.PI / 2

const SHOOT_TIME = 1.6 // seconds until the growth has got to the furthest leaves
const OPEN_TIME = 1.15 // seconds a leaf takes to open
const COVERED = [0.5, 0.75] // how far a leaf has to open before a shoot comes out from behind its base, or its middle
const TUCK = 45 // px a branch may be moved to hide its cut end
const PATIENCE = 1.6 // seconds a branch may wait for leaves to open in front of it
const YOUNG = 0.8 // size of a shoot when it starts, compared to the finished branch
const STEM_REACH = 20 // px of the drawing around each point of a stem that it uncovers
const BEND = 0.13 // radians a young shoot leans over before it straightens
const SWAY = 0.037 // how far a growing tip sways to either side, compared to its height
const LEAF_SWAY = 0.07 // radians a young leaf bobs to either side
const SWAY_TIME = 1.8 // seconds a sway takes, there and back; each branch differs a little
const STILL_FROM = 0.4 // share of the time after which the swaying dies down
const STRIP = 70 // px; a stem is bent by drawing it in strips about this high
const BORDER = 50 // px from the border within which the small branches at the back have to start

// Placed front to back, biggest first; each layer tucks in behind the ones before it.
// `size` is px on screen per px of the drawing. `covered` is how much of a branch may be
// hidden. `tries` is for a laptop-sized screen and scales with the area. Raise `covered` or
// `tries` for more branches.
const LAYERS = [
  { size: [0.56, 0.72], tries: 900, covered: 0.12 },
  { size: [0.38, 0.48], tries: 1100, covered: 0.34 },
  { size: [0.26, 0.34], tries: 1300, covered: 0.42 },
]

// Hand-made changes: a branch that starts on the screen within NUDGE_REACH of `at` is moved
// `by` so many px. Places and the reach are shares of the screen.
const NUDGES = [
  { at: [0.13, 0.52], by: [-50, 0] },
  { at: [0.775, 0.72], by: [0, 50] },
]
const NUDGE_REACH = 0.05
const NUDGE_SLACK = 30 // px it may end up away from there, to keep its cut end hidden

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
  return { kind, x, y, angle, size, mirrored, matrix, toScreen, pointsOnScreen, layer }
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

// Small branches on the left lean right and those on the right lean left, like the big ones
// do, so none turn their back on the logo. A slight lean the other way is fine.
function leanInwards(x, angle, width) {
  const lean = angle - UP
  const outwards = x < width / 2 ? -lean : lean
  return outwards > 0.35 ? UP - lean : angle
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
      if (y < TOP_MARGIN) return false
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
      const root = atBorder
        ? rootAtBorder(area, random)
        : { x: random() * width, y: random() * height, angle: UP + (random() - 0.5) * 2 }
      const { x, y } = root
      const angle = depth ? leanInwards(x, root.angle, width) : root.angle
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
      for (const [px, py] of branch.points) grid.add(px, py, POINT_SPACING * size * 0.5)
      placed.push(branch)
    }
  })

  // No small branches that come up in the middle of the screen. They are taken out only now,
  // so the others stay where they are.
  const smallest = LAYERS[LAYERS.length - 1]
  return placed.filter(({ layer, x, y }) => layer !== smallest || Math.min(x, width - x, height - y) < BORDER)
}

// Every branch, front to back, with the moment it starts growing and how long its shoot
// takes. The growth comes in from the borders, at the same pace everywhere: a branch rooted
// at a border starts right away, and one further in when the growth gets to its stem.
function growBranches(area) {
  const { width, height } = area
  const onScreen = ([x, y]) => x >= 0 && y >= 0 && x <= width && y <= height
  const placed = []

  // In px grown since the start: `from` is where a branch begins, `reach` its length.
  // `lag` is how many seconds it waits for leaves in front of it to open.
  let longest = 1
  for (const spot of placeBranches(area, seededRandom(11))) {
    const branch = onScreen([spot.x, spot.y]) ? nudge(tuckIn(spot, placed, area), placed, area) : spot
    if (!branch) continue
    const { x, y, kind, host } = branch
    branch.points = branch.pointsOnScreen(1)
    branch.reach = Math.max(...branch.points.map(([px, py]) => Math.hypot(px - x, py - y)))
    branch.lag = branch.lag ?? 0
    if (!host) {
      // Skip the part nobody sees, so all appear at once
      branch.from = -Math.min(...branch.points.filter(onScreen).map(([, , when]) => when * branch.reach))
    }
    const lastLeaf = Math.max(...branches[kind].parts.map(({ leaf }) => (leaf ? leaf[4] / 1000 : 0)))
    branch.leafy = lastLeaf * branch.reach
    longest = Math.max(longest, branch.from + branch.leafy)
    placed.push(branch)
  }

  const pace = longest / SHOOT_TIME // px a second
  placed.forEach((branch, i) => {
    branch.start = branch.from / pace + branch.lag
    // The few that had to wait longest hurry, to be done in time
    const hurry = Math.min(1, (RAIN_TIME * 0.98 - branch.start) / (branch.leafy / pace + OPEN_TIME))
    branch.time = (branch.reach / pace) * hurry
    branch.openTime = OPEN_TIME * hurry
    branch.grownUp = Math.max(0, branch.start + (branch.leafy / branch.reach) * branch.time) + branch.openTime
    branch.bend = i % 2 ? BEND : -BEND
    branch.rhythm = SWAY_TIME * lerp(0.85, 1.2, (i * 0.618) % 1)
    branch.offbeat = i * 2.4
  })
  return placed
}

function nudge(branch, inFront, area) {
  if (!branch) return branch
  const change = NUDGES.find(({ at }) => Math.hypot(branch.x / area.width - at[0], branch.y / area.height - at[1]) < NUDGE_REACH)
  if (!change) return branch
  const x = branch.x + change.by[0]
  const y = branch.y + change.by[1]
  // The nearest place where its cut end is hidden, with leaf all around it
  let nearest = { away: NUDGE_SLACK }
  for (const host of inFront) {
    const cell = POINT_SPACING * host.size
    for (const [px, py, when] of host.points) {
      const away = Math.hypot(px - x, py - y)
      if (away >= nearest.away) continue
      if (host.points.filter(([qx, qy]) => Math.hypot(qx - px, qy - py) < cell * 1.5).length < 6) continue
      nearest = { away, x: px, y: py, host, from: host.from + when * host.reach, lag: host.lag + OPEN_TIME * COVERED[1] }
    }
  }
  if (!nearest.host) return branch
  const { kind, angle, size, mirrored, layer } = branch
  return { ...pose(kind, nearest.x, nearest.y, angle, size, mirrored, layer), ...nearest }
}

// Hides the cut end of a branch that starts on the screen: moves it behind the nearest leaf
// or stem in front of it, or past the border. Returns null if there is nothing near enough.
//
// `host` is what it comes out from behind, and `from` and `lag` are when that is there: after
// the growth has got so many px, plus some seconds if it's a leaf that has to open first.
function tuckIn(branch, inFront, area) {
  const { x, y, kind, angle, size, mirrored, layer } = branch
  const { width, height } = area
  const out = 8 // px past the border
  const spots = [
    { x: -out, y },
    { x: width + out, y },
    { x, y: height + out },
  ]
  for (const host of inFront) {
    for (const { leaf } of branches[host.kind].parts) {
      if (!leaf) continue
      const when = host.from + (leaf[4] / 1000) * host.reach
      const [baseX, baseY] = host.toScreen(leaf[0], leaf[1])
      const [tipX, tipY] = host.toScreen(leaf[2], leaf[3])
      const [dx, dy] = [tipX - baseX, tipY - baseY]
      const length = Math.hypot(dx, dy)
      // Well inside the leaf, and rather near its stem: that part opens first
      const along = Math.max(0.12, Math.min(0.45, ((x - baseX) * dx + (y - baseY) * dy) / length ** 2))
      const room = 0.09 * length * Math.sin(Math.PI * along)
      const off = Math.max(-room, Math.min(room, ((y - baseY) * dx - (x - baseX) * dy) / length))
      const spotX = baseX + dx * along - (dy / length) * off
      const spotY = baseY + dy * along + (dx / length) * off
      // Some leaves curve away from the line between their ends
      const near = POINT_SPACING * 1.1 * host.size
      if (host.points.filter(([px, py]) => Math.hypot(px - spotX, py - spotY) < near).length < 3) continue
      spots.push({
        x: spotX,
        y: spotY,
        host,
        from: when,
        lag: host.lag + OPEN_TIME * lerp(...COVERED, along / 0.45),
      })
    }
    const { stem } = branches[host.kind]
    for (let i = 0; i < stem.length; i += 3) {
      if (stem[i + 2] > 450) continue // too thin up there to hide anything
      const [stemX, stemY] = host.toScreen(stem[i], stem[i + 1])
      spots.push({ x: stemX, y: stemY, host, from: host.from + (stem[i + 2] / 1000) * host.reach, lag: host.lag })
    }
  }

  spots.forEach((spot) => (spot.away = Math.hypot(spot.x - x, spot.y - y)))
  // Rather a little further than behind something that is late itself
  const cost = ({ away, lag = 0 }) => away + lag * 12
  spots.sort((a, b) => cost(a) - cost(b))
  for (const { away, ...spot } of spots) {
    if (away > TUCK || spot.lag > PATIENCE) continue
    const moved = { ...pose(kind, spot.x, spot.y, angle, size, mirrored, layer), ...spot }
    if (moved.pointsOnScreen(3).every(([px, py]) => py >= TOP_MARGIN && isClearOfLogo(px, py, area))) return moved
  }
  return null
}

// --- How they move -------------------------------------------------------------------

const easeOut = (t) => 1 - (1 - t) ** 2
const easeInOut = (t) => t * t * (3 - 2 * t)

// How a branch stands at `time`. It gets bigger and straightens up while it grows, and sways
// like something soft: not at all where it starts and most at the tip. All of it has died
// down by the end, when the branch is exactly where it was placed.
function poseAt(branch, time) {
  const { x, y, angle, start, reach, grownUp, rhythm, offbeat, host } = branch
  const young = 1 - easeOut(clamp01((time - start) / (grownUp - start)))
  const size = lerp(1, YOUNG, young)
  const turn = branch.bend * young

  // Off at the start, on while it grows, and off again
  const calm = easeInOut(clamp01((time / RAIN_TIME - STILL_FROM) / (1 - STILL_FROM)))
  const lively = easeInOut(clamp01((time - start) / 0.5)) * (1 - calm)
  // Two rhythms that don't match, so it never looks like a pendulum
  const swayAt = (when) => {
    const beat = (when / rhythm) * Math.PI * 2 + offbeat
    return (Math.sin(beat) + 0.35 * Math.sin(beat * 1.7 + 1)) * lively
  }

  // The bend is a curve over the height it has grown to so far, and goes on straight above it
  const upright = Math.max(0.4, Math.cos(angle - UP))
  const tall = reach * upright * Math.max(0.25, clamp01((time - start) / branch.time))
  const sway = (SWAY * swayAt(time)) / upright
  const across = [-Math.sin(angle), Math.cos(angle)] // square to the branch
  const bentBy = (height) => {
    if (height <= 0) return 0
    return sway * (height < tall ? height ** 2 / tall : 2 * height - tall)
  }
  const tiltAt = (height) => 2 * sway * upright * clamp01(height / tall)

  // One that comes out from behind another moves along with it
  const [rootX, rootY] = host ? host.pose.place(x, y) : [x, y]
  const cos = Math.cos(turn) * size
  const sin = Math.sin(turn) * size
  // Where a point of the finished drawing is now
  const place = (px, py) => {
    const bent = bentBy(y - py)
    const dx = px + across[0] * bent - x
    const dy = py + across[1] * bent - y
    return [rootX + cos * dx - sin * dy, rootY + sin * dx + cos * dy]
  }
  return { rootX, rootY, size, turn, sway, across, bentBy, tiltAt, swayAt, place }
}

// --- Pieces --------------------------------------------------------------------------

// The stems and leaves, front to back, each with its picture. They
// are separate so the wind can pluck them one by one.
function cutPieces(sheet, placed, ratio) {
  const pieces = []
  for (const layer of LAYERS) {
    const inLayer = placed.filter((branch) => branch.layer === layer)
    if (!inLayer.length) continue
    const kinds = [...new Set(inLayer.map((branch) => branch.kind))]
    const parts = kinds.flatMap((kind) => branches[kind].parts)
    const density = Math.min(1, Math.max(...inLayer.map((branch) => branch.size)) * ratio * SHARPNESS)
    const pictures = colour(sheet, parts, density, GREEN, GOLD)
    for (const branch of inLayer) {
      const { kind, matrix, toScreen, size } = branch
      for (const part of branches[kind].parts) {
        const [left, top, width, height] = part.at
        const [x, y] = toScreen(left + width / 2, top + height / 2)
        const piece = {
          branch,
          x,
          y,
          matrix,
          picture: pictures[parts.indexOf(part)],
          box: [-width / 2, -height / 2, width, height],
          extent: Math.max(width, height) * size,
        }
        if (part.leaf) {
          const [baseX, baseY] = toScreen(part.leaf[0], part.leaf[1])
          const [tipX, tipY] = toScreen(part.leaf[2], part.leaf[3])
          piece.leaf = {
            baseX,
            baseY,
            when: part.leaf[4] / 1000, // when the shoot gets to it, from 0 to 1
            angle: Math.atan2(tipY - baseY, tipX - baseX),
            length: Math.hypot(tipX - baseX, tipY - baseY),
          }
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

// A soft round dab. Shoots grow by dabbing the finished drawing of the stem into view.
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

// The part of the screen a piece covers, in whole px: [left, top, right, bottom]
function boundsOf({ x, y, matrix, box }) {
  const halfWidth = (Math.abs(matrix[0]) * box[2] + Math.abs(matrix[2]) * box[3]) / 2
  const halfHeight = (Math.abs(matrix[1]) * box[2] + Math.abs(matrix[3]) * box[3]) / 2
  return [Math.floor(x - halfWidth), Math.floor(y - halfHeight), Math.ceil(x + halfWidth), Math.ceil(y + halfHeight)]
}

// The stem of a branch, uncovered from its cut end to its tips
function createStem(branch, piece, ratio, brush) {
  const [left, top, right, bottom] = boundsOf(piece)
  const newCanvas = (density) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round((right - left) * density)
    canvas.height = Math.round((bottom - top) * density)
    return canvas.getContext('2d')
  }
  const picture = newCanvas(ratio) // the finished stem
  picture.setTransform(ratio, 0, 0, ratio, (piece.x - left) * ratio, (piece.y - top) * ratio)
  drawPiece(picture, piece)
  const grown = newCanvas(1) // where it has grown so far; soft, so it needs no more detail
  const shown = newCanvas(ratio) // the picture, only where it has grown

  const { stem } = branches[branch.kind]
  const radius = STEM_REACH * branch.size
  const dabs = []
  for (let i = 0; i < stem.length; i += 3) {
    const [x, y] = branch.toScreen(stem[i], stem[i + 1])
    dabs.push({ x: x - left, y: y - top, time: branch.start + (stem[i + 2] / 1000) * branch.time })
  }
  dabs.sort((a, b) => a.time - b.time)
  let next = 0
  let highest = bottom - top // how far up it has grown

  return function draw(context, time) {
    const before = next
    for (; next < dabs.length && dabs[next].time <= time; next++) {
      const { x, y } = dabs[next]
      highest = Math.min(highest, y - radius)
      grown.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2)
    }
    if (!next) return
    const done = next === dabs.length
    if (next > before && !done) {
      const { width, height } = shown.canvas
      shown.globalCompositeOperation = 'copy'
      shown.drawImage(grown.canvas, 0, 0, width, height)
      shown.globalCompositeOperation = 'source-in'
      shown.drawImage(picture.canvas, 0, 0)
    }
    const { canvas } = done ? picture : shown
    if (!branch.pose.sway) context.drawImage(canvas, left, top, right - left, bottom - top)
    else drawBent(context, canvas)
  }

  // Leans each strip of the picture over as far as the stem bends there
  function drawBent(context, canvas) {
    const { across, bentBy } = branch.pose
    const { width, height } = canvas
    const grownFrom = Math.max(0, Math.floor(highest * ratio))
    const strips = Math.ceil((height - grownFrom) / ratio / STRIP)
    for (let i = 0; i < strips; i++) {
      const from = Math.round(lerp(grownFrom, height, i / strips))
      const to = Math.round(lerp(grownFrom, height, (i + 1) / strips))
      const above = top + from / ratio
      const below = top + to / ratio
      const bent = bentBy(branch.y - above)
      const lean = (bentBy(branch.y - below) - bent) / (below - above)
      const shift = bent - lean * above
      const rows = Math.min(height, to + 1) - from // a row extra, so no gaps show
      context.save()
      context.transform(1, 0, across[0] * lean, 1 + across[1] * lean, across[0] * shift, across[1] * shift)
      context.drawImage(canvas, 0, from, width, rows, left, above, width / ratio, rows / ratio)
      context.restore()
    }
  }
}

// One growing branch. Its shoot gets longer and bigger and straightens up. Each leaf comes
// out when the shoot gets to it, folded along it, then swings out, lengthens and widens.
// Leaves bob a little behind the swaying of the shoot.
function createSprig(branch, pieces, ratio, brush) {
  const { x, y, start, time: shootTime, openTime } = branch
  const parts = [...pieces].reverse().map((piece) => {
    if (!piece.leaf) return { drawStem: createStem(branch, piece, ratio, brush) }
    const { angle, when } = piece.leaf
    const turn = Math.atan2(Math.sin(branch.angle - angle), Math.cos(branch.angle - angle))
    return {
      piece,
      opens: Math.max(0, start + when * shootTime),
      folded: Math.max(-1.1, Math.min(1.1, turn * 0.75)),
    }
  })

  return function draw(context, time) {
    if (time < start) return
    const { rootX, rootY, size, turn, across, bentBy, tiltAt, swayAt } = branch.pose
    context.setTransform(ratio, 0, 0, ratio, rootX * ratio, rootY * ratio)
    context.rotate(turn)
    context.scale(size, size)
    context.translate(-x, -y)

    for (const { drawStem, piece, opens, folded } of parts) {
      if (drawStem) {
        drawStem(context, time)
        continue
      }
      const open = clamp01((time - opens) / openTime)
      if (!open) continue
      const { baseX, baseY, angle, when } = piece.leaf
      const length = lerp(easeOut(open), easeInOut(open), 0.5)
      const bent = bentBy(y - baseY)
      const bob = tiltAt(y - baseY) + LEAF_SWAY * swayAt(time - 0.25 - when * 0.4)
      context.save()
      context.translate(baseX + across[0] * bent, baseY + across[1] * bent)
      context.rotate(angle + bob + folded * (1 - easeInOut(open)))
      context.scale(length, length * lerp(0.36, 1, easeInOut(open)))
      context.rotate(-angle)
      context.translate(piece.x - baseX, piece.y - baseY)
      drawPiece(context, piece)
      context.restore()
    }
  }
}

// Without the `sheet` of drawings the canvas stays empty.
export function createLeafRain(canvas, logo, sheet) {
  const context = canvas.getContext('2d')
  const brush = createBrush()
  let placed = [] // front to back
  let sprigs = [] // back to front
  let pieces = []
  let drawn // the time of the last frame

  function setup() {
    const box = canvas.getBoundingClientRect()
    const mark = logo.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(box.width * ratio)
    canvas.height = Math.round(box.height * ratio)
    context.imageSmoothingQuality = 'medium' // keeps the small young leaves smooth

    const bottom = mark.bottom - box.top
    const area = {
      width: box.width,
      height: box.height,
      logo: { left: mark.left - box.left, right: mark.right - box.left, top: mark.top - box.top, bottom },
      tipY: lerp(bottom, box.height, 0.5),
    }
    placed = sheet ? growBranches(area) : []
    pieces = cutPieces(sheet, placed, ratio)
    sprigs = placed
      .map((branch) => createSprig(branch, pieces.filter((piece) => piece.branch === branch), ratio, brush))
      .reverse()
  }

  // Stacks the branches as they are at `time`, so the front ones lie over the rest.
  function draw(time) {
    if (time === drawn) return
    drawn = time
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    for (const branch of placed) branch.pose = poseAt(branch, time)
    for (const drawSprig of sprigs) drawSprig(context, time)
  }

  function resize(time) {
    setup()
    drawn = null
    draw(time)
  }

  setup()
  return { draw, resize, getPieces: () => pieces }
}
