import Silhouette from '../Silhouette/Silhouette'
import styles from './Story.module.css'

// A drawing beside its story. `flip` puts the drawing on the right.
export default function Story({ id, eyebrow, title, art, artLabel, products, flip = false, children }) {
  return (
    <section className={`${styles.story} ${flip ? styles.flip : ''}`} id={id} aria-labelledby={`${id}-title`}>
      <figure className={styles.figure}>
        <Silhouette art={art} label={artLabel} />
      </figure>
      <div className={styles.text}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={styles.title} id={`${id}-title`}>
          {title}
        </h2>
        <div className={styles.body}>{children}</div>
        {products && (
          <ul className={styles.products} aria-label="Coming at launch">
            {products.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
