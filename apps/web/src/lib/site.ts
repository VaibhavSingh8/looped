declare const __SITE_ORIGIN__: string

export const REPO_URL = 'https://github.com/whyvaibhavv/looped'

// Baked in from LOOPED_SITE_URL so cards and share links advertise the real domain, even when the
// page was opened from a PR preview or the workers.dev address.
export function siteOrigin(): string {
  if (__SITE_ORIGIN__) return __SITE_ORIGIN__
  return typeof location !== 'undefined' ? location.origin : ''
}

export function siteHost(): string {
  const origin = siteOrigin()
  return origin ? new URL(origin).host : 'looped'
}
