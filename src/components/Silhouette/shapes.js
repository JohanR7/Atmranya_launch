// Shapes for pictures made in one dark colour. Each returns path data, always wound the
// same way round, so shapes joined into one path merge where they overlap. Only `slit` runs
// the other way, which cuts a hole through the single shape under it.

const round = (v) => Math.round(v * 10) / 10
const unit = ([ax, ay], [bx, by]) => {
  const length = Math.hypot(bx - ax, by - ay) || 1
  return { x: (bx - ax) / length, y: (by - ay) / length, length }
}

// A closed outline through `points`, curved everywhere except at corners: [x, y, 1].
export function blob(points, isHole = false) {
  const area = points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]
    return sum + x * ny - nx * y
  }, 0)
  const p = area < 0 === !isHole ? [...points].reverse() : points
  const n = p.length
  const at = (i) => p[(i + n) % n]

  // The way the outline runs through a smooth point: mostly along its shorter side
  const through = (i) => {
    const a = unit(at(i - 1), at(i))
    const b = unit(at(i), at(i + 1))
    return Math.atan2(a.y * b.length + b.y * a.length, a.x * b.length + b.x * a.length)
  }

  let d = `M${round(p[0][0])} ${round(p[0][1])}`
  for (let i = 0; i < n; i++) {
    const a = at(i)
    const b = at(i + 1)
    const side = unit(a, b)
    const straight = Math.atan2(side.y, side.x)
    const lean = (angle) => Math.atan2(Math.sin(angle - straight), Math.cos(angle - straight))
    // A corner leans half as much as the far end does, so the side still bows a little
    let out = a[2] ? null : lean(through(i))
    let into = b[2] ? null : lean(through(i + 1))
    out ??= into === null ? 0 : -into / 2
    into ??= -out / (a[2] ? 1 : 2)
    const reach = Math.min(0.6, 2 / (3 * (1 + Math.cos((out - into) / 2)))) * side.length
    d += `C${[
      a[0] + Math.cos(straight + out) * reach,
      a[1] + Math.sin(straight + out) * reach,
      b[0] - Math.cos(straight + into) * reach,
      b[1] - Math.sin(straight + into) * reach,
      b[0],
      b[1],
    ].map(round).join(' ')}`
  }
  return d + 'Z'
}

// An arm, a leg, a branch: a line with a thickness at every point, [x, y, width].
// A fourth value of 1 bends it sharply there, like an elbow.
export function limb(points) {
  const left = []
  const right = []
  const last = points.length - 1
  points.forEach(([x, y, width, sharp], i) => {
    const a = unit(points[Math.max(0, i - 1)], points[i || 1])
    const b = i === last ? a : unit(points[i], points[i + 1])
    const along = Math.atan2(a.y + b.y, a.x + b.x)
    const bend = Math.max(0.6, Math.cos(along - Math.atan2(b.y, b.x))) // keeps its thickness round a bend
    const nx = (-Math.sin(along) * width) / 2 / bend
    const ny = (Math.cos(along) * width) / 2 / bend
    const corner = sharp || i === 0 || i === last ? 1 : 0
    left.push([x + nx, y + ny, corner])
    right.push([x - nx, y - ny, corner])
  })
  return blob([...left, ...right.reverse()])
}

// The small unevenness of a hand: between -1 and 1, the same every time for the same place
const hand = (x, y) => 0.6 * Math.sin(x * 0.31 + y * 0.17) + 0.4 * Math.sin(x * 0.13 - y * 0.43 + 2)

// Points every few units along straight sides, so that an edge has somewhere to waver
function along(points, closed, step = 9) {
  const out = []
  points.forEach((a, i) => {
    const b = points[i + 1] ?? (closed ? points[0] : null)
    if (!b) return out.push([...a.slice(0, 3), 1])
    const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < count; k++) {
      out.push([0, 1, 2].map((j) => a[j] + ((b[j] - a[j]) * k) / count).concat(k === 0 ? 1 : 0))
    }
  })
  return out
}

// A brush line with sharp bends, [x, y, width], whose thickness wavers a little
export function ink(points) {
  return limb(along(points).map(([x, y, width, bend]) => [x, y, width * (1 + 0.16 * hand(x, y)), bend]))
}

// A straight-sided shape with slightly wavering edges
export function patch(points) {
  return blob(
    along(points.map(([x, y]) => [x, y, 0]), true).map(([x, y, , corner]) =>
      corner ? [x, y, 1] : [x + 0.7 * hand(x, y), y + 0.7 * hand(y, x), 0],
    ),
  )
}

// A thin cut from one point to another, widest in the middle
export function slit([ax, ay], [bx, by], width = 3) {
  const length = Math.hypot(bx - ax, by - ay) || 1
  const nx = ((by - ay) / length) * (width / 2)
  const ny = (-(bx - ax) / length) * (width / 2)
  const mid = [(ax + bx) / 2, (ay + by) / 2]
  return blob([[ax, ay, 1], [mid[0] + nx, mid[1] + ny], [bx, by, 1], [mid[0] - nx, mid[1] - ny]], true)
}

// A hole with straight sides
export const hole = (points) => blob(points.map(([x, y]) => [x, y, 1]), true)

export function oval(cx, cy, rx, ry = rx, turn = 0) {
  const t = (turn * Math.PI) / 180
  return blob(
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4
      const x = rx * Math.cos(a)
      const y = ry * Math.sin(a)
      return [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]
    }),
  )
}

// An almond leaf growing from (x, y) at `angle` degrees: 0 = right, 90 = down
export function leaf(x, y, length, angle, width = length * 0.42) {
  const t = (angle * Math.PI) / 180
  const point = (along, across) =>
    [x + along * Math.cos(t) - across * Math.sin(t), y + along * Math.sin(t) + across * Math.cos(t)].map(round).join(' ')
  const side = (sign, from, to) => `C${point(length * from, sign * width * 0.66)} ${point(length * to, sign * width * 0.66)} `
  return `M${point(0, 0)}${side(-1, 0.18, 0.6)}${point(length, 0)}${side(1, 0.6, 0.18)}${point(0, 0)}Z`
}

// A shape mirrored left and right of x = `cx`, from its right-hand side: [half width, y, corner]
export function turned(cx, side) {
  return blob([
    ...side.map(([w, y, corner]) => [cx + w, y, corner]),
    ...[...side].reverse().map(([w, y, corner]) => [cx - w, y, corner]),
  ])
}
