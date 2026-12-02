function matchesOwner(email: unknown) {
  const owner = process.env.OBSERVATORY_OWNER_EMAIL?.trim().toLowerCase()
  return Boolean(owner && typeof email === 'string' && email.toLowerCase() === owner)
}

export function googleOwnerSubject(
  account: { provider: string; providerAccountId: string } | null,
  profile?: { email?: string; sub?: unknown; email_verified?: unknown },
) {
  if (account?.provider !== 'google' || !profile || profile.email_verified !== true) return null
  if (!matchesOwner(profile.email) || !account.providerAccountId || profile.sub !== account.providerAccountId) return null
  return account.providerAccountId
}

export function sessionOwnerSubject(token: { googleOwnerSubject?: unknown; email?: unknown }) {
  return matchesOwner(token.email) && typeof token.googleOwnerSubject === 'string'
    && token.googleOwnerSubject ? token.googleOwnerSubject : null
}
