# Observatory deployment contract

The private Observatory uses dynamic Next.js pages and a same-origin server proxy. Public website builds contain interface code only. Research, snapshots, migration checkpoints, owner identity configuration and secrets belong outside this public repository.

## Server environment

- `NEXTAUTH_URL`: exact HTTPS deployment origin. Use the canonical `https://www.maxma.me` in production.
- `NEXTAUTH_SECRET`: independent session encryption secret, generated and bound by the owner.
- Set `OBSERVATORY_GOOGLE_CLIENT_ID` and `OBSERVATORY_GOOGLE_CLIENT_SECRET` from the site's Google web client. Its production redirect URI is `https://www.maxma.me/api/auth/callback/google`.
- Set `OBSERVATORY_OWNER_EMAIL` to the single permitted Google address in the server environment.
- Set `OBSERVATORY_BACKEND_SUBJECT` to the existing research ledger's owner ID. This is a service-to-service identifier.
- `OBSERVATORY_SITE_ORIGIN`: exact origin allowed to submit browser mutations.
- `OBSERVATORY_API_URL`, `OBSERVATORY_SERVICE_SECRET`: HTTPS backend origin and server-only signing secret. Never use a `NEXT_PUBLIC_` prefix.

Use separate backend databases, object buckets and service/session secrets for staging and production. Branch-scoped preview variables must reference staging. Preserve Vercel preview authentication; research additionally requires the owner session. Do not run migrations from a Vercel build.

Google sign-in requests `openid email`. The server requires Google's verified email claim to match the owner and checks the Google account subject before issuing an owner session. Sessions use secure, host-only, HttpOnly, SameSite=Lax cookies. Browser mutations require the exact origin. The proxy forwards a two-minute service credential with a fixed audience.

The signed-in owner can select **View public site** and browse as a visitor. During preview the server serves the public Observatory entry and denies private API requests. Open Observatory and select **Return to private workspace** to resume the owner session. The research library lives at `/observatory/library`. Previous library bookmarks redirect there.

## Validation

Run `npm run typecheck`, `npm run build`, `node --import tsx --test tests/observatory/owner-identity.test.ts`, `npm run test:rift` and `npm run verify:rift-data`. With the production server running, run `node scripts/verify-observatory-privacy.mjs`. Set `OBSERVATORY_TEST_URL` for a deployed host. The owner HTTP fixture accepts `ownerEmail` in its configuration or `OBSERVATORY_OWNER_EMAIL` in its environment. Verify the account chooser, consent, visitor preview and logout in a browser.

The backend repository owns complete migration, reconciliation, encrypted backup and restoration tooling. Native rows, original IDs/hashes, immutable snapshots, reviews, source policies/cursors, briefs and every raw object must reconcile. Active lease credentials are reset, rather than copied. A static SQLite analysis download is insufficient.

## Release gates

1. Inspect the protected preview and verify owner access with isolated staging data.
2. Complete full source export/import reconciliation and restore the independent encrypted backup into fresh storage.
3. Verify the local model worker against independently reviewed groups. Model proposals remain unaccepted until reviewed; record any missing benchmark evidence.
4. Keep automatic collection paused on the original site and the destination. Reconcile the final data and evidence files against the source before retiring it. The separate encrypted backup schedule continues to protect the destination.
5. Publish the verified branch and check the canonical site, including existing public and Rift routes. Record deployment, migration and model-validation results separately.

A production UI deployment does not itself establish that migration or scheduler cutover is complete. Pending model batches and failed collection must remain visible. Personal fit stays unassessed when profile evidence is incomplete.
