import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../lib/gsap'
import styles from './Statement.module.css'

const LINE = ['Before it was a product,', 'it was a forest.']

// The pause after the opening picture. Its mist (see mistScene.js) thins out into this
// paper, and the line comes out of it word by word.
export default function Statement() {
  const ref = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('[data-word]', {
        autoAlpha: 0,
        y: 18,
        duration: 1.3,
        ease: 'power2.out',
        stagger: 0.11,
        scrollTrigger: { trigger: ref.current, start: 'top 62%' },
      })
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <section className={styles.statement} ref={ref}>
      <p className={styles.line}>
        <span className="sr-only">{LINE.join(' ')}</span>
        {LINE.map((part) => (
          <span className={styles.part} aria-hidden="true" key={part}>
            {part.split(' ').flatMap((word, i) => [
              i > 0 && ' ',
              <span className={styles.word} data-word key={i}>
                {word}
              </span>,
            ])}
          </span>
        ))}
      </p>
      <p className={styles.about} data-word>
        Atmranya is wild honey and forest pickles, gathered and made by the people who know these forests best.
      </p>
    </section>
  )
}
