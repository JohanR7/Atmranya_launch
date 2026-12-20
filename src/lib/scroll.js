// Scrolling that goes through Lenis when it is running (see useSmoothScroll), so a
// jump to a section glides like the rest of the page. Without Lenis (reduced motion)
// it falls back to the browser.
let lenis = null

export function setLenis(instance) {
  lenis = instance
}

export function scrollToSection(target) {
  if (lenis) lenis.scrollTo(target, { duration: 1.2 })
  else document.querySelector(target)?.scrollIntoView()
}
