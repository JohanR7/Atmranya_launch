// Scrolling that goes through Lenis when it is running (see useSmoothScroll), so a
// jump to a section glides like the rest of the page. Without Lenis (reduced motion)
// it falls back to the browser.
let lenis = null

export function setLenis(instance) {
  lenis = instance
}

export function scrollToElement(element, onDone) {
  if (lenis) {
    lenis.scrollTo(element, { offset: -window.innerHeight / 3, onComplete: onDone })
    return
  }
  element.scrollIntoView({ block: 'center' })
  onDone?.()
}
