import { createPen } from '../../components/Engraving/engrave'
import { basket, bee, frame, grass, head, PANEL, pot, sun, torso } from './motifs'

// Honey gathering, drawn like an old rock engraving: a gatherer climbs a forest tree on
// pegs, smoke in hand, to a wild hive; a basket goes down on a rope to a helper, and
// another carries the honey home. Strokes are listed in the order they are drawn.
const pen = createPen(11)

const TRUNK_LEFT = [[340, 652], [344, 520], [346, 380], [349, 250], [353, 172]]
const TRUNK_RIGHT = [[392, 652], [388, 520], [386, 380], [384, 250], [380, 172]]

const strokes = [
  ...frame(pen, 'zigzag'),
  ...sun(pen, 112, 112),

  // the tree
  pen.line(TRUNK_LEFT, { w: 3.6 }),
  pen.line(TRUNK_RIGHT, { w: 3.6 }),
  pen.line([[340, 650], [326, 656], [314, 664]]),
  pen.line([[392, 650], [404, 656], [418, 664]]),
  pen.line([[366, 652], [366, 664]], { w: 2.4 }),
  ...[600, 540, 470, 400, 330, 260].map((y, i) =>
    pen.line([[360 + (i % 2) * 8, y], [362 + (i % 2) * 8, y - 22]], { w: 1.8 }),
  ),
  pen.line([[353, 205], [300, 172], [252, 150], [196, 142]], { w: 3.4 }),
  pen.line([[380, 196], [430, 168], [480, 146], [536, 128]], { w: 3.4 }),
  pen.line([[367, 175], [369, 130], [374, 84]], { w: 3 }),
  pen.line([[268, 160], [250, 118]], { w: 2.4 }),
  pen.line([[505, 138], [526, 96]], { w: 2.4 }),
  ...[
    [200, 142, 34, 200], [226, 146, 30, 150], [250, 118, 28, 245], [262, 156, 28, 110],
    [296, 172, 30, 135], [372, 92, 30, 250], [372, 112, 28, 300], [374, 84, 30, 280],
    [430, 168, 30, 300], [455, 156, 28, 40], [526, 96, 28, 290], [536, 128, 32, 330],
    [520, 132, 28, 60], [312, 178, 26, 70],
  ].map(([x, y, length, angle]) => pen.leaf(x, y, length, angle, length * 0.38, { w: 2.2 })),

  // the wild hive hanging from the branch, with its comb
  pen.line([[444, 162], [438, 196], [446, 232], [466, 256], [488, 238], [500, 200], [496, 160]], { w: 3.2 }),
  pen.arc(470, 172, 26, 8, 10, 170, { w: 2 }),
  pen.arc(470, 194, 28, 9, 10, 170, { w: 2 }),
  pen.arc(469, 216, 24, 8, 15, 165, { w: 2 }),
  pen.arc(468, 236, 14, 6, 20, 160, { w: 2 }),
  ...bee(pen, 520, 222, 10),
  ...bee(pen, 532, 186, -15),
  ...bee(pen, 418, 214, 20),
  ...bee(pen, 506, 268, 0),
  ...bee(pen, 548, 246, 15),
  pen.line([[520, 222], [536, 236], [548, 246]], { w: 1.4, wobble: 2 }),

  // pegs driven into the trunk, a rung for each step
  ...[620, 576, 532, 488, 444, 400, 356].map((y) => pen.line([[342, y], [316, y + 4]], { w: 2.8 })),

  // the climber, smoke in one hand, the other on the trunk
  ...head(pen, 418, 270),
  ...torso(pen, 418, 283, 333, 11),
  pen.line([[421, 292], [440, 280], [452, 262]]),
  pen.line([[452, 262], [462, 240]], { w: 3.6 }),
  pen.line([[462, 236], [454, 224], [464, 212], [456, 198]], { w: 2, wobble: 1.6 }),
  pen.line([[468, 238], [474, 222], [468, 208]], { w: 2, wobble: 1.6 }),
  pen.line([[415, 294], [398, 304], [388, 298]]),
  pen.line([[418, 333], [400, 352], [390, 372]]),
  pen.line([[418, 333], [432, 358], [422, 384]]),

  // a basket of comb, let down on a rope
  pen.line([[420, 336], [440, 372], [452, 404]], { w: 1.8 }),
  ...basket(pen, 452, 408, 40, 26),
  pen.circle(444, 402, 4, { w: 1.6 }),
  pen.circle(458, 400, 4, { w: 1.6 }),
  pen.line([[452, 434], [470, 480], [490, 520], [500, 544]], { w: 1.8 }),

  // the helper below, taking the rope
  ...head(pen, 505, 520),
  ...torso(pen, 505, 533, 588, 11),
  pen.line([[507, 542], [498, 548], [500, 545]]),
  pen.line([[503, 542], [492, 552], [498, 556]]),
  pen.line([[505, 588], [492, 620], [486, 650]]),
  pen.line([[505, 588], [518, 620], [526, 650]]),
  ...pot(pen, 556, 600, 1),

  // and one carrying the honey home
  ...basket(pen, 200, 508, 42, 20),
  ...head(pen, 200, 538, 11, false),
  ...torso(pen, 200, 551, 602, 11),
  pen.line([[198, 560], [184, 542], [182, 512]]),
  pen.line([[202, 560], [216, 542], [218, 512]]),
  pen.line([[200, 602], [188, 626], [178, 650]]),
  pen.line([[200, 602], [212, 626], [224, 648]]),

  ...grass(pen, [62, 104, 140, 254, 290, 450, 574]),
]

export const honeyArt = { viewBox: `0 0 ${PANEL.width} ${PANEL.height}`, strokes }
