import { useLayoutEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { scrollToElement } from '../../lib/scroll'
import { LEAVES, NAME, POT_AND_STEM } from '../Preloader/logoPaths'
import styles from './Nav.module.css'

// The compact logo: the mark with the name beside it, as in the secondary logo.
// Built from the primary logo's paths, with the name moved up beside the mark.
const NAME_SHIFT = 'translate(384 -112)'
const VIEW_BOX = '183 -2 763 221'

// Fixed navbar. Its cream band fades in once the page has scrolled a little.
export default function Nav() {
  const barRef = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const bar = gsap.fromTo(barRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, paused: true })
      ScrollTrigger.create({
        start: 24,
        onToggle: (self) => (self.isActive ? bar.play() : bar.reverse()),
      })
    })
    return () => ctx.revert()
  }, [])

  function toTop(event) {
    event.preventDefault()
    scrollToElement(document.body)
  }

  return (
    <header className={styles.nav}>
      <div className={styles.bar} ref={barRef} />
      <div className={styles.inner}>
        <a className={styles.logo} href="#top" onClick={toTop} aria-label="Atmranya, back to top">
          <svg viewBox={VIEW_BOX} aria-hidden="true">
            <g className={styles.mark}>
              <path d={POT_AND_STEM} />
              {LEAVES.map(({ d, base }) => (
                <path key={base} d={d} />
              ))}
            </g>
            <g className={styles.words} transform={NAME_SHIFT}>
              {NAME.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          </svg>
        </a>
      </div>
    </header>
  )
}
