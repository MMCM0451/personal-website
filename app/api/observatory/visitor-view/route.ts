import { NextRequest, NextResponse } from 'next/server'
import { signedInOwner, visitorCookie } from '@/lib/observatory/auth'

export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!await signedInOwner()) return new Response('Owner sign-in required.', { status: 401, headers })
  const origin = process.env.OBSERVATORY_SITE_ORIGIN ?? 'https://www.maxma.me'
  if (request.headers.get('origin') !== origin) {
    return new Response('Same-origin request required.', { status: 403, headers })
  }
  const mode = (await request.formData()).get('mode')
  if (mode !== 'enter' && mode !== 'leave') return new Response('Invalid view.', { status: 400, headers })
  const response = NextResponse.redirect(new URL(mode === 'enter' ? '/' : '/observatory', origin), 303)
  response.headers.set('Cache-Control', headers['Cache-Control'])
  response.cookies.set(visitorCookie, mode === 'enter' ? '1' : '', {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: mode === 'enter' ? 8 * 60 * 60 : 0,
  })
  return response
}
