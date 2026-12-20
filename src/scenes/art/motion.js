import { limb, spray } from './motifs'

// Movement shared by the honey and pickle pictures; t is in seconds. See Silhouette.jsx for
// the kinds of moving part.

export const ease = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p))
// Movement starts gently, over its first seconds
export const settle = (t) => ease(t / 3)

// Twigs with their leaves, listed as for `spray`, each swaying a little from where it grows as
// a breeze passes
export const breeze = (twigs) => ({
  parts: twigs.map(([x, y, ...rest], i) => ({
    at: [x, y],
    turn: (t) => settle(t) * (3.2 * Math.sin(t * 1.15 - x * 0.012 + i * 0.5) + 1.4 * Math.sin(t * 2.1 + i * 1.7)),
    parts: [spray(x, y, ...rest)],
  })),
})

// The point a share of the way along a smooth line; whole numbers are its own points
const onCurve = (line, at) => {
  const i = Math.min(line.length - 2, Math.floor(at))
  const u = at - i
  const [a, b, c, d] = [line[i - 1] ?? line[i], line[i], line[i + 1], line[i + 2] ?? line[i + 1]]
  return b.map((_, k) => b[k] + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k]))))
}

// Smoke or steam: each `line` of [x, y, width] goes from its source upwards, with a wave
// running up it. `by` is how far the wave moves it, `half` the height of half a wave, and `bend`
// where the line first bows to the left, so that the wave starts in step with the line as drawn.
export const rising = (lines) => ({
  path: (t) =>
    lines.map(({ line, half, bend, by }) => {
      const steps = (line.length - 1) * 3
      return limb(
        Array.from({ length: steps + 1 }, (_, i) => {
          const [x, y, width] = onCurve(line, i / 3)
          const wave = (time) => -Math.cos((Math.PI * (bend - y)) / half - time * 1.5)
          const free = Math.min(1, i / steps / 0.35) // held where it starts
          return [x + by * free * (wave(t) - wave(0)), y, width]
        }),
      )
    }).join(''),
})
