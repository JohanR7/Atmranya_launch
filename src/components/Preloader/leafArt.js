import drawings from '../../assets/preloader/leaves.json'
import sheetUrl from '../../assets/preloader/leaves.avif'

// The pencil drawings of branches and loose leaves, cut from Launch/References/Latest
// References and packed into one picture. In it, light is pencil and dark is paper, so the
// drawings can take any two colours; its alpha is their shape.
//
// Sizes and places in leaves.json are in px of the original drawings:
//   branches: `base` is where the stem was cut and `angle` the way it grows from there;
//     `parts` are the stem and the leaves, front to back; `points` (x, y, when) cover
//     the branch in the order it grows, with `when` from 0 to 1000; `stem` is the same for
//     the stem alone
//   loose: single leaves
//   each part or loose leaf: `at` is its box in the drawing, `from` its box in the picture,
//     `leaf` the base and tip of a leaf (null for stems); on a branch also its `when`

export const { branches, loose, cell: POINT_SPACING } = drawings

// Resolves to the picture, or to null if it can't be shown.
export function loadSheet() {
  const image = new Image()
  image.src = sheetUrl
  return image.decode().then(
    () => image,
    () => null,
  )
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const css = (channels) => `rgb(${channels.join(' ')})`

const WIDTH = 2048 // px, of the canvases the coloured drawings are kept on
const GAP = 4

// Copies `parts` from the sheet in two colours. `density` is canvas px per px of the original
// drawing. Returns one picture per part: { image, x, y, width, height }.
export function colour(sheet, parts, density, fill, pencil) {
  const pictures = []
  let x = GAP
  let y = GAP
  let rowHeight = 0
  for (const { at } of parts) {
    const width = Math.max(1, Math.round(at[2] * density))
    const height = Math.max(1, Math.round(at[3] * density))
    if (x + width + GAP > WIDTH) {
      x = GAP
      y += rowHeight + GAP
      rowHeight = 0
    }
    pictures.push({ x, y, width, height })
    x += width + GAP
    rowHeight = Math.max(rowHeight, height)
  }

  const newCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = y + rowHeight + GAP
    return canvas.getContext('2d')
  }
  const drawn = newCanvas()
  drawn.imageSmoothingQuality = 'high'
  parts.forEach(({ from }, i) => {
    const to = pictures[i]
    drawn.drawImage(sheet, ...from, to.x, to.y, to.width, to.height)
  })

  // paper -> fill, pencil -> pencil. Blending can only add light, so start from the darker.
  const context = newCanvas()
  const { width, height } = context.canvas
  const paint = (mode, color) => {
    context.globalCompositeOperation = mode
    context.fillStyle = color
    context.fillRect(0, 0, width, height)
  }
  const [a, b] = [rgb(fill), rgb(pencil)]
  const lightPencil = b[0] > a[0]
  const [dark, light] = lightPencil ? [a, b] : [b, a]
  paint('source-over', '#000')
  context.drawImage(drawn.canvas, 0, 0)
  if (!lightPencil) paint('difference', '#fff')
  paint('multiply', css(light.map((channel, i) => Math.max(0, channel - dark[i]))))
  paint('lighter', css(dark))
  context.globalCompositeOperation = 'destination-in'
  context.drawImage(drawn.canvas, 0, 0)
  return pictures.map((picture) => ({ image: context.canvas, ...picture }))
}
