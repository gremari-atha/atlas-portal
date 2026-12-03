# Atlas Portal

Public tenant storefront. It uses the existing Go `atlas-api`; there is no
customer login or separate frontend backend.

## Local checks

```sh
bun install --frozen-lockfile --ignore-scripts
bun run test
bun run typecheck
bun run build
bun run lint src
```

Exact dependencies are pinned in `package.json` and `bun.lock`. `vite.config.ts`
disables dotenv loading. The API prefix is always same-origin `/_portal-api/v1`;
do not inject tenant integration keys or provider origins into this bundle.

Real-browser tests live in `../atlas-api/tools/portal/` and exercise the built SPA
over disposable HTTPS with real PostgreSQL/TimescaleDB/Redis and a synthetic
Notipay HTTP provider. Run their required unfiltered gate from `atlas-api`:

```sh
python3 tools/portal/stack.py
```

That command requires Docker plus the browser runner dependencies installed in
`atlas-api/tools/portal/browser`. It is not a live-payment test. Actual proxy,
deployment and backup/restore configuration belongs to CP12 in
`../.scratch/atlas-portal/`.

## Boundaries

- Routes are `/{slug}`, `/{slug}/listings/{listingId}` and
  `/{slug}/checkouts/{checkoutId}`. Checkout UUIDs are not bearer credentials.
- AP claims go only in JSON bodies, never URLs or router/query-cache keys.
- The origin-wide Web Lock coordinates installation of the persistent
  HttpOnly/Secure anonymous browser cookie. Unsupported browsers are read-only.
- Only the customer name is recalled locally, after Atlas fulfillment succeeds.
  Credentials, AP, inbox and OTP remain in memory; no persistent query cache.
- Server authorization owns the fixed account window. Local monotonic clocks
  conservatively hide expired QR/OTP/account data, including offline views.
- Business mutations are not automatically retried. Lost checkout responses
  offer read-only active-checkout recovery. Uncertain/failed fulfillment offers
  support, not another account creation.
- UI tokens and selected primitives are copied from the tenant dashboard; its
  auth shell is intentionally not shared. Sensitive context is outside split
  route modules to preserve a single provider identity.
