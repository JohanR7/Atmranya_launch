import { basket, blob, ink, leaf, limb, oval, patch, person, readyPot, shoulderOf, slit, sun, turn, turned, zigzag } from './motifs'
import { breeze, rising, settle } from './motion'

// Pickle making, as a village wall painting might tell it: one woman cuts wild mangoes beside
// a full basket while another stirs a small pot over a fire, between a mango tree and a stand
// of bamboo. Pots of finished pickle wait on a table beside her. Everything stands on one
// line, GROUND. Pieces appear in the order listed.
const GROUND = 590

const trunk = [
  blob([
    [22, GROUND, 1], [46, 566], [56, 500], [58, 400], [56, 320], [58, 270, 1],
    [84, 270, 1], [82, 320], [83, 400], [86, 500], [94, 566], [112, GROUND, 1],
  ]),
  limb([[67, 300, 16], [54, 222, 11], [36, 176, 6], [30, 146, 3]]),
  limb([[70, 290, 18], [78, 190, 11], [94, 118, 6], [92, 78, 3]]),
  limb([[74, 300, 16], [98, 228, 11], [146, 186, 7], [192, 172, 3]]),
  ...[[67, 330, 44], [77, 372, 48], [67, 420, 46], [79, 462, 48], [68, 506, 46], [84, 540, 34]].map(([x, y, l]) => slit([x, y], [x, y + l], 3.2)),
].join('')

const foliage = breeze([
  [30, 146, 46, 258, 14],
  [92, 78, 48, 268, 0], [94, 112, 50, 224, 14], [90, 134, 56, 318, -12],
  [84, 170, 46, 346, -20], [134, 194, 62, 290, 8], [172, 177, 54, 304, 10], [192, 172, 50, 352, 10], [168, 180, 38, 58, 20],
])

const mango = (x, y, stem) =>
  [ink([[x, stem, 2], [x + 1, y - 8, 2]]), blob([[0, -10], [8, -3], [8, 7], [0, 13], [-7, 7], [-7, -3]].map(([dx, dy]) => [x + dx, y + dy]))].join('')

// Mangoes swinging on their stems: [x, y, where the stem meets the branch]
const fruit = {
  parts: [[36, 231, 178], [112, 250, 214], [142, 226, 190]].map(([x, y, stem], i) => ({
    at: [x, stem],
    turn: (t) => settle(t) * 3.5 * Math.sin(t * 1.4 - x * 0.012 + i),
    parts: [mango(x, y, stem)],
  })),
}

const harvest = [basket(142, GROUND, 1.05), ...[[126, 549], [142, 547], [158, 549], [134, 537], [150, 537]].map(([x, y]) => oval(x, y, 6.5, 5.5, 20))].join('')

// Sitting on her heels, one knee up
const cutter = [
  person({
    waist: [218, 538], lean: 10, sway: 16, look: 4, bun: -1, skirt: 40, hem: 26,
    arms: [[1, [252, 530], [286, 534]], [1, [268, 514], [294, 504]]],
    legs: [[0.8, [262, 556], [254, 587], [272, 588]], [0.15, [222, 587], [238, 588]]],
  }),
  limb([[291, 496, 3], [302, 526, 6], [306, 543, 1]]), // the knife
].join('')

const board = [
  patch([[288, 553], [342, 553], [342, 560], [288, 560]]),
  ink([[300, 563, 5], [295, GROUND - 1, 5]]),
  ink([[330, 563, 5], [335, GROUND - 1, 5]]),
  blob([[313, 549, 1], [315, 541], [324, 538], [333, 542], [335, 549, 1]]),
].join('')

const POT = 390 // the middle of the cooking pot

// Flames that flicker between two stones: [x, height, angle, width]
const FLAMES = [[POT, 33, 270, 11], [POT - 9, 23, 256, 8], [POT + 9, 23, 284, 8]]
const fire = {
  parts: [
    oval(POT - 31, 581, 10, 8.5),
    oval(POT + 31, 581, 10, 8.5),
    {
      path: (t) =>
        FLAMES.map(([x, height, angle, width], i) => {
          const flicker = settle(t) * (0.1 * Math.sin(t * 7 + i * 2.1) + 0.07 * Math.sin(t * 11.3 + i * 4))
          return leaf(x, GROUND, height * (1 + flicker), angle + settle(t) * 5 * Math.sin(t * 3.1 + i * 1.7), width * (1 - flicker * 0.5))
        }).join(''),
    },
  ],
}

const cookingPot = [
  turned(POT, [[9, 552, 1], [25, 543], [30, 528], [23, 512, 1]]),
  turned(POT, [[26, 502, 1], [28, 505], [26, 508, 1]]),
  zigzag(POT, 530, 22, 1.2),
].join('')

const steam = rising([
  { line: [[377, 492, 1.5], [368, 474, 4], [378, 454, 4.5], [370, 436, 4], [376, 420, 1]], half: 19, bend: 474, by: 3.2 },
  { line: [[390, 489, 1.5], [383, 468, 4], [393, 446, 4.5], [384, 424, 4], [392, 404, 1]], half: 22, bend: 468, by: 3 },
])

// The cook's body stays still while her arms follow the ladle round the pot
const COOK = { waist: [478, 506], lean: -5 }
const IN_POT = [398, 522] // where the ladle turns
const stirring = (t) => settle(t) * 5 * Math.sin(t * 1.25)
const cook = {
  parts: [
    person({ ...COOK, sway: 3, look: -3, bun: 1, skirt: 64, hem: 27, legs: [[0.3, [460, 587], [444, 588]], [0.7, [492, 587], [476, 588]]] }),
    { at: IN_POT, turn: stirring, parts: [ink([[426, 426, 4.5], [401, 497, 4.5]])] },
    {
      path: (t) =>
        [[[436, 470], [420, 447]], [[443, 490], [412, 467]]].map(([elbow, hand]) => {
          const held = turn(IN_POT, [hand[0] - IN_POT[0], hand[1] - IN_POT[1]], stirring(t))
          const follow = [elbow[0] + (held[0] - hand[0]) * 0.45, elbow[1] + (held[1] - hand[1]) * 0.45]
          return limb([[...shoulderOf(COOK, 0), 4], [...follow, 5, 1], [...held, 3.5]])
        }).join(''),
    },
  ],
}

// Finished pickle, on a table and under it
const ready = [
  patch([[508, 541], [591, 541], [591, 547], [508, 547]]),
  ink([[513, 548, 5], [511, GROUND - 1, 5]]),
  ink([[586, 548, 5], [588, GROUND - 1, 5]]),
  ...[[532.5, GROUND], [566.5, GROUND], [532.5, 539], [566.5, 539]].map(([x, y]) => readyPot(x, y, 0.64)),
].join('')

const bamboo = {
  parts: [
  ...[[607, 11, 190, -8], [629, 9, 262, 4]].flatMap(([x, width, top, lean]) => {
    const joints = Math.round((GROUND - top) / 57)
    const tall = (GROUND - top) / joints
    return Array.from({ length: joints }, (_, i) => {
      const low = GROUND - i * tall
      const high = low - tall + 4
      const at = (y) => x + (lean * (GROUND - y)) / (GROUND - top)
      const w = width * (1 - (0.35 * i) / joints)
      return ink([[at(low), low, w + 1.5], [at((low + high) / 2), (low + high) / 2, w - 1.5], [at(high), high, w + 1.5]])
    })
  }),
  // leaves stirring where they meet the stem
  ...[[599, 184, 34, 255], [601, 184, 34, 292], [595, 190, 30, 215], [607, 190, 28, 330], [633, 256, 32, 262], [634, 252, 26, 292],
    [595, 246, 32, 208], [593, 254, 26, 172], [597, 360, 32, 208], [595, 367, 26, 172]].map(([x, y, l, a], i) => ({
      at: [x, y],
      turn: (t) => settle(t) * (3 * Math.sin(t * 1.3 - x * 0.012 + i * 0.8) + 1.5 * Math.sin(t * 2.3 + i * 1.9)),
      parts: [leaf(x, y, l, a, l * 0.24)],
    })),
  ],
}

export const pickleArt = {
  viewBox: '0 0 650 594',
  pieces: [sun(404, 88, 68), trunk, foliage, fruit, harvest, cutter, board, fire, cookingPot, cook, steam, ready, bamboo],
}
