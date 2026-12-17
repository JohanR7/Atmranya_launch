import logo from '../assets/logo-primary.svg'
import styles from './Opening.module.css'

export default function Opening() {
  return (
    <section className={styles.scene}>
      <h1 className={styles.heading}>
        <img className={styles.logo} src={logo} alt="Atmranya. Worth the wild." />
      </h1>
    </section>
  )
}
