// Pieces shared by the engraved panels. Each takes a pen (see components/Engraving/engrave.js)
// and returns a list of strokes. Sizes are in drawing units; the panels are 600 x 720.

export const PANEL = { width: 600, height: 720, ground: 652 }

// Border of the panel, the ground line, and a band of pattern along the bottom
export function frame(pen, band = 'zigzag') {
  const { width: w, height: h, ground } = PANEL
  const strokes = [
    pen.shape([[14, 14], [w - 14, 14], [w - 14, h - 14], [14, h - 14]], { w: 3.4 }),
    pen.line([[34, ground], [w - 34, ground]], { w: 3.2 }),
    pen.line([[34, 668], [w - 34, 668]], { w: 2 }),
    pen.line([[34, 700], [w - 34, 700]], { w: 2 }),
  ]
  if (band === 'zigzag') {
    const points = []
    for (let x = 40, i = 0; x <= w - 40; x += 20, i++) points.push([x, i % 2 ? 674 : 694])
    strokes.push(pen.line(points, { w: 2 }))
  } else {
    for (let x = 52; x <= w - 52; x += 31) {
      strokes.push(pen.shape([[x, 672], [x + 12, 684], [x, 696], [x - 12, 684]], { w: 2 }))
    }
  }
  return strokes
}

// Concentric sun with short rays, a common sign in the old engravings
export function sun(pen, cx, cy) {
  const strokes = [pen.circle(cx, cy, 30), pen.circle(cx, cy, 15, { w: 2.4 })]
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180
    strokes.push(pen.line([[cx + 40 * Math.cos(a), cy + 40 * Math.sin(a)], [cx + 54 * Math.cos(a), cy + 54 * Math.sin(a)]], { w: 2.4 }))
  }
  return strokes
}

// Small grass marks along the ground
export function grass(pen, xs) {
  return xs.map((x) => pen.line([[x - 5, PANEL.ground - 9], [x, PANEL.ground], [x + 5, PANEL.ground - 10]], { w: 2 }))
}

// A woven basket, open side up. (x, y) is the middle of the rim.
export function basket(pen, x, y, width = 40, depth = 24) {
  const half = width / 2
  return [
    pen.line([[x - half, y], [x + half, y]], { w: 2.6 }),
    pen.line([[x - half, y], [x - half * 0.7, y + depth * 0.7], [x, y + depth], [x + half * 0.7, y + depth * 0.7], [x + half, y]]),
    pen.line([[x - half * 0.6, y + 3], [x + half * 0.2, y + depth * 0.85]], { w: 1.8 }),
    pen.line([[x + half * 0.6, y + 3], [x - half * 0.2, y + depth * 0.85]], { w: 1.8 }),
  ]
}

// Clay pot like the one in the logo. (x, y) is the middle of the rim.
export function pot(pen, x, y, size = 1) {
  const s = (dx, dy) => [x + dx * size, y + dy * size]
  return [
    pen.ellipse(x, y, 14 * size, 4 * size, 0, { w: 2.4 }),
    pen.line([s(-12, 2), s(-18, 14), s(-17, 32), s(-8, 46), s(0, 48), s(8, 46), s(17, 32), s(18, 14), s(12, 2)]),
    pen.line([s(-15, 22), s(15, 22)], { w: 1.8 }),
  ]
}

// A bee: body, stripes and two wings
export function bee(pen, x, y, turn = 0) {
  return [
    pen.ellipse(x, y, 5, 3.2, turn, { w: 2, wobble: 0.3 }),
    pen.ellipse(x - 2, y - 5, 2.6, 4, turn - 25, { w: 1.6, wobble: 0.2 }),
    pen.ellipse(x + 2, y - 5, 2.6, 4, turn + 25, { w: 1.6, wobble: 0.2 }),
  ]
}

// Head with a few short strokes on top, as the engraved figures wear
export function head(pen, x, y, r = 11, headdress = true) {
  const strokes = [pen.circle(x, y, r)]
  if (headdress) {
    for (const a of [-120, -90, -60]) {
      const t = (a * Math.PI) / 180
      strokes.push(pen.line([[x + (r + 3) * Math.cos(t), y + (r + 3) * Math.sin(t)], [x + (r + 11) * Math.cos(t), y + (r + 11) * Math.sin(t)]], { w: 2.2 }))
    }
  }
  return strokes
}

// Diamond-shaped body between neck and hips, with a line down the middle
export function torso(pen, x, neck, hips, width = 12) {
  const mid = (neck + hips) / 2
  return [
    pen.shape([[x, neck], [x + width, mid], [x, hips], [x - width, mid]]),
    pen.line([[x, neck + 6], [x, hips - 6]], { w: 1.8 }),
  ]
}

// Flying bird, a simple open V with a curve
export function bird(pen, x, y, size = 12) {
  return [pen.line([[x - size, y - size * 0.4], [x - size * 0.4, y - size * 0.1], [x, y + size * 0.2], [x + size * 0.4, y - size * 0.1], [x + size, y - size * 0.45]], { w: 2.2 })]
}
