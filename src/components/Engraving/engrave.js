import { seededRandom } from '../../lib/random'

// A "pen" for line drawings in the style of rock engravings: every stroke wobbles a little,
// like a line cut by hand, and comes out the same every time for a given seed.
//
//   const pen = createPen(7)
//   pen.line([[0, 0], [100, 20]])  open stroke through the points
//   pen.shape([[...], ...])        closed stroke
//   pen.circle(cx, cy, r)          pen.ellipse(cx, cy, rx, ry, turn)
//   pen.arc(cx, cy, rx, ry, from, to)   angles in degrees, 0 = right, 90 = down
//   pen.leaf(x, y, length, angle, width)  almond shape growing from (x, y)
// Each returns { d, w }: path data and stroke width. Pass { w } as the last argument
// to change the width of one stroke.

const STEP = 9 // distance between wobble points, in drawing units

export function createPen(seed, { wobble = 1.1, width = 3 } = {}) {
  const random = seededRandom(seed)

  function stroke(points, closed, options = {}) {
    const dense = densify(points, closed)
    const total = dense.at(-1).s
    const wave1 = 16 + random() * 14
    const wave2 = 6 + random() * 4
    const phase1 = random() * 6.28
    const phase2 = random() * 6.28
    const amount = (options.wobble ?? wobble) * (0.7 + random() * 0.6)

    const moved = dense.map((p, i) => {
      const prev = dense[Math.max(0, i - 1)]
      const next = dense[Math.min(dense.length - 1, i + 1)]
      const dx = next.x - prev.x
      const dy = next.y - prev.y
      const len = Math.hypot(dx, dy) || 1
      // closed shapes calm down where the line meets itself, so the join does not show
      const fade = closed ? Math.sin((Math.PI * p.s) / total) : 1
      const off = amount * fade * (0.65 * Math.sin(p.s / wave1 + phase1) + 0.35 * Math.sin(p.s / wave2 + phase2))
      return [p.x - (dy / len) * off, p.y + (dx / len) * off]
    })
    return { d: smoothPath(moved, closed), w: options.w ?? width }
  }

  const last = (args) => (typeof args.at(-1) === 'object' && !Array.isArray(args.at(-1)) ? args.at(-1) : {})

  return {
    line: (points, options) => stroke(points, false, options),
    shape: (points, options) => stroke(points, true, options),
    circle: (cx, cy, r, ...rest) => stroke(ellipsePoints(cx, cy, r, r, 0, random() * 360), true, last(rest)),
    ellipse: (cx, cy, rx, ry, turn = 0, ...rest) => stroke(ellipsePoints(cx, cy, rx, ry, turn, 0), true, last(rest)),
    arc: (cx, cy, rx, ry, from, to, ...rest) => stroke(arcPoints(cx, cy, rx, ry, from, to), false, last(rest)),
    leaf: (x, y, length, angle, width = length * 0.36, ...rest) => stroke(leafPoints(x, y, length, angle, width), true, last(rest)),
  }
}

function densify(points, closed) {
  const path = closed ? [...points, points[0]] : points
  const out = []
  let s = 0
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, y0] = path[i]
    const [x1, y1] = path[i + 1]
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(1, Math.ceil(len / STEP))
    for (let k = 0; k < n; k++) {
      out.push({ x: x0 + ((x1 - x0) * k) / n, y: y0 + ((y1 - y0) * k) / n, s: s + (len * k) / n })
    }
    s += len
  }
  const [x, y] = path.at(-1)
  out.push({ x, y, s })
  return out
}

// Catmull-Rom spline through the points, written as cubic Béziers
function smoothPath(points, closed) {
  const p = closed ? points.slice(0, -1) : points
  const n = p.length
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  const r = (v) => Math.round(v * 10) / 10
  let d = `M${r(p[0][0])} ${r(p[0][1])}`
  const segments = closed ? n : n - 1
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`
  }
  return closed ? d + 'Z' : d
}

function ellipsePoints(cx, cy, rx, ry, turn, start) {
  const n = Math.max(12, Math.round((Math.PI * (rx + ry)) / STEP))
  const t = (turn * Math.PI) / 180
  return Array.from({ length: n }, (_, i) => {
    const a = ((start + (360 * i) / n) * Math.PI) / 180
    const x = rx * Math.cos(a)
    const y = ry * Math.sin(a)
    return [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]
  })
}

function arcPoints(cx, cy, rx, ry, from, to) {
  const n = Math.max(4, Math.round(((Math.abs(to - from) / 360) * Math.PI * (rx + ry)) / STEP))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}

function leafPoints(x, y, length, angle, width) {
  const a = (angle * Math.PI) / 180
  const along = [Math.cos(a), Math.sin(a)]
  const across = [-along[1], along[0]]
  const n = 6
  const side = (sign) =>
    Array.from({ length: n - 1 }, (_, i) => {
      const t = (i + 1) / n
      const bulge = Math.sin(Math.PI * t) * (width / 2) * sign
      return [x + along[0] * length * t + across[0] * bulge, y + along[1] * length * t + across[1] * bulge]
    })
  const tip = [x + along[0] * length, y + along[1] * length]
  return [[x, y], ...side(1), tip, ...side(-1).reverse()]
}
