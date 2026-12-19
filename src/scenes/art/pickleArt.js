import { createPen } from '../../components/Engraving/engrave'
import { basket, bird, frame, grass, head, PANEL, pot, sun } from './motifs'

// Pickle making in a forest village, drawn like an old rock engraving: wild mangoes from
// the tree, a woman cutting them, another stirring the big pot over the fire, jars filled
// beside the bamboo. Strokes are listed in the order they are drawn.
const pen = createPen(23)

// A woman in a long dress: head with a bun, dress, arms given by the caller
function woman(x, headY, hem, { facing = 1, seated = false } = {}) {
  const neck = headY + 13
  const strokes = [
    ...head(pen, x, headY, 11, false),
    pen.circle(x - 13 * facing, headY - 5, 5, { w: 2.2 }),
    pen.shape([[x - 7, neck], [x + 7, neck], [x + 20, hem], [x - 20, hem]]),
    pen.line([[x - 9, neck + 22], [x + 9, neck + 22]], { w: 1.8 }),
  ]
  if (seated) strokes.push(pen.ellipse(x + 4 * facing, hem + 8, 32, 9, 0))
  return strokes
}

function mango(x, y, turn = 0) {
  return [pen.ellipse(x, y, 7, 10, turn, { w: 2.2 }), pen.line([[x, y - 10], [x + 1, y - 17]], { w: 1.6 })]
}

const strokes = [
  ...frame(pen, 'diamond'),
  ...sun(pen, 488, 112),
  ...bird(pen, 250, 150, 13),
  ...bird(pen, 292, 128, 10),
  ...bird(pen, 316, 168, 9),

  // the wild mango tree
  pen.line([[60, 652], [66, 470], [70, 340]], { w: 3.6 }),
  pen.line([[96, 652], [90, 470], [86, 340]], { w: 3.6 }),
  pen.line([[60, 650], [46, 662]]),
  pen.line([[96, 650], [110, 662]]),
  pen.line([[74, 352], [50, 300], [36, 252]], { w: 3.2 }),
  pen.line([[82, 348], [112, 296], [150, 254]], { w: 3.2 }),
  pen.line([[78, 340], [80, 280], [84, 214]], { w: 3 }),
  ...[
    [36, 252, 30, 230], [40, 278, 28, 160], [52, 300, 26, 200], [84, 214, 30, 260],
    [82, 240, 28, 320], [80, 262, 26, 200], [150, 254, 30, 310], [130, 272, 28, 20],
    [112, 296, 28, 330], [64, 228, 26, 250], [106, 226, 26, 300],
  ].map(([x, y, length, angle]) => pen.leaf(x, y, length, angle, length * 0.38, { w: 2.2 })),
  ...mango(44, 318, 8),
  ...mango(124, 306, -6),
  ...mango(98, 262, 4),
  ...mango(142, 284, -10),

  // a basket of mangoes, and a woman cutting them on a board
  ...basket(pen, 146, 612, 44, 26),
  ...mango(134, 600, -15),
  ...mango(150, 596, 5),
  ...mango(163, 602, 20),
  ...woman(214, 540, 604, { seated: true }),
  pen.line([[218, 566], [236, 584], [250, 592]]),
  pen.line([[250, 592], [266, 582]], { w: 3.4 }),
  pen.line([[210, 566], [222, 590], [244, 598]]),
  pen.shape([[240, 612], [282, 612], [282, 622], [240, 622]], { w: 2.4 }),
  pen.arc(256, 607, 6, 4, 180, 360, { w: 1.8 }),
  pen.arc(270, 607, 6, 4, 180, 360, { w: 1.8 }),

  // the big pot on three stones over the fire, steam rising
  pen.line([[302, 542], [290, 556], [284, 586], [296, 614], [328, 628], [360, 614], [372, 586], [366, 556], [354, 542]], { w: 3.4 }),
  pen.ellipse(328, 540, 28, 6, 0, { w: 2.8 }),
  pen.line([[288, 580], [368, 580]], { w: 1.8 }),
  pen.line([[292, 596], [364, 596]], { w: 1.8 }),
  pen.circle(296, 640, 10),
  pen.circle(360, 640, 10),
  pen.circle(328, 646, 7, { w: 2.4 }),
  pen.shape([[312, 648], [306, 632], [314, 624], [318, 640]], { w: 2.2 }),
  pen.shape([[340, 648], [338, 630], [348, 622], [346, 640]], { w: 2.2 }),
  pen.line([[318, 530], [312, 514], [320, 500], [314, 484]], { w: 2, wobble: 1.6 }),
  pen.line([[336, 530], [342, 512], [334, 496], [340, 478]], { w: 2, wobble: 1.6 }),

  // the woman stirring, a long paddle in both hands
  ...woman(432, 478, 584, { facing: -1 }),
  pen.line([[426, 504], [404, 520], [390, 516]]),
  pen.line([[430, 506], [414, 530], [398, 530]]),
  pen.line([[404, 496], [342, 552]], { w: 3.4 }),
  pen.line([[424, 584], [422, 648], [414, 650]]),
  pen.line([[440, 584], [444, 648], [452, 650]]),

  // filled jars, and bamboo at the forest edge
  ...pot(pen, 484, 606, 0.82),
  ...pot(pen, 506, 618, 0.62),
  ...[536, 552, 568].flatMap((x, i) => {
    const top = 250 + i * 34
    const stalk = [pen.line([[x, 652], [x + 2, top]], { w: 3 })]
    for (let y = 610; y > top + 20; y -= 46) stalk.push(pen.line([[x - 5, y], [x + 7, y - 2]], { w: 2 }))
    stalk.push(pen.leaf(x + 2, top + 10, 34, i % 2 ? 300 : 240, 9, { w: 2 }))
    stalk.push(pen.leaf(x + 2, top + 60, 30, i % 2 ? 230 : 310, 8, { w: 2 }))
    return stalk
  }),

  ...grass(pen, [140, 196, 392, 468]),
]

export const pickleArt = { viewBox: `0 0 ${PANEL.width} ${PANEL.height}`, strokes }
