import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import styles from './Mist.module.css'

// A still moment of the mist, for visitors who turn motion off.
const STILL_TIME = 40

// Drifting mist over a picture that covers its parent. `bed` says where the mist lies, and
// `imageAspect` is the picture's width over its height. three.js loads on its own, while
// the preloader plays; until then, or without WebGL, the picture shows as it is.
export default function Mist({ bed, imageAspect }) {
  const holderRef = useRef(null)

  useEffect(() => {
    const holder = holderRef.current
    // A fresh canvas each time, so a WebGL context is never shared by two renderers.
    const canvas = document.createElement('canvas')
    holder.append(canvas)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let mist
    let cancelled = false
    let visible = false
    let running = false

    const render = (time) => {
      const { top, height } = holder.getBoundingClientRect()
      mist.render(time, Math.min(1, Math.max(0, -top / height)))
    }
    const tick = (time) => render(time)
    const stillFrame = () => mist && visible && render(STILL_TIME)
    // Only while it can be seen.
    const update = () => {
      const run = Boolean(mist) && visible && !still
      if (run && !running) gsap.ticker.add(tick)
      if (!run && running) gsap.ticker.remove(tick)
      running = run
    }
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    seen.observe(holder)
    // Kept still, it only follows the scrolling
    if (still) window.addEventListener('scroll', stillFrame, { passive: true })
    const sized = new ResizeObserver(() => {
      if (!mist) return
      mist.resize()
      render(still ? STILL_TIME : gsap.ticker.time)
    })

    import('./mistScene')
      .then(({ createMist }) => createMist(canvas, { bed, imageAspect }))
      .then((created) => {
        if (cancelled) return created.dispose()
        mist = created
        sized.observe(holder)
        update()
      })
      .catch(() => canvas.remove()) // no WebGL: the picture stays as it is

    return () => {
      cancelled = true
      seen.disconnect()
      sized.disconnect()
      window.removeEventListener('scroll', stillFrame)
      if (running) gsap.ticker.remove(tick)
      mist?.dispose()
      canvas.remove()
    }
  }, [bed, imageAspect])

  return <div className={styles.mist} ref={holderRef} aria-hidden="true" />
}
