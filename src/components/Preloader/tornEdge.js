import { seededRandom } from '../../lib/random'

// Builds the ragged bottom edge of the green sheet. Seeded, so it is the same every time.
export const EDGE_WIDTH = 1440
export const EDGE_HEIGHT = 48

function toShape(points) {
  return `M0 0L${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}L${EDGE_WIDTH} 0Z`
}

function buildEdge() {
  const random = seededRandom(7)
  const sheet = []
  const fibre = [] // the pale paper core that shows along a tear

  for (let x = 0; x < EDGE_WIDTH; x += 3 + random() * 8) {
    const wave = 15 + 6 * Math.sin(x / 97) + 4 * Math.sin(x / 31 + 2)
    const y = wave + (random() - 0.5) * 6
    const thickness = 5 + 3 * Math.sin(x / 53 + 1) + random() * 4
    sheet.push([x, y])
    fibre.push([x, y + thickness])
  }
  sheet.push([EDGE_WIDTH, 15])
  fibre.push([EDGE_WIDTH, 21])

  return { sheet: toShape(sheet), fibre: toShape(fibre) }
}

export const EDGE = buildEdge()
