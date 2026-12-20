import { blob, hole, ink, leaf, limb, oval, patch, slit, turned } from '../../components/Silhouette/shapes'

// Pieces shared by the honey and pickle pictures. People, trees and weaving follow the village
// wall paintings of the Western Ghats: bodies of two triangles, thin limbs, heads that float.

const turn = ([x, y], [dx, dy], degrees) => {
  const t = (degrees * Math.PI) / 180
  return [x + dx * Math.cos(t) - dy * Math.sin(t), y + dx * Math.sin(t) + dy * Math.cos(t)]
}
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Where an arm starts, `t` of the way along the shoulders of a person described as below
export function shoulderOf({ waist, lean = 0, torso = 50, shoulder = 22 }, t) {
  const ends = [-shoulder, shoulder].map((dx) => turn(waist, [dx, -torso], lean))
  return between(between(...ends, 0.1 + 0.8 * t), waist, 0.09)
}

// A person, built up from the waist. `lean` and `sway` turn the two triangles, in degrees.
// Each of `arms` and `legs` is how far along the shoulders or the hem it starts, from 0 on the
// left to 1 on the right, then its other points.
export function person({ waist, lean = 0, sway = 0, torso = 50, shoulder = 22, skirt = 44, hem = 22, look = 0, bun = 0, arms = [], legs = [] }) {
  const at = (dx, dy) => turn(waist, [dx, dy], lean)
  const below = (dx, dy) => turn(waist, [dx, dy], sway)
  const shoulders = [at(-shoulder, -torso), at(shoulder, -torso)]
  const hems = [below(-hem, skirt), below(hem, skirt)]
  const [hx, hy] = at(look, -torso - 17)
  return [
    blob([[-9, -3], [-6, -11], [2, -13], [9, -8], [9, 2], [4, 10], [-3, 11], [-8, 5]].map(([dx, dy]) => [...turn([hx, hy], [dx, dy], lean), 0])),
    bun ? oval(...turn([hx, hy], [bun * 13, -8], lean), 5.5, 4.5, 30 * bun) : '',
    patch([...shoulders, at(3.5, 0), at(-3.5, 0)]),
    patch([below(-3.5, -3), below(3.5, -3), hems[1], hems[0]]),
    // light through the cloth
    ...[0.2, 0.37, 0.54].map((t) => slit(between(at(0, 0), between(...shoulders, t), 0.5), between(at(0, 0), between(...shoulders, t), 0.9), 2.8)),
    ...[0.14, 0.32, 0.5, 0.68, 0.86].map((t) => slit(between(waist, between(...hems, t), 0.42), between(waist, between(...hems, t), 0.91), 3.4)),
    ...arms.map(([t, ...points]) => ink([[...shoulderOf({ waist, lean, torso, shoulder }, t), 4], ...points.map((p, k) => [...p, k === points.length - 1 ? 3.5 : 5])])),
    ...legs.map(([t, ...points]) => ink([[...between(between(...hems, t), waist, 0.05), 5.5], ...points.map((p, k) => [...p, k === points.length - 1 ? 4 : 5.5])])),
  ].join('')
}

// A twig with pairs of small leaves, growing from (x, y) at `angle`, curving by `bend` degrees
export function spray(x, y, length, angle, bend = 0, size = 13) {
  const steps = Math.max(3, Math.round(length / 11))
  const parts = []
  const line = [[x, y, 3.6]]
  let at = [x, y]
  for (let i = 1; i <= steps; i++) {
    const heading = angle + (bend * i) / steps
    at = turn(at, [length / steps, 0], heading)
    line.push([...at, 3.6 - (2.2 * i) / steps])
    if (i === steps) parts.push(leaf(...turn(at, [2.5, 0], heading), size * 0.9, heading, size * 0.42))
    else if (i > 1 || steps < 5) {
      const s = size * (1.05 - (0.35 * i) / steps)
      for (const side of [-1, 1]) parts.push(leaf(...turn(at, [side > 0 ? 3 : 0, side * 3.4], heading), s, heading + side * 46, s * 0.44))
    }
  }
  return limb(line) + parts.join('')
}

// A spiral sun with thin loose rays
export function sun(cx, cy, r) {
  const steps = 34
  const spiral = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const a = t * 2.1 * Math.PI * 2 + 0.6
    const reach = r * (0.08 + 0.5 * t)
    return [cx + reach * Math.cos(a), cy + reach * Math.sin(a), r * (0.01 + 0.085 * Math.min(1, t / 0.12, (1 - t) / 0.2))]
  })
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i * 20 + 4) * (Math.PI / 180)
    const out = i % 2 ? 0.92 : 1.04
    return limb([[cx + r * 0.72 * Math.cos(a), cy + r * 0.72 * Math.sin(a), 7], [cx + r * out * Math.cos(a), cy + r * out * Math.sin(a), 1.5]])
  })
  return [limb(spiral), ...rays].join('')
}

// A band of triangles cut round a pot or basket
export const zigzag = (x, y, half, s) =>
  Array.from({ length: 5 }, (_, i) => {
    const left = x + half * (-1 + (i * 2) / 5)
    const w = (half * 2) / 5
    return hole([[left + w * 0.12, y + 3.5 * s], [left + w / 2, y - 3.5 * s], [left + w * 0.88, y + 3.5 * s]])
  }).join('')

// Clay pot with a painted band, and a rim that floats free. `y` is the ground.
export function pot(x, y, s = 1) {
  return [
    turned(x, [[9, 0, 1], [20, -11], [22.5, -24], [14, -38, 1]].map(([w, up, c]) => [w * s, y + up * s, c])),
    turned(x, [[16, -42.5, 1], [18, -45.5], [16, -48.5, 1]].map(([w, up, c]) => [w * s, y + up * s, c])),
    zigzag(x, y - 22 * s, 17 * s, s),
  ].join('')
}

// A small pot of finished pickle, with a cloth tied over its mouth
export function readyPot(x, y, s = 1) {
  return [
    turned(x, [[9, 0, 1], [20, -11], [22.5, -24], [14, -38, 1]].map(([w, up, c]) => [w * s, y + up * s, c])),
    zigzag(x, y - 22 * s, 17 * s, s),
    turned(x, [[20, -42, 1], [13, -48.5, 1]].map(([w, up, c]) => [w * s, y + up * s, c])),
    turned(x, [[13.5, -52, 1], [9.5, -57.5]].map(([w, up, c]) => [w * s, y + up * s, c])),
  ].join('')
}

// A woven net of diamond holes, for y from `top` to `bottom`, between the two sides that
// `edges(y)` gives. Its rows start from `x`.
export function weave(x, top, bottom, edges, size = 9) {
  const cells = []
  for (let row = 0, y = top + size * 0.75; y < bottom - size * 0.5; row++, y += size * 0.62) {
    for (let k = -8; k <= 8; k++) {
      const cx = x + (k + (row % 2 ? 0.5 : 0)) * size
      const rows = [edges(y - size * 0.4), edges(y + size * 0.4)]
      if (rows.some(([left, right]) => cx < left + size * 0.62 || cx > right - size * 0.62)) continue
      const w = size * 0.32
      const h = size * 0.4
      cells.push(hole([[cx, y - h], [cx + w, y], [cx, y + h], [cx - w, y]]))
    }
  }
  return cells.join('')
}

// Basket with a free rim and the triangles of the pots
export function basket(x, y, s = 1) {
  return [
    patch([[x - 25 * s, y - 22 * s], [x + 25 * s, y - 22 * s], [x + 15 * s, y], [x - 15 * s, y]]),
    turned(x, [[27, -26, 1], [28.5, -28.5], [27, -31, 1]].map(([w, up, c]) => [w * s, y + up * s, c])),
    zigzag(x, y - 12 * s, 17 * s, s),
  ].join('')
}

// A bee flying towards `angle`: a slim body and two small round wings
export function bee(x, y, angle = 0, s = 1) {
  return [
    oval(x, y, 6.5 * s, 3 * s, angle),
    oval(...turn([x, y], [2.2 * s, -6.2 * s], angle), 3 * s, 2.1 * s, angle - 65),
    oval(...turn([x, y], [-2.8 * s, -5.8 * s], angle), 2.6 * s, 1.8 * s, angle - 115),
  ].join('')
}

export { blob, hole, ink, leaf, limb, oval, patch, slit, turn, turned }
