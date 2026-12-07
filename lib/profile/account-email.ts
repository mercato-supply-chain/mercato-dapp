/** Domain used when Pollar sign-in has no real email. Never show this to users. */
export const EMBEDDED_PLACEHOLDER_EMAIL_SUFFIX = '@mercato.embedded.invalid'

export function isEmbeddedPlaceholderEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(EMBEDDED_PLACEHOLDER_EMAIL_SUFFIX)
}

/** Email safe to render. Placeholder Pollar addresses are omitted. */
export function visibleAccountEmail(email: string | null | undefined): string | null {
  const trimmed = email?.trim()
  if (!trimmed || isEmbeddedPlaceholderEmail(trimmed)) return null
  return trimmed
}
