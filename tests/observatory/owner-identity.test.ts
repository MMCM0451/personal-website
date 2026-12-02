import assert from 'node:assert/strict'
import test from 'node:test'
import { googleOwnerSubject, sessionOwnerSubject } from '../../lib/observatory/owner-identity'

test('only the verified Google owner can establish a web session', t => {
  const previous = process.env.OBSERVATORY_OWNER_EMAIL
  t.after(() => {
    if (previous === undefined) delete process.env.OBSERVATORY_OWNER_EMAIL
    else process.env.OBSERVATORY_OWNER_EMAIL = previous
  })
  const email = 'owner@example.invalid'
  const account = { provider: 'google', providerAccountId: 'account-1' }
  const profile = { sub: 'account-1', email, email_verified: true }
  process.env.OBSERVATORY_OWNER_EMAIL = email
  assert.equal(googleOwnerSubject(account, profile), profile.sub)
  assert.equal(googleOwnerSubject(account, { ...profile, email: email.toUpperCase() }), profile.sub)
  for (const invalid of [
    { ...profile, email: 'other@example.invalid' }, { ...profile, email_verified: false },
    { ...profile, email_verified: 'true' }, { ...profile, sub: 'different' },
  ]) assert.equal(googleOwnerSubject(account, invalid), null)
  assert.equal(googleOwnerSubject({ ...account, provider: 'github' }, profile), null)
  assert.equal(sessionOwnerSubject({ email }), null)
  assert.equal(sessionOwnerSubject({ email, googleOwnerSubject: profile.sub }), profile.sub)
  delete process.env.OBSERVATORY_OWNER_EMAIL
  assert.equal(googleOwnerSubject(account, profile), null)
  assert.equal(sessionOwnerSubject({ email, googleOwnerSubject: profile.sub }), null)
})
