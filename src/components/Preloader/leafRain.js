import { clamp01, lerp } from '../../lib/math'
import { branches, colour } from './leafArt'
import { layouts } from './leafLayouts'

// Gold pencil branches around a clear V, with the logo in it. The big ones are rooted at the
// borders of the screen; smaller ones fill in behind them. leafLayouts.js says where they
// stand. They all grow together at one pace, in from the borders, like plants in a time-lapse:
// the shoots push out, swaying as they go, and their leaves come out of them as narrow buds
// that swing open.

export const RAIN_TIME = 3.6 // seconds until the last branch is finished
export const GREEN = '#1e5a3d'
export const GOLD = '#8a783c' // the pencil, the same on every branch
const LOGO_MARGIN = 12 // px kept clear around the logo
const TOP_MARGIN = 6 // px kept clear at the top, so no branch is cut off there
const SHARPNESS = 1.4 // px kept for every px shown, so turned drawings stay crisp
const SIZES = [0.5, 0.35, 0] // branches from each size up share a set of pictures
const UP = -Math.PI / 2

const SHOOT_TIME = 1.6 // seconds until the growth has got to the furthest leaves
const OPEN_TIME = 1.15 // seconds a leaf takes to open
const YOUNG = 0.8 // size of a shoot when it starts, compared to the finished branch
const STEM_REACH = 20 // px of the drawing around each point of a stem that it uncovers
const BEND = 0.13 // radians a young shoot leans over before it straightens
const SWAY = 0.037 // how far a growing tip sways to either side, compared to its height
const LEAF_SWAY = 0.07 // radians a young leaf bobs to either side
const SWAY_TIME = 1.8 // seconds a sway takes, there and back; each branch differs a little
const STILL_FROM = 0.4 // share of the time after which the swaying dies down
const STRIP = 70 // px; a stem is bent by drawing it in strips about this high

// --- Where the branches go -----------------------------------------------------------

function isClearOfLogo(x, y, { logo }) {
  const dx = Math.max(logo.left - x, 0, x - logo.right)
  const dy = Math.max(logo.top - y, 0, y - logo.bottom)
  return Math.hypot(dx, dy) > LOGO_MARGIN
}

// Puts a drawing on the screen with its stem starting at x, y and growing towards `angle`.
function pose(kind, x, y, angle, size, mirrored) {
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
  // Points all over the branch on the screen: [x, y, when it grows from 0 to 1]
  const onScreen = []
  for (let i = 0; i < points.length; i += 3) onScreen.push([...toScreen(points[i], points[i + 1]), points[i + 2] / 1000])
  return { kind, x, y, angle, size, matrix, toScreen, points: onScreen }
}

// The layout made for the screen most like this one: alike in shape first, then in size
function closestLayout({ width, height }) {
  const difference = ({ screen: [w, h] }) =>
    Math.abs(Math.log(width / height / (w / h))) * 2 + Math.abs(Math.log((width * height) / (w * h))) / 2
  return layouts.reduce((best, layout) => (difference(layout) < difference(best) ? layout : best))
}

// Fits that layout to this screen. Everything is scaled alike, and the branches keep to
// their borders: those at a side spread out over its height, those at the bottom over its
// width. Ones that come out from behind another keep their place behind it.
function placeBranches(area) {
  const { width, height } = area
  const { screen, branches: list } = closestLayout(area)
  const [acrossBy, downBy] = [width / screen[0], height / screen[1]]
  const scale = Math.sqrt(acrossBy * downBy)
  const placed = []

  for (const { kind, at, lean, size, flip = false, behind } of list) {
    const [x, y] = at
    const host = behind && placed[behind[0]]
    const spotAt = (by) => {
      if (host) {
        const [hostX, hostY] = list[behind[0]].at
        return [host.x + (x - hostX) * host.scale, host.y + (y - hostY) * host.scale]
      }
      return [
        x < 0 ? x * by : x > screen[0] ? width + (x - screen[0]) * by : x * acrossBy,
        y > screen[1] ? height + (y - screen[1]) * by : y * downBy,
      ]
    }
    // On a screen of another shape one may get too close to the logo or the top: make it smaller
    let by = host ? host.scale : scale
    let branch
    for (let i = 0; i < 12; i++, by *= 0.95) {
      branch = { ...pose(kind, ...spotAt(by), (lean * Math.PI) / 180 + UP, size * by, flip), scale: by }
      if (branch.points.every(([px, py]) => py > TOP_MARGIN && isClearOfLogo(px, py, area))) break
    }
    if (host) Object.assign(branch, { host, hostGrown: behind[1], hostWait: behind[2] })
    placed.push(branch)
  }
  return placed
}

// Every branch, front to back, with the moment it starts growing and how long its shoot
// takes. The growth comes in from the borders, at the same pace everywhere: a branch rooted
// at a border starts right away, and one further in when what it comes out from behind is there.
function growBranches(area) {
  const { width, height } = area
  const onScreen = ([x, y]) => x >= 0 && y >= 0 && x <= width && y <= height
  const placed = placeBranches(area)

  // In px grown since the start: `from` is where a branch begins, `reach` its length.
  // `lag` is how many seconds it waits for leaves in front of it to open.
  let longest = 1
  for (const branch of placed) {
    const { x, y, kind, host, points } = branch
    branch.reach = Math.max(...points.map(([px, py]) => Math.hypot(px - x, py - y)))
    branch.lag = host ? host.lag + branch.hostWait : 0
    // At a border, skip the part nobody sees, so all appear at once
    branch.from = host
      ? host.from + branch.hostGrown * host.reach
      : -Math.min(...points.filter(onScreen).map(([, , when]) => when * branch.reach))
    const lastLeaf = Math.max(...branches[kind].parts.map(({ leaf }) => (leaf ? leaf[4] / 1000 : 0)))
    branch.leafy = lastLeaf * branch.reach
    longest = Math.max(longest, branch.from + branch.leafy)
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

// The stems and leaves, front to back, each with its picture. They are
// separate so the wind can pluck them one by one.
function cutPieces(sheet, placed, ratio) {
  const pieces = []
  const setOf = ({ size }) => SIZES.findIndex((least) => size >= least)
  for (const i of SIZES.keys()) {
    const alike = placed.filter((branch) => setOf(branch) === i)
    if (!alike.length) continue
    const kinds = [...new Set(alike.map((branch) => branch.kind))]
    const parts = kinds.flatMap((kind) => branches[kind].parts)
    const density = Math.min(1, Math.max(...alike.map((branch) => branch.size)) * ratio * SHARPNESS)
    const pictures = colour(sheet, parts, density, GREEN, GOLD)
    for (const branch of alike) {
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
