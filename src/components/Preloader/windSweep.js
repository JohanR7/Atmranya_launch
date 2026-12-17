import { seededRandom } from '../../lib/random'
import { clamp01, fillLeaf, leafLines, lerp, randomShape, strokeLine } from './leafSketch'
import { LEAVES, NAME, POT_AND_STEM, TAGLINE, VIEW_BOX } from './logoPaths'

// A gust from the top right. It picks up every sketched leaf and piece of the logo as it
// reaches them, and carries the green away behind a wave of leaves.
//
// Takes over the leaf canvas: the first frame looks exactly like the finished drawing, so
// the swap can't be seen. Everything is flat and turned in 3D, which is how paper-thin
// leaves look anyway. The gust is measured as a share of its way across the screen, so it
// takes equally long on every screen.

export const SWEEP_TIME = 1.5 // until the last leaf has left the screen
export const REVEAL_TIME = 0.75 // when the green has cleared the middle of the page

const ANGLE = 25 // degrees the wind blows downwards; 0 is straight across
const RUN_UP = 0.27 // how far off screen the edge begins, in screen widths, to leave room for leaves
const SPEED = 0.68 // of the edge at first, in screens a second
const GAIN = 0.62 // how much the gust picks up
const LEAD = 0.2 // how far ahead of the edge leaves are lifted
const LOGO_LEAD = 0.34 // the logo goes a little sooner, so the letters are seen flying
const CATCH = 0.2 // how long something takes to get up to the speed of the wind

const GREEN = '#1e5a3d'
const CREAM = '#f5f0e6'
const TERRACOTTA = '#b97833'

// Leaf fill and pencil colour. The first is the sketched side, the same green as the sheet.
const PAINTS = {
  sketch: [GREEN, '#d9a441'],
  forest: ['#123b2a', '#b8933f'],
  moss: ['#4d7444', '#d8c27a'],
  olive: ['#8a823f', '#123b2a'],
  gold: ['#d9a441', '#8a5a22'],
  clay: ['#b97833', '#5f3816'],
}
// Repeated names turn up more often. Mostly greens, with gold and terracotta as accents.
const BACKS = ['forest', 'forest', 'forest', 'moss', 'moss', 'moss', 'olive', 'olive', 'gold', 'gold', 'clay']
const FRONTS = ['sketch', 'sketch', 'sketch', 'forest', 'moss']

const SPARE_SHAPES = 5
const SPARE_LENGTH = 150
const PAGE = 2048 // px, size of the canvases the leaf pictures are kept on

const SLOPE = Math.tan((ANGLE * Math.PI) / 180)
const ACROSS = Math.cos((ANGLE * Math.PI) / 180) ** 2 // share of the wind that goes sideways

// The wave's shape from the top (0) to the bottom (1) of the screen: the crest runs ahead.
const wave = (y) => 0.075 * Math.sin(y * 4.2 + 2.6) + 0.02 * Math.sin(y * 13)

// --- Pictures of leaves ---------------------------------------------------------------

// Packs many small pictures onto a few large canvases.
function createAlbum(ratio) {
  let page
  let x = 0
  let y = 0
  let rowHeight = 0

  // `paint` draws in the leaf's own coordinates; the box says which part to keep.
  return function add([left, top, right, bottom], paint) {
    const width = Math.ceil((right - left) * ratio)
    const height = Math.ceil((bottom - top) * ratio)
    if (x + width > PAGE) {
      x = 0
      y += rowHeight + 2
      rowHeight = 0
    }
    if (!page || y + height > PAGE) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = PAGE
      page = canvas.getContext('2d')
      page.lineCap = 'round'
      x = y = rowHeight = 0
    }
    page.save()
    page.beginPath()
    page.rect(x, y, width, height)
    page.clip()
    page.setTransform(ratio, 0, 0, ratio, x - left * ratio, y - top * ratio)
    paint(page)
    page.restore()
    const picture = { image: page.canvas, x, y, width, height }
    x += width + 2
    rowHeight = Math.max(rowHeight, height)
    return picture
  }
}

function paintLeaf(context, leaf, fill) {
  fillLeaf(context, leaf, fill)
  for (const line of leaf.lines) strokeLine(context, line, 0, line.points.length - 1, true)
}

function boxAround(leaf) {
  const points = leaf.lines.flatMap((line) => line.points)
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return [Math.min(...xs) - 3, Math.min(...ys) - 3, Math.max(...xs) + 3, Math.max(...ys) + 3]
}

// Out of focus: the picture is repeatedly mixed with a shifted copy of itself, in four
// directions. Works in every browser, which canvas blur doesn't.
function blurred({ image, x, y, width, height, area }) {
  const pad = 18
  const [left, top, right, bottom] = area
  const newLayer = () => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil((right - left + pad * 2) / 2)
    canvas.height = Math.ceil((bottom - top + pad * 2) / 2)
    return canvas.getContext('2d')
  }
  let from = newLayer()
  let to = newLayer()
  from.drawImage(image, x, y, width, height, pad / 2, pad / 2, (right - left) / 2, (bottom - top) / 2)
  for (const distance of [2, 1]) {
    for (const [dx, dy] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) {
      to.globalCompositeOperation = 'copy'
      to.globalAlpha = 0.5
      to.drawImage(from.canvas, dx * distance, dy * distance)
      to.globalCompositeOperation = 'lighter'
      to.drawImage(from.canvas, -dx * distance, -dy * distance)
      ;[from, to] = [to, from]
    }
  }
  const { canvas } = from
  return {
    image: canvas,
    x: 0,
    y: 0,
    width: canvas.width,
    height: canvas.height,
    area: [left - pad, top - pad, left - pad + canvas.width * 2, top - pad + canvas.height * 2],
  }
}

function spareLeaf(shape, length, color, random) {
  const layer = { veins: 5, weight: 1.6, color }
  const leaf = { x: -length / 2, y: 0, cos: 1, sin: 0, length, ...shape, layer }
  leaf.lines = leafLines(leaf, 0, [], random)
  return leaf
}

// --- Pieces of the logo ---------------------------------------------------------------

function boundsOf(d) {
  const numbers = d.match(/-?[\d.]+/g).map(Number)
  const xs = numbers.filter((_, i) => i % 2 === 0)
  const ys = numbers.filter((_, i) => i % 2 === 1)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

// The tagline is one path. Split it into letters, keeping the hole of an O with its O.
function splitLetters(d) {
  const letters = []
  for (const part of d.match(/M[^M]+/g)) {
    const { left, right } = boundsOf(part)
    const letter = letters.find((other) => left < other.right && right > other.left)
    if (letter) {
      letter.d += part
      letter.left = Math.min(letter.left, left)
      letter.right = Math.max(letter.right, right)
    } else letters.push({ d: part, left, right })
  }
  return letters.map((letter) => letter.d)
}

const LOGO_PIECES = [
  { d: POT_AND_STEM, color: TERRACOTTA },
  ...LEAVES.map(({ d }) => ({ d, color: TERRACOTTA })),
  ...NAME.map((d) => ({ d, color: CREAM })),
  ...splitLetters(TAGLINE).map((d) => ({ d, color: CREAM })),
]

// --- The gust -------------------------------------------------------------------------

export function createWindSweep(canvas, logo, sketched) {
  const context = canvas.getContext('2d')
  const random = seededRandom(23)
  const between = (min, max) => lerp(min, max, random())
  const oneOf = (list) => list[Math.floor(random() * list.length)]

  const box = canvas.getBoundingClientRect()
  const { width, height } = box
  const ratio = canvas.width / width
  const scale = lerp(0.62, 1, clamp01((width - 380) / 900))
  const addPicture = createAlbum(ratio)
  const crest = (y) => wave(y) * lerp(1, 1.7, clamp01(height / width - 0.7)) // deeper on tall screens

  // The edge is square to the wind, so it leans: its top is ahead of its bottom.
  // `edgeAt` is how far along it is: 1 in the top right corner, 0 in the bottom left.
  const span = 1 + (SLOPE * height) / width // what it has to cross, in screen widths
  const start = 1 + RUN_UP / span
  const edgeAt = (t) => start - SPEED * t - GAIN * t * t
  const timeOfEdge = (at) => (Math.sqrt(SPEED * SPEED + 4 * GAIN * Math.max(0, start - at)) - SPEED) / (2 * GAIN)
  const lean = (y) => (SLOPE * (y - 0.5) * height) / width
  const edgeX = (t, y) => 0.5 + (edgeAt(t) - 0.5) * span + lean(y) + crest(y)
  const timeAt = (x, y, lead) => timeOfEdge(0.5 + (x / width - 0.5 - lean(y / height) - crest(y / height) + lead) / span)

  // Turning: around a random axis, sometimes end over end, sometimes like a spinning coin.
  function tumble(slowest, fastest) {
    const angle = random() * Math.PI * 2
    const z = between(-0.55, 0.55)
    const flat = Math.sqrt(1 - z * z)
    return { ax: Math.cos(angle) * flat, ay: Math.sin(angle) * flat, az: z, spin: between(slowest, fastest) }
  }

  // Something that sits still until the gust reaches it.
  function lifted(x, y, lead, speed, growth, fall) {
    return {
      x,
      y,
      lift: timeAt(x, y, lead) + between(0, 0.05),
      speed,
      growth,
      fall,
      sway: between(0.6, 1.4),
      ...tumble(4, 9),
    }
  }

  // --- What flies, from back to front

  // The logo goes almost all at once. Its left side flies a little faster than its right,
  // so the word spreads apart instead of piling up.
  const mark = logo.getBoundingClientRect()
  const logoWidth = Number(VIEW_BOX.split(' ')[2])
  const size = mark.width / logoWidth
  const pieces = LOGO_PIECES.map(({ d, color }) => {
    const { left, right, top, bottom } = boundsOf(d)
    const midX = (left + right) / 2
    const midY = (top + bottom) / 2
    const along = midX / logoWidth
    const x = mark.left - box.left + midX * size
    const y = mark.top - box.top + midY * size
    const speed = lerp(1.6, 1.2, along) + between(-0.04, 0.04)
    return {
      // Mostly thrown upwards
      ...lifted(x, y, LOGO_LEAD, speed, between(0.2, 0.7), between(-0.7, 0)),
      lift: timeAt(
        mark.left - box.left + mark.width * lerp(0.85, along, 0.35),
        mark.top - box.top + mark.height / 2,
        LOGO_LEAD,
      ),
      path: new Path2D(d),
      color,
      size,
      midX,
      midY,
    }
  })

  const leaves = [...sketched].reverse().map((leaf) => {
    const near = clamp01((leaf.length / scale - 32) / 92)
    const x = leaf.x + (leaf.cos * leaf.length) / 2
    const y = leaf.y + (leaf.sin * leaf.length) / 2
    const angle = Math.atan2(leaf.sin, leaf.cos)
    return {
      ...lifted(x, y, LEAD, between(0.95, 1.35) + near * 0.3, between(-0.1, 0.5) + near * 0.6, between(-0.1, 0.4)),
      angle,
      backSize: leaf.length / SPARE_LENGTH,
      backPick: [Math.floor(random() * SPARE_SHAPES), oneOf(BACKS)],
      leaf,
    }
  })

  // Extra leaves that ride the wave and hide the green's edge. `ahead` is from the edge.
  function rider(y, ahead, size, slip, fronts = FRONTS) {
    return {
      rides: true,
      y,
      ahead,
      slip,
      growth: 0,
      fall: between(-0.1, 0.25),
      sway: between(0.6, 1.4),
      angle: random() * Math.PI * 2,
      frontSize: size,
      backSize: size,
      frontPick: [Math.floor(random() * SPARE_SHAPES), oneOf(fronts)],
      backPick: [Math.floor(random() * SPARE_SHAPES), oneOf(BACKS)],
      ...tumble(3, 8),
      turned: random() * 6,
    }
  }
  const spread = (count, make) => Array.from({ length: count }, (_, i) => make((i + random()) / count))
  // They drift down along the edge. Any that leave at the bottom come back in at the top,
  // `margin` beyond the screen, so the wave stays equally full.
  const margin = (230 * scale) / height
  const rows = ((1 + margin * 2) * height) / (SPARE_LENGTH * scale)
  const sized = (min, max) => between(min, max) * scale
  const riders = [
    ...spread(Math.round(rows * 5), (y) => rider(y, between(-0.05, 0.12), sized(0.6, 1), between(-0.1, 0.1))),
    ...spread(Math.round(rows * 5), (y) => rider(y, between(-0.05, 0.05), sized(0.9, 1.5), 0)),
    // Stragglers
    ...spread(Math.round(rows * 2.5), (y) => rider(y, between(0.08, 0.4), sized(0.35, 0.9), between(0, 0.25))),
  ]
  // A few pass right in front of the camera, too close to be sharp.
  const closest = spread(4, (y) => ({
    ...rider(y, between(-0.12, 0.3), sized(1.9, 2.7), between(-0.5, -0.15), BACKS),
    soft: true,
    spin: between(2, 4),
  }))

  // --- Pictures, made a few at a time while the logo is being drawn

  const spares = {}
  const softSpares = {}
  const softKeys = new Set(closest.flatMap((leaf) => [leaf.frontPick.join(''), leaf.backPick.join('')]))
  const shapes = Array.from({ length: SPARE_SHAPES }, () => randomShape(random))
  const jobs = []
  for (const [name, [fill, pencil]] of Object.entries(PAINTS)) {
    shapes.forEach((shape, i) => {
      const key = `${i}${name}`
      jobs.push(() => {
        const leaf = spareLeaf(shape, SPARE_LENGTH, pencil, random)
        const area = boxAround(leaf)
        spares[key] = { ...addPicture(area, (page) => paintLeaf(page, leaf, fill)), area }
        if (softKeys.has(key)) softSpares[key] = blurred(spares[key])
      })
    })
  }
  for (const item of leaves) {
    jobs.push(() => {
      // Whole pixels, so the leaf at rest is as crisp as the sketch it replaces
      const area = boxAround(item.leaf).map((n) => Math.round(n * ratio) / ratio)
      item.picture = addPicture(area, (page) => paintLeaf(page, item.leaf, GREEN))
      item.area = [area[0] - item.x, area[1] - item.y, area[2] - item.x, area[3] - item.y]
    })
  }

  let ready = 0
  function prepare(progress) {
    const target = Math.ceil(clamp01(progress) * jobs.length)
    while (ready < target) jobs[ready++]()
  }

  // --- Drawing

  function drawPicture(picture, [left, top, right, bottom]) {
    const { image, x, y } = picture
    context.drawImage(image, x, y, picture.width, picture.height, left, top, right - left, bottom - top)
  }

  // Where something is and how it's turned, `t` seconds into the gust. False when off screen.
  const now = { x: 0, y: 0, size: 1, a: 1, b: 0, c: 0, d: 1, back: false }
  function locate(item, t) {
    let turn
    let since
    if (item.rides) {
      since = t
      turn = item.turned + item.spin * t
      const carried = ((start - edgeAt(t)) * span * width * ACROSS * SLOPE) / height
      const turns = item.y + carried / (1 + margin * 2) + item.fall * t * 0.5
      const y = (turns - Math.floor(turns)) * (1 + margin * 2) - margin
      now.x = (edgeX(t, y) + item.ahead + item.slip * t) * width
      now.y = (y + 0.035 * item.sway * Math.sin(t * 6 + item.ahead * 14)) * height
    } else {
      since = Math.max(0, t - item.lift)
      const flown = since - CATCH * (1 - Math.exp(-since / CATCH)) // gathers speed
      turn = item.spin * flown
      const distance = item.speed * (SPEED + 2 * GAIN * item.lift) * flown * span * width * ACROSS
      now.x = item.x - distance
      // Lifted by the wave, then carried down
      const rise = -0.11 * item.sway * Math.sin(Math.min(flown * 5, Math.PI * 1.5))
      now.y = item.y + distance * SLOPE + (rise + item.fall * flown * 0.8) * height
    }
    now.size = 1 + item.growth * Math.min(1, since * 1.6)
    if (now.x < -400 || now.x > width + 400 || now.y < -400 || now.y > height + 400) return false

    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    const { ax, ay, az } = item
    now.a = cos + ax * ax * (1 - cos)
    now.b = ax * ay * (1 - cos) + az * sin
    now.c = ax * ay * (1 - cos) - az * sin
    now.d = cos + ay * ay * (1 - cos)
    now.back = cos + az * az * (1 - cos) < 0
    return true
  }

  function place(size) {
    const s = size * ratio
    context.setTransform(now.a * s, now.b * s, now.c * s, now.d * s, now.x * ratio, now.y * ratio)
  }

  function drawLeaf(item, t) {
    if (!locate(item, t)) return
    const spare = (pick) => (item.soft ? softSpares : spares)[pick.join('')]
    if (!now.back && item.picture) {
      place(now.size)
      drawPicture(item.picture, item.area)
      return
    }
    const picture = spare(now.back ? item.backPick : item.frontPick)
    place(now.size * (now.back ? item.backSize : item.frontSize))
    context.rotate(item.angle)
    drawPicture(picture, picture.area)
  }

  function drawPiece(item, t) {
    if (!locate(item, t)) return
    place(now.size * item.size)
    context.translate(-item.midX, -item.midY)
    context.fillStyle = item.color
    context.fill(item.path)
  }

  function drawGreen(t) {
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.fillStyle = GREEN
    context.beginPath()
    context.moveTo(0, 0)
    for (let i = 0; i <= 40; i++) context.lineTo(edgeX(t, i / 40) * width, (height * i) / 40)
    context.lineTo(0, height)
    context.fill()
  }

  function draw(t) {
    prepare(1)
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (edgeAt(t) > -0.2) drawGreen(t)
    for (const leaf of leaves) drawLeaf(leaf, t)
    for (const piece of pieces) drawPiece(piece, t)
    for (const leaf of riders) drawLeaf(leaf, t)
    for (const leaf of closest) drawLeaf(leaf, t)
  }

  return { prepare, draw }
}
