// The script in index.html decides whether the preloader plays, before anything is
// painted, and marks <html> with this class.
const PENDING_CLASS = 'intro-pending'

export function introPending() {
  return document.documentElement.classList.contains(PENDING_CLASS)
}

export function finishIntro() {
  document.documentElement.classList.remove(PENDING_CLASS)
}

// The preloader's gust, so the opening scene's mist can blow in right behind it.
// `edgeX(t, y)` is where the green's edge is `t` seconds in, as a share of the screen's
// width, at a height `y` from 0 (top) to 1 (bottom). `startedAt` is on GSAP's clock.
let gust = null

export function startGust(edgeX, startedAt) {
  gust = { edgeX, startedAt }
}

export function getGust() {
  return gust
}
