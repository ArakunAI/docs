import type { PostHog } from 'posthog-js'

/**
 * PostHog, the way the website runs it (its src/analytics.ts). It counts every visitor,
 * but only one who accepted the website's cookie banner gets its cookie. Until then, and
 * after a no, it runs cookieless: it keeps no id in the browser, and PostHog's servers tell
 * visits apart with a hash that changes every day. The docs are on the website's origin,
 * so its banner's answer is in this localStorage key. There is no banner here.
 */
const CONSENT_KEY = 'analytics-consent'

// Both are public: the website sends them to every browser. The host is a proxy to PostHog.
const TOKEN = 'phc_kXKrLfaWumKa3mfXcFVBCRpyKa6DZiUv7hCkQW2epLQZ'
const HOST = 'https://events.arakun.dev'

// A dev server would count its own clicks as visitors'.
const LOCAL = /^(?:localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/u

function accepted(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'granted'
  } catch {
    return false
  }
}

async function start(): Promise<PostHog> {
  const { posthog } = await import('posthog-js')
  posthog.init(TOKEN, {
    api_host: HOST,
    ui_host: 'https://us.posthog.com',
    defaults: '2026-05-30',
    // Opted out means cookieless, not silent.
    cookieless_mode: 'on_reject',
    // No answer counts as a no. A visitor who accepted sends nothing until `sync` opts
    // them in, if posthog-js forgot it.
    opt_out_capturing_by_default: !accepted(),
    // Opting out also deletes PostHog's cookie and storage, and keeps them off.
    opt_out_persistence_by_default: true,
    person_profiles: 'identified_only',
    // Autocapture stays on for clicks. It never reads what is typed into a field, and it
    // skips the search dialog (src/components/SearchDialog.tsx).
    disable_session_recording: true,
    advanced_disable_flags: true,
    // The website puts this on every event. The docs are in English only.
    before_send: (event) =>
      event && { ...event, properties: { ...event.properties, site_language: 'en' } },
  })
  return posthog
}

/** Brings PostHog in line with the banner's answer. */
function sync(posthog: PostHog) {
  const cookies = posthog.get_explicit_consent_status() === 'granted'
  if (accepted() && !cookies) {
    posthog.opt_in_capturing()
  }
  // Not for a visitor with no answer: opting out stores the choice, and they made none.
  else if (!accepted() && cookies) {
    posthog.opt_out_capturing()
  }
}

/** Starts PostHog, and follows an answer given in another tab. */
export function startAnalytics(): () => void {
  if (LOCAL.test(location.hostname)) {
    return () => undefined
  }
  const started = start()
  // Without the SDK the page works the same, so a blocked or failed download is no error.
  const update = () => {
    started.then(sync).catch(() => undefined)
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY || event.key === null) {
      update()
    }
  }
  update()
  addEventListener('storage', onStorage)
  return () => removeEventListener('storage', onStorage)
}
