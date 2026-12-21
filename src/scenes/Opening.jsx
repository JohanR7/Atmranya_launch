import { useLayoutEffect, useRef } from 'react'
import mistBed from '../assets/hero/ghats-mist.webp'
import wide from '../assets/hero/ghats-wide.webp'
import small from '../assets/hero/ghats-small.webp'
import Mist from '../components/Mist/Mist'
import { gsap } from '../lib/gsap'
import styles from './Opening.module.css'

const PICTURE_ASPECT = 2400 / 1350

// First screen: the Western Ghats in the bold ink style, with mist drifting in the valleys.
export default function Opening() {
  const sceneRef = useRef(null)
  const wordsRef = useRef(null)

  // The words are gone before the rising mist, which is as pale as they are, gets to them
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(wordsRef.current, {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: sceneRef.current, start: 'top top', end: '22% top', scrub: true },
      })
    })
    return () => ctx.revert()
  }, [])

  return (
    <section className={styles.scene} id="top" ref={sceneRef}>
      <img
        className={styles.picture}
        src={wide}
        srcSet={`${small} 1280w, ${wide} 2400w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
      />
      <div className={styles.shade} />
      <Mist bed={mistBed} imageAspect={PICTURE_ASPECT} />
      <div className={styles.words} ref={wordsRef}>
        <div className={styles.arrive}>
          <h1 className={styles.headline}>Fresh from the hills of the Western Ghats</h1>
          <p className={styles.promise}>
            Atmranya brings you the goodness of the forest, gathered by the forest’s own people.
          </p>
        </div>
      </div>
    </section>
  )
}
