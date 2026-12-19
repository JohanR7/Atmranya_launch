import Lenis from 'lenis'
import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { setLenis } from '../lib/scroll'

// Runs Lenis on GSAP's clock so scroll-driven animations stay in sync.
// Visitors who ask for reduced motion keep the browser's normal scrolling.
export function useSmoothScroll(enabled) {
  useEffect(() => {
    if (!enabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lenis = new Lenis()
    const tick = (time) => lenis.raf(time * 1000)

    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    setLenis(lenis)

    return () => {
      setLenis(null)
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [enabled])
}
