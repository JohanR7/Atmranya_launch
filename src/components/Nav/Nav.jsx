import { useEffect, useRef, useState } from 'react'
import { scrollToSection } from '../../lib/scroll'
import { LEAVES, NAME, POT_AND_STEM } from '../Preloader/logoPaths'
import Seal from './Seal'
import styles from './Nav.module.css'

// The secondary logo: the mark with the name beside it. Built from the primary logo's paths,
// with the name enlarged and moved exactly as in "Atmranya - Secondary Logo - Without Tagline".
const NAME_SHIFT = 'translate(385.7 -156.8) scale(1.1448)'
const VIEW_BOX = '185.2 0 841.5 219.6'

const SCROLLED_AT = 40 // px down the page before the bar turns green

// Fixed navbar, styled as in the WesternGhats store: see-through at the top of the page, then
// dark green once it has scrolled a little. The logo glides back to the top.
export default function Nav() {
  const dockRef = useRef(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_AT)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function toTop(event) {
    event.preventDefault()
    scrollToSection('#top')
  }

  return (
    <>
      <header className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
        <div className={styles.inner}>
          <a className={styles.brand} href="#top" onClick={toTop} aria-label="Atmranya, back to top">
            <svg viewBox={VIEW_BOX} aria-hidden="true">
              <g className={styles.mark}>
                <path d={POT_AND_STEM} />
                {LEAVES.map(({ d, base }) => (
                  <path key={base} d={d} />
                ))}
              </g>
              <g className={styles.name} transform={NAME_SHIFT}>
                {NAME.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
            </svg>
          </a>
        </div>
        <div className={styles.dock} ref={dockRef} />
      </header>
      <Seal dockRef={dockRef} />
    </>
  )
}
