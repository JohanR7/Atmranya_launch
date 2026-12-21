import { useId, useState } from 'react'
import { subscribe } from '../../lib/subscribe'
import styles from './NotifyForm.module.css'

const MESSAGES = {
  done: 'You’re on the list. Check your inbox to confirm.',
  error: 'That didn’t go through. Please try again in a moment.',
}

// Email sign-up for the launch. `id` lets the navbar button jump here.
export default function NotifyForm({ id = 'notify' }) {
  const [state, setState] = useState('idle') // idle | sending | done | error
  const labelId = useId()

  async function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)

    // Bots fill every field; people never see this one.
    if (data.get('website')) {
      setState('done')
      return
    }

    setState('sending')
    try {
      await subscribe(String(data.get('email')).trim())
      setState('done')
    } catch (error) {
      console.error(error)
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <p className={styles.done} id={id} role="status">
        {MESSAGES.done}
      </p>
    )
  }

  return (
    <form className={styles.form} id={id} onSubmit={handleSubmit} aria-labelledby={labelId}>
      <p className={styles.label} id={labelId}>
        Be the first to know when we launch.
      </p>
      <div className={styles.box}>
        <div className={styles.row}>
          <input
            className={styles.input}
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="Your email"
            aria-label="Your email"
            disabled={state === 'sending'}
          />
          <button className={styles.button} type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Adding…' : 'Notify me'}
          </button>
        </div>
        <input className={styles.trap} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <p className={styles.note} role="status">
          {state === 'error' ? MESSAGES.error : 'We’ll email you when we launch. Unsubscribe anytime.'}
        </p>
      </div>
    </form>
  )
}
