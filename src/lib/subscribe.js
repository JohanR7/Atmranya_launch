// Adds an email address to the launch list.
//
// The list lives with an email service, not on this site. Set these in .env.local
// (see .env.example):
//   VITE_SUBSCRIBE_URL    where the address is posted, e.g. a Kit form:
//                         https://app.kit.com/forms/<form id>/subscriptions
//   VITE_SUBSCRIBE_FIELD  the name the service expects for the address (Kit: email_address)
//
// Without a URL, development builds pretend it worked so the form can be tried out,
// and production builds report an error instead of silently dropping the address.

const URL = import.meta.env.VITE_SUBSCRIBE_URL
const FIELD = import.meta.env.VITE_SUBSCRIBE_FIELD || 'email_address'

export async function subscribe(email) {
  if (!URL) {
    if (import.meta.env.DEV) {
      await new Promise((resolve) => setTimeout(resolve, 700))
      console.info('[subscribe] No VITE_SUBSCRIBE_URL set; pretending to add', email)
      return
    }
    throw new Error('The sign-up is not connected to an email service yet.')
  }

  const body = new FormData()
  body.append(FIELD, email)
  const response = await fetch(URL, { method: 'POST', body, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Sign-up failed (${response.status})`)
}
