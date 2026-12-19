import mistBed from '../assets/hero/ghats-mist.webp'
import wide from '../assets/hero/ghats-wide.webp'
import small from '../assets/hero/ghats-small.webp'
import Mist from '../components/Mist/Mist'
import styles from './Opening.module.css'

const PICTURE_ASPECT = 2400 / 1350

// First screen: the Western Ghats in the bold ink style, with mist drifting in the valleys.
export default function Opening() {
  return (
    <section className={styles.scene} id="top">
      <img
        className={styles.picture}
        src={wide}
        srcSet={`${small} 1280w, ${wide} 2400w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
      />
      <Mist bed={mistBed} imageAspect={PICTURE_ASPECT} />
      <h1 className="sr-only">Atmranya. Worth the wild.</h1>
    </section>
  )
}
