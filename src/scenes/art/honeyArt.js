import { basket, bee, blob, hole, ink, limb, oval, person, pot, slit, sun, weave } from './motifs'
import { breeze, ease, rising, settle } from './motion'

// Honey gathering, as a village wall painting might tell it: a gatherer climbs a forest tree
// on pegs with smoke for the wild hive, a basket of comb comes down on a rope to a helper,
// and a woman carries the honey home. Everything stands on one line, GROUND. Pieces appear
// in the order listed.
const GROUND = 650

const trunk = [
  blob([
    [232, GROUND, 1], [254, 622], [263, 540], [264, 420], [261, 320], [262, 270, 1],
    [292, 270, 1], [291, 330], [293, 430], [297, 540], [306, 622], [330, GROUND, 1],
  ]),
  limb([[272, 300, 18], [254, 226, 15], [214, 178, 9], [160, 154, 3]]),
  limb([[277, 290, 22], [280, 190, 14], [272, 110, 7], [276, 66, 3]]),
  limb([[282, 300, 18], [306, 224, 16], [380, 168, 10], [474, 146, 7], [566, 122, 3]]),
  limb([[279, 180, 8], [308, 128, 5], [322, 92, 3]]),
  ...[[272, 360, 44], [284, 396, 50], [273, 440, 46], [286, 486, 50], [275, 528, 52], [288, 580, 40], [270, 606, 30]].map(([x, y, l]) => slit([x, y], [x + 1, y + l], 3.2)),
].join('')

const foliage = breeze([
  [160, 154, 50, 190, -10], [186, 164, 50, 236, 14], [204, 172, 44, 130, -20], [224, 188, 56, 262, 10],
  [276, 66, 44, 276, 0], [273, 108, 52, 222, 18], [276, 134, 34, 322, -10],
  [322, 92, 56, 296, 8], [314, 114, 44, 0, -10],
  [352, 186, 62, 288, 10], [400, 162, 60, 300, -14], [446, 152, 56, 278, 12], [492, 142, 58, 304, -12], [540, 130, 46, 268, 10],
  [566, 122, 54, 338, 16], [552, 126, 40, 48, 20],
])

// The wild hive: a wide, lopsided comb hanging along the branch, woven like a net of cells.
// Each side runs from the branch down to the lowest point.
const HIVE_LEFT = [[418, 170], [411, 186], [415, 207], [428, 224], [445, 231], [462, 242]]
const HIVE_RIGHT = [[486, 157], [493, 172], [497, 197], [491, 221], [478, 238], [462, 242]]
const sideAt = (side, y) => {
  const i = side.findIndex((point) => point[1] >= y)
  if (i < 1) return side.at(i)[0]
  const [[ax, ay], [bx, by]] = [side[i - 1], side[i]]
  return ax + ((bx - ax) * (y - ay)) / (by - ay)
}
const hive = [
  blob([...HIVE_LEFT, ...HIVE_RIGHT.slice(0, -1).reverse()].map(([x, y], i, all) => [x, y, i === 0 || i === all.length - 1 ? 1 : 0])),
  weave(455, 165, 239, (y) => [sideAt(HIVE_LEFT, y), sideAt(HIVE_RIGHT, y)], 12),
].join('')

// Each bee drifts in its own small, uneven loop, leaning a little as it goes
const bees = {
  parts: [[560, 190, -15], [588, 224, 20], [562, 262, -25], [506, 280, -35], [372, 226, -15]].map(([x, y, angle], i) => {
    const pace = 0.8 + 0.09 * ((i * 2) % 5)
    const start = i * 1.9
    return {
      at: [x, y],
      turn: (t) => settle(t) * 7 * Math.sin(t * pace * 1.3 + start),
      shift: (t) => [
        settle(t) * (4.5 * Math.sin(t * pace + start) + 1.5 * Math.sin(t * pace * 2.3 + start * 2)),
        settle(t) * (3 * Math.cos(t * pace * 1.4 + start) + 1.2 * Math.sin(t * pace * 2.9 + start)),
      ],
      parts: [bee(x, y, angle, 1.15)],
    }
  }),
}

const pegs = [470, 516, 562, 608].map((y) => ink([[304, y + 2, 5], [340, y - 2, 4.5]])).join('')

const climber = [
  person({
    waist: [358, 376], lean: 6, sway: 12, look: 3, skirt: 42,
    arms: [[0, [322, 350], [291, 316]], [1, [410, 352], [418, 314]]],
    legs: [[0.25, [322, 438], [334, 460], [314, 461]], [0.75, [374, 462], [352, 506], [332, 507]]],
  }),
  ...[409, 418, 427].map((x) => limb([[418, 318, 3], [x, 293, 5.5]])), // the smoking bundle
].join('')

const smoke = rising([
  { line: [[416, 287, 1.5], [406, 270, 4], [414, 250, 4.5], [402, 230, 4], [408, 212, 1]], half: 20, bend: 270, by: 3.6 },
  { line: [[406, 290, 1], [393, 276, 3.5], [398, 260, 3.5], [390, 246, 1]], half: 16, bend: 276, by: 3.2 },
  { line: [[429, 289, 1], [420, 276, 3.5], [427, 262, 3.5], [423, 249, 1]], half: 14, bend: 276, by: 2.4 },
])

// A small broken bit of comb around (x, y), turned by `angle`, with diamond cells like the hive's
const BIT = [[-8, 4.5, 1], [-8.5, -2], [-4, -6.5, 1], [2, -5.5], [7.5, -6, 1], [8.5, 1], [5, 6, 1], [-2, 5.5]]
const BIT_CELLS = [[-3, -2.5], [2.8, -2.5], [-5.7, 1.1], [-0.1, 1.1], [5.5, 1.1]]
const bit = (x, y, angle) => {
  const t = (angle * Math.PI) / 180
  const at = ([dx, dy, corner]) => [x + dx * Math.cos(t) - dy * Math.sin(t), y + dx * Math.sin(t) + dy * Math.cos(t), corner]
  const cell = ([dx, dy]) => hole([at([dx, dy - 2.5]), at([dx + 2, dy]), at([dx, dy + 2.5]), at([dx - 2, dy])])
  return blob(BIT.map(at)) + BIT_CELLS.map(cell).join('')
}

// Honey running from the basket now and then: a thread stretches, lets go of a droplet and
// draws back within FLOW seconds, then rests until its next turn
const FLOW = 4.4
const THREADS = [
  { x: 527, length: 13, every: 11, wait: 1.5 },
  { x: 538, length: 8, every: 15, wait: 7 },
]
const BASKET_BOTTOM = 435.5
const FALL_END = 474 // above the helper's head
const honey = {
  path: (t) =>
    THREADS.map(({ x, length, every, wait }) => {
      if (t < wait) return ''
      const p = ((t - wait) % every) / FLOW
      if (p > 1) return ''
      const long = length * (p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.4))
      const end = BASKET_BOTTOM + long
      const parts = []
      if (long > 0.6) {
        const bead = p < 0.55 ? 0.7 + 0.9 * (p / 0.55) : 0.7
        parts.push(limb([[x, BASKET_BOTTOM - 1, 2.4], [x, BASKET_BOTTOM + long * 0.45, 0.9], [x, end, 0.8]]), oval(x, end, bead, bead * 1.3))
      }
      const fall = (p - 0.55) / 0.2
      if (fall > 0 && fall < 1) {
        const y = BASKET_BOTTOM + length + (FALL_END - BASKET_BOTTOM - length) * fall * fall
        const size = Math.min(1, (1 - fall) / 0.3)
        parts.push(blob([[x, y - 3.4 * size, 1], [x + 1.6 * size, y + 0.4 * size], [x, y + 2 * size], [x - 1.6 * size, y + 0.4 * size]]))
      }
      return parts.join('')
    }).join(''),
}

// A basket of comb on its rope, swinging very slightly from the branch
const basketOfComb = [
  ink([[532, 136, 2.6], [532, 360, 2.6]]),
  limb([[506, 405, 3], [503.5, 387, 3], [514, 367.5, 3], [532, 360, 3], [550, 367.5, 3], [560.5, 387, 3], [558, 405, 3]]),
  basket(532, 436, 1),
  bit(520.4, 402.5, 4),
  bit(543.6, 402.5, -5),
].join('')
const load = {
  at: [532, 136],
  turn: (t) => settle(t) * (0.55 * Math.sin(t * 0.95) + 0.2 * Math.sin(t * 1.63)),
  parts: [basketOfComb, honey],
}

const helper = person({
  waist: [532, 560], look: -2,
  arms: [[0, [486, 484], [514, 443]], [1, [578, 484], [550, 443]]],
  legs: [[0.28, [516, 628], [513, 647], [499, 648]], [0.72, [546, 628], [549, 647], [563, 648]]],
})

const carrier = [
  pot(98, 470, 1.1),
  person({
    waist: [100, 554], lean: -3, sway: 3, look: -1, bun: 1, skirt: 66, hem: 27,
    arms: [[0, [50, 470], [70, 444]], [1, [144, 530], [130, 562]]],
    legs: [[0.3, [83, 647], [68, 648]], [0.7, [112, 634], [118, 647], [104, 648]]],
  }),
].join('')

export const honeyArt = {
  viewBox: '0 0 640 654',
  pieces: [sun(72, 76, 66), trunk, pegs, foliage, hive, climber, smoke, bees, load, helper, pot(608, GROUND, 1), carrier, pot(182, GROUND, 1.05)],
  hanging: [hive, load],
}
