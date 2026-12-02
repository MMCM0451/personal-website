import 'server-only'
import { cookies } from 'next/headers'
import { getServerSession, type NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { googleOwnerSubject, sessionOwnerSubject } from './owner-identity'

const production = process.env.NODE_ENV === 'production'
export const visitorCookie = production ? '__Host-observatory-visitor' : 'observatory-visitor'

export function authenticationReady() {
  return ['OBSERVATORY_OWNER_EMAIL', 'OBSERVATORY_GOOGLE_CLIENT_ID',
    'OBSERVATORY_GOOGLE_CLIENT_SECRET', 'NEXTAUTH_SECRET'].every(key => Boolean(process.env[key]?.trim()))
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [GoogleProvider({
    clientId: process.env.OBSERVATORY_GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.OBSERVATORY_GOOGLE_CLIENT_SECRET ?? '',
    authorization: { params: { scope: 'openid email', prompt: 'select_account' } },
  })],
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  cookies: {
    sessionToken: {
      name: production ? '__Host-observatory-session' : 'observatory-session',
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure: production },
    },
  },
  callbacks: {
    async signIn({ account, profile }) {
      return authenticationReady() && Boolean(googleOwnerSubject(account, profile))
    },
    async jwt({ token, account, profile }) {
      if (account) token.googleOwnerSubject = googleOwnerSubject(account, profile)
      return token
    },
    async session({ session, token }) {
      const ownerSubject = sessionOwnerSubject(token)
      return ownerSubject ? { ...session, ownerSubject } : { ...session, user: undefined }
    },
  },
  pages: { error: '/observatory' },
}

export async function signedInOwner() {
  if (!authenticationReady()) return null
  const session = await getServerSession(authOptions) as { ownerSubject?: string } | null
  return session?.ownerSubject ? session : null
}

export async function inVisitorView() {
  return (await cookies()).get(visitorCookie)?.value === '1'
}

export async function ownerSession() {
  return await inVisitorView() ? null : signedInOwner()
}
