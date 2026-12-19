import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import styles from './Engraving.module.css'

// How long the whole drawing takes to appear, in seconds
const DRAW_TIME = 3.6

// A line drawing (see engrave.js) that draws itself, stroke by stroke in the order given,
// when it scrolls into view. Visitors who turn motion off see it finished.
export default function Engraving({ art, label, className }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from(ref.current.querySelectorAll('path'), {
        drawSVG: 0,
        duration: 0.9,
        ease: 'power1.inOut',
        stagger: { amount: DRAW_TIME - 0.9 },
        scrollTrigger: { trigger: ref.current, start: 'top 70%' },
      })
    })
    return () => ctx.revert()
  }, [art])

  return (
    <svg ref={ref} className={`${styles.art} ${className ?? ''}`} viewBox={art.viewBox} role="img" aria-label={label}>
      {art.strokes.map(({ d, w }, i) => (
        <path key={i} d={d} strokeWidth={w} />
      ))}
    </svg>
  )
}
