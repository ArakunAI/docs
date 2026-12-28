import type { PostHog } from 'posthog-js'

/**
 * PostHog, only for a visitor who said yes in the website's cookie banner. The docs are on
 * the same origin, so the answer is in this localStorage key. No answer means no: nothing
 * loads and nothing is sent. The banner itself stays on the website.
 */
const CONSENT_KEY = 'analytics-consent'

// Both are public: the website sends them to every browser. The host is a proxy to PostHog.
const TOKEN = 'phc_kXKrLfaWumKa3mfXcFVBCRpyKa6DZiUv7hCkQW2epLQZ'
const HOST = 'https://events.arakun.dev'

// A dev server would count its own clicks as visitors'.
const LOCAL = /^(?:localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/u

let posthog: PostHog | undefined

function hasConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'granted'
  } catch {
    return false
  }
}

async function sync() {
  if (!hasConsent()) {
    // Deletes PostHog's cookie and storage too.
    posthog?.opt_out_capturing()
    return
  }
  if (!posthog) {
    const sdk = await import('posthog-js')
    // The answer can change while the SDK loads.
    if (posthog || !hasConsent()) {
      return
    }
    ;({ posthog } = sdk)
    // The website's settings, so a visit that crosses over stays one visit. One differs: its
    // `cookieless_mode` keeps counting after a no, and here a no stops everything.
    posthog.init(TOKEN, {
      api_host: HOST,
      ui_host: 'https://us.posthog.com',
      defaults: '2026-05-30',
      opt_out_capturing_by_default: true,
      opt_out_persistence_by_default: true,
      person_profiles: 'identified_only',
      disable_session_recording: true,
      advanced_disable_flags: true,
    })
  }
  if (posthog.get_explicit_consent_status() !== 'granted') {
    posthog.opt_in_capturing()
  }
}

/** Starts PostHog if the visitor allows it, and follows an answer given in another tab. */
export function watchConsent(): () => void {
  if (LOCAL.test(location.hostname)) {
    return () => undefined
  }
  // Without the SDK the page works the same, so a blocked or failed download is no error.
  const update = () => {
    sync().catch(() => undefined)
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
