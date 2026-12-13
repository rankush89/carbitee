# Oorderit v5.0 — Private Cloudflare showcase

Full-stack demo of QR-based car-side food ordering, based on Oorderit v4.2. Red **oorder**, white **it**, black navigation. Demo only: no money is charged, no SMS is sent. Do not use actual customer details, financial data, business documents, or personal photos in this shared demo.

## 1. Run locally immediately (no dependencies or API keys)

Use Node.js 22.16+ for the built-in local server and tests. For Cloudflare CLI 1.0, use the latest supported Node.js LTS (prefer latest Node 24 LTS).

```sh
cd oorderit-web
npm start
```

Open http://localhost:3000. The local server creates `data/db.json` automatically. To test:

```sh
npm test
```

## 2. Deploy a private demo to Cloudflare

Use the Cloudflare CLI (`cf`), not a Pages-only static upload. The Worker hosts both the site and API, and a SQLite-backed Durable Object persists demo state. No separate D1, KV or R2 setup is required for this small demo. Cloudflare creates the Durable Object namespace through the config. Usage is subject to your plan's limits. The Cloudflare Worker uses an independent fresh dataset: it does NOT import your local JSON file or previous demo orders.

### Install dependencies

```sh
npm install
npx cf auth login
```

Create a private secret file:

```sh
cp .dev.vars.example .dev.vars
```

Edit `.dev.vars` and replace the example value with a unique strong password of at least 16 characters. Never commit this file or share it publicly. To generate one on Mac: `openssl rand -hex 24`. The Worker fails closed when no valid secret exists. The username for the external browser password prompt is **demo**; the password is the value of `DEMO_ACCESS_KEY`.

### Test in the Workers runtime before publishing

```sh
npm run dev
```

Use the localhost URL displayed by Cloudflare, authenticate using the showcase access key, then test the flows below. Stop the dev server before deployment. Build and deploy:

```sh
npm run build
npm run deploy -- --secrets-file .dev.vars
```

The CLI prints the deployed URL, normally `https://oorderit-showcase.<your-subdomain>.workers.dev`. Open the actual URL printed by your deployment, not the example. If the deployment prompts for account selection or resource creation, select your intended account and confirm. The first authenticated API request seeds the demo database. Keep the access key private and share it only with your intended reviewers. The password gate covers HTML, static resources and APIs. Do not remove it while using the shared OTP and demo credentials.

To add the custom domain, first verify your `oorderit.com` zone is active on the same Cloudflare account. In Dashboard → Workers & Pages → oorderit-showcase → Settings → Domains & Routes → Add → Custom domain, use `demo.oorderit.com` (recommended). Avoid conflicting DNS records and do not replace your main site unless intended. Cloudflare provisions the HTTPS certificate for a custom domain. QR codes automatically use the actual HTTPS origin of the incoming request; they do not use the old localhost URL. No code changes or secrets are needed to switch from workers.dev to the demo subdomain.

## 3. Five application accounts (after the shared showcase access gate)

| Role | Login | Password or demo OTP |
|---|---|---|
| Admin | admin@oorderit.demo | Admin@12345 |
| Customer 1 | 9876543210 | 123456 |
| Customer 2 | 9876543211 | 123456 |
| Shop 1 – The Tandoori Lane | partner@oorderit.demo | Partner@12345 |
| Shop 2 – Momo Junction | partner2@oorderit.demo | Partner2@12345 |

Paths relative to the deployed URL:
- Customer: `/#/login`, browse at `/`.
- Restaurant: `/#/partner/login`.
- Admin: `/#/admin/login`.

Use different browser profiles to run two accounts of the same role simultaneously; different roles have separate cookies in one profile. The external HTTP Basic password prompt is separate from application accounts. It may reappear in a new browser profile or on a phone scanning a QR.

## 4. Suggested five-minute showcase

1. Open the home page on a mobile browser and select The Tandoori Lane. Add one Paneer Tikka Roll, one Chicken Tikka Roll and one Masala Fries: subtotal ₹500, restaurant discount ₹50, total ₹450 (fresh seed).
2. Enter sample car/parking details, verify a demo phone with code 123456 and choose default **Book now**. The simulated booking collects ₹5.31, leaving ₹444.69 at handover; full payment is also available. No money moves. Platform commission is ₹4.50 on the final order value, illustrative taxes and gateway assumptions only.
3. Open shop 1's dashboard in another tab. Both customer and restaurant should see the same preparation deadline. Mark Preparing → Ready, then confirm the balance and mark Delivered.
4. Open the second shop dashboard to show independent access. Shop 2 does not see shop 1's orders.
5. Open restaurant registration. Enter sample details, capture GPS using the browser (permission and HTTPS required), use the **Sample menu** or paste text, correct missing prices/diet and upload a JPG, PNG or WebP for every item (up to 1 MB each). Submit. Open admin portal, review and approve. The approved restaurant appears on the customer home page. Download its QR code.

Live AI document extraction is intentionally disabled in the hosted showcase; sample import and text parsing are supported. GPS reports browser coordinates, not independently verified location. Use sample/non-sensitive coordinates in test environments and avoid collecting real personal location data from reviewers.

## 5. Architecture and limitations

- `public/` contains the existing responsive frontend. `scripts/build-assets.mjs` generates `worker-assets.mjs` from those files. All static content is bundled so the shared access gate cannot be bypassed by an asset route. Rebuild before deploy after edits.
- `core.mjs` contains the shared API, authentication, validation, order pricing, GPS, QR and restaurant/admin logic.
- `server.mjs` runs the local Node HTTP server using the original JSON database. `worker.mjs` adapts the same API to Fetch and stores the dataset in a single SQLite-backed Durable Object, using serialized requests and atomic chunked snapshots. Demo data is capped at 24 MiB; images are inline, not production object storage. On storage failure the response fails instead of pretending a mutation succeeded.
- `cloudflare.config.ts` defines the Worker, the Durable Object and required secret. `vite.config.ts` enables Cloudflare's Vite plugin. Use `npm run dev` and `npm run deploy` (cf CLI 1.0), not a static Pages upload.
- Demo mode is clearly indicated, and there is no real OTP, real payment, or paid AI API in the hosted runtime. Fixed OTP, known application passwords, simplified image validation and single-store architecture are for small private demonstrations only. Do not expose to the public or accept genuine orders. Production requires real authentication, abuse protection, secure payment webhooks and settlement, licensing/compliance, proper SQL schema/object storage and security review.
- If upgrading a local project: back up and copy your local `data/` directory and `.env` only into your own local instance. Never upload real customer records into this showcase. Old CarBite demo login aliases continue working locally and in the seeded showcase.

## 6. Verification

`npm test` ran successfully on Node 22.16: 26 tests (21 existing tests and five additional hosted-handler tests using Node SQLite as a Durable Object SQL/storage adapter). The tests cover authentication, role boundaries, default booking, pricing, simultaneous duplicate submissions, matching timers, storage restart persistence, approval, GPS, food images and the access gate. This is not a real workerd runtime test. This build environment has no npm registry access, so Cloudflare CLI installation, `cf dev`, actual Cloudflare bundling/deployment and custom domain connection could not be executed here. Run `npm run dev` on your Mac as the deployment smoke test before publishing. No live URL is claimed. See `README-v4.2.md` for the prior local documentation; v5 instructions supersede its deployment-related notes.

Official references:
- https://developers.cloudflare.com/cf/get-started/first-worker/
- https://developers.cloudflare.com/cf/projects/
- https://developers.cloudflare.com/cf/projects/cloudflare-config/
- https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/
