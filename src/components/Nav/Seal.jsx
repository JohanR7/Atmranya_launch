import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { SEAL_DISC, SEAL_RING, SEAL_VIEW_BOX } from './sealPaths'
import styles from './Seal.module.css'

const PACE = 1.6 // px of scrolling for every px the seal rises
const LANDED = 0.8 // share of the way at which it takes on the navbar's colours

// The round submark logo. It starts in the sky of the opening scene, and shrinks and rises
// into the navbar as the page scrolls, until it fills `dockRef`.
export default function Seal({ dockRef }) {
  const sealRef = useRef(null)
  const [docked, setDocked] = useState(false)

  useLayoutEffect(() => {
    const seal = sealRef.current
    const media = gsap.matchMedia()

    media.add({ still: '(prefers-reduced-motion: reduce)', moves: '(prefers-reduced-motion: no-preference)' }, (self) => {
      const { still } = self.conditions
      // From the seal's own place to the middle of the dock
      const move = () => {
        const dock = dockRef.current.getBoundingClientRect()
        return {
          x: dock.left + dock.width / 2 - seal.offsetLeft,
          y: dock.top + dock.height / 2 - seal.offsetTop,
          scale: dock.width / seal.offsetWidth,
        }
      }

      gsap.set(seal, { xPercent: -50, yPercent: -50 })
      const landing = gsap.to(seal, {
        x: () => move().x,
        y: () => move().y,
        scale: () => move().scale,
        duration: 1,
        ease: 'none',
        paused: true,
      })
      const follow = ({ progress }) => {
        const landed = progress > LANDED
        setDocked(landed)
        if (still) landing.progress(landed ? 1 : 0)
      }
      ScrollTrigger.create({
        animation: still ? undefined : landing,
        scrub: !still,
        invalidateOnRefresh: true,
        start: 0,
        end: () => -move().y * PACE,
        onUpdate: follow,
        onRefresh: follow,
      })
    })
    return () => media.revert()
  }, [dockRef])

  return (
    <div className={`${styles.seal} ${docked ? styles.docked : ''}`} ref={sealRef} aria-hidden="true">
      <svg viewBox={SEAL_VIEW_BOX}>
        <circle className={styles.paper} cx="200" cy="200" r="196" />
        <path className={styles.ring} d={SEAL_RING} />
        <path className={styles.disc} d={SEAL_DISC} />
      </svg>
    </div>
  )
}
