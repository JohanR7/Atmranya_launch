// The script in index.html decides whether the preloader plays, before anything is
// painted, and marks <html> with this class.
const PENDING_CLASS = 'intro-pending'

export function introPending() {
  return document.documentElement.classList.contains(PENDING_CLASS)
}

export function finishIntro() {
  document.documentElement.classList.remove(PENDING_CLASS)
}
