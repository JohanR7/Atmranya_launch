// Scrolling that goes through Lenis when it is running (see useSmoothScroll), so a
// jump to a section glides like the rest of the page. Without Lenis (reduced motion)
// it falls back to the browser.
let lenis = null

export function setLenis(instance) {
  lenis = instance
}

// `then` runs once it gets there
export function scrollToSection(target, then) {
  if (lenis) lenis.scrollTo(target, { duration: 1.2, onComplete: then })
  else {
    document.querySelector(target)?.scrollIntoView()
    then?.()
  }
}
