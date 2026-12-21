import { EMAIL } from '../../lib/contact'
import { scrollToSection } from '../../lib/scroll'
import NotifyForm from '../NotifyForm/NotifyForm'
import styles from './Footer.module.css'

const SECTIONS = [
  { id: 'honey', name: 'Wild honey' },
  { id: 'pickles', name: 'Forest pickles' },
]
const YEAR = new Date().getFullYear()

// Two rows of low hills along the top of the footer, the far one lighter
const FAR_HILLS =
  'M0 122V58C55 58 75 34 130 34C214 34 246 66 330 66C439 66 481 8 590 8C699 8 741 62 850 62C942 62 978 26 1070 26C1162 26 1198 60 1290 60C1353 60 1377 40 1440 40V122Z'
const NEAR_HILLS =
  'M0 122V82C38 82 52 92 90 92C216 92 264 46 390 46C520 46 570 94 700 94C809 94 851 60 960 60C1065 60 1105 96 1210 96C1307 96 1343 72 1440 72V122Z'

// The end of the page: green ground that starts as hills
export default function Footer() {
  const glideTo = (target) => (event) => {
    event.preventDefault()
    scrollToSection(target)
  }

  return (
    <footer className={styles.footer} id="contact">
      <svg className={styles.hills} viewBox="0 0 1440 120" aria-hidden="true">
        <path className={styles.far} d={FAR_HILLS} />
        <path className={styles.near} d={NEAR_HILLS} />
      </svg>
      <div className={styles.inner}>
        <div className={styles.signup}>
          <NotifyForm />
        </div>
        <p className={styles.tagline}>Worth the Wild.</p>
        <nav className={styles.group} aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explore</h2>
          <ul>
            {SECTIONS.map(({ id, name }) => (
              <li key={id}>
                <a href={`#${id}`} onClick={glideTo(`#${id}`)}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.group}>
          <h2>Say hello</h2>
          <ul>
            <li>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
          </ul>
        </div>
        <div className={styles.base}>
          <p>© {YEAR} Atmranya</p>
          <a href="#top" onClick={glideTo('#top')}>
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}
