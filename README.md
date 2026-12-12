# Oorderit — Red & Black Web MVP (v4.2)

A functional local web application based on the original CarBite Figma design: https://www.figma.com/design/GugGB0IOOpR3r7QCTKAyoi

## What's new in v4.2

- Updated the wordmark: `oorder` in red (#FF454D), `it` in white (#FFFFFF), on the existing black (#111113) header. The footer now uses the same black background and split wordmark; the hero illustration's printed label matches. The double-o favicon and all existing functionality, data and demo accounts are unchanged.

## What's new in v4.1

- Renamed CarBite to Oorderit throughout the app, including the wordmark, page title, illustration, QR download names and documentation. Added a red double-o favicon. The domain is `oorderit.com` (not deployed by this release).
- The three known demo email accounts migrate to `@oorderit.demo` if the new address is not already in use. Existing passwords, user IDs, restaurant ownership, orders, sessions and browser cart/checkout keys are preserved. Old demo email addresses remain login aliases; other registered users' emails are not renamed. New order references begin with `OO-`; historical references are unchanged.
- Payment and SMS remain demo-only; no production service is enabled by the rename. Keep `PUBLIC_URL` unset for local testing; set it to the public HTTPS domain only after a secure production deployment.

## Features introduced in v4

- Restaurant GPS capture: during onboarding or under Restaurant → Settings, select **Detect my location** and grant browser location permission while at the restaurant. Latitude and longitude are captured automatically with accuracy and a timestamp; the UI has no editable coordinate fields. Enter street address/landmark and pickup/parking instructions manually. The captured coordinates survive the menu review step. New applications cannot be submitted without a valid GPS payload; older pending applications must detect their location in Settings before approval. Existing approved restaurants remain available. Sample restaurants have explicitly labelled demonstration coordinates until replaced with a real capture.
- The admin review displays location capture information and accuracy. The server validates the coordinates and source shape, but browser location can be inaccurate or spoofed; it is not verified proof of a restaurant's physical address. Use HTTPS on a phone or localhost on the development computer. A plain HTTP LAN address will not normally permit geolocation. Permission denial, unavailability and timeout show recovery messages. No external geocoding service is required.
- Five demo login accounts: one admin, two mobile/OTP customer identities and two independent restaurant owners. The second owner manages Momo Junction; the first continues to manage The Tandoori Lane. Existing user accounts and data are retained during upgrade. Use separate browser profiles for each same-role account because cookies are role-specific, not account-specific. For seeded customer accounts, the OTP remains 123456 (demo only).

## Features retained from v3

- Food images: upload or replace one image per item during onboarding review or in the restaurant's Menu & discounts tab. JPG, PNG or WebP, up to 1 MB each; the browser checks decodability, and the server checks format, size and file signature. Missing or invalid images block new-item saves and new restaurant approvals. Demo dishes use bundled illustrative SVGs, not restaurant photos. Images are stored as data URLs in the local JSON database (15 MB aggregate request limit); production should use object storage and full server-side image decoding and sanitization.
- Approval: separate role sessions prevent a partner login from replacing the admin login. Admin can refresh applications, inspect food images, confirm review and approve; the partner can edit or resubmit a pending application. Exact cause of any failure on your computer cannot be established without its logs/data.
- OTP: enter mobile number → request code → verify → automatically create or reuse a customer account → return to checkout with cart, car details and selected payment option intact. Refreshing the OTP page preserves the active flow in session storage. Resend has a 30-second cooldown; codes expire after five minutes, with at most five attempts and one-time consumption. Demo OTP is **123456**; no real SMS is sent. Do not use this for production authentication.
- Timer: preparation time is configurable in Restaurant → Settings (1–120 minutes). The initial default is the upper end of the restaurant's advertised preparation range (15 minutes for Tandoori Lane, 20 minutes for a newly onboarded restaurant). A confirmed order snapshots its deadline and is not affected by later settings changes. Customer and restaurant timers use the same deadline, with a server clock offset to reduce device-clock drift. Status is polled every three seconds in visible order views. Countdown reaches overdue if food is not marked ready, and stops when ready, cancelled or delivered.

## Upgrade from v3, v4 or v4.1 without losing your local data

1. Stop the previous server (Ctrl+C). Back up the entire old project, especially `data/db.json` and `.env`.
2. Extract v4.2 into a separate location. Copy your old `data/` folder and `.env` (if present) into the new `oorderit-web` folder. If `DATA_FILE` is customised, ensure the new server uses the intended database path. Do not run both versions against the same JSON file.
3. Run `npm start`. On first startup the app migrates known demo email addresses and adds the second demo shop login and customer accounts without replacing existing credentials, and fills demo dish illustrations, adds preparation defaults and backfills deadlines for existing orders. Old non-demo items without photos are not publicly orderable until you upload images. Existing pending restaurants with missing images must complete them through Restaurant → Menu & discounts before approval. Existing pending restaurants must also capture their GPS location in Settings.
4. Refresh your browser and sign in again if prompted. New role-specific cookies support independent portal sessions.

## Quick start (Mac, Windows, Linux)

Requires Node.js 22.16+ and npm. No external npm dependencies or install step.

```sh
cd oorderit-web
npm start
```

Open http://localhost:3000. The server binds to localhost by default. Data is seeded at first startup and persisted in `data/db.json`. Stop the server before deleting the data folder to reset the demo. Run `npm test` to execute isolated API integration tests.

## Try the customer flow

1. Open Home, select The Tandoori Lane, add one Paneer Tikka Roll, one Chicken Tikka Roll, and one Masala Fries. The ₹500 subtotal receives a ₹50 discount.
2. Continue to checkout. Enter a demo Indian mobile number (e.g. 9876543210) and car/parking details. Verify using **123456**. An account is created or signed in automatically, and the cart remains intact.
3. Book now is selected by default; full payment is also available. All payments are simulated. Customer pays ₹450 in total, with no extra checkout charges.
4. Track the order. My Orders lists past orders associated with the verified demo account. The customer countdown and restaurant Orders countdown use the same persisted server-side `readyAt` timestamp, tick once per second, and automatically refresh order status every three seconds while the page is visible. When a restaurant marks food ready, the timer stops; if time runs out first, an overdue indicator appears.

## Demo accounts

| Role | Route | Email / password |
| --- | --- | --- |
| Admin | http://localhost:3000/#/admin/login | admin@oorderit.demo / Admin@12345 |
| Customer 1 | http://localhost:3000/#/login | 9876543210 / OTP 123456 |
| Customer 2 | http://localhost:3000/#/login | 9876543211 / OTP 123456 |
| Shop 1 — The Tandoori Lane | http://localhost:3000/#/partner/login | partner@oorderit.demo / Partner@12345 |
| Shop 2 — Momo Junction | http://localhost:3000/#/partner/login | partner2@oorderit.demo / Partner2@12345 |

Customer, restaurant and admin sessions now use separate cookies. You can keep all three portals open in different tabs of the same browser. Two restaurants or two customers in the same browser profile still share their respective role session; use separate profiles to test multiple owners/customers simultaneously. Bun & Brew remains a sample public listing without a dedicated demo owner login.

## Restaurant and admin flow

- Partner dashboard: required per-item food image uploads, menu editing, availability, percentage/fixed order discounts, incoming order status, settlement estimates, downloadable scannable QR, business profile.
- Onboarding: register a restaurant, use sample menu extraction, paste text or upload menu if AI is configured. Review each item, fill missing prices and diet, upload at least one food image per item, confirm and submit. The submitted restaurant is hidden from public discovery until approved.
- Admin: pending applications, document-field/menu review, approval/request changes/suspension, restaurant list, order records and simulated payment totals. License format validation is not live FSSAI verification. Requested changes and pending applications remain visible to partners, who can edit menu items, attach missing images, and resubmit for review. Admin must tick the review confirmation before approving. The restaurant becomes discoverable immediately after approval; the customer home fetches fresh listings on navigation. Admin can use Refresh applications and the Restaurants tab to verify approval.
- QR: uses the current host (or optional `PUBLIC_URL`) and opens a restaurant's menu directly. Localhost QR codes work only on the host computer; use a trusted accessible development host for phone testing. Do not expose this demo to the public with demo credentials.

## Payment calculations (integer paise)

| Example | Amount |
| --- | ---: |
| Original order | ₹500.00 |
| Restaurant-funded discount | −₹50.00 |
| Customer's final price | ₹450.00 |
| Oorderit commission (1%) | ₹4.50 |
| Assumed payment processing (2%) | ₹9.00 |
| GST on processing (18%) | ₹1.62 |
| Illustrative restaurant net | ₹434.88 |

The server recalculates prices from the current menu. Checkout requires the expected total and an idempotency key. For the optional Figma booking flow, ₹5.31 (1% fee + illustrative GST) is allocated to pay now, with ₹444.69 due at handover. A restaurant must confirm collecting the balance before marking the booking delivered. Full-payment estimates exclude split fees and GST on commission. Booking and full-payment tax accounting, refund processing, fee allocation and gateway reconciliation must be finalized before live implementation. No real payments, refunds or transfers take place.

## Optional AI extraction

Copy `.env.example` to `.env`, set OPENAI_API_KEY and optionally OPENAI_MODEL, then restart. The upload route sends the selected JPG/PNG/WebP or PDF to the configured OpenAI Responses API using a server-side API key. Only upload menus you are authorized to process; the request may incur charges. Model output is untrusted and must be manually checked. No live AI call was tested in this environment. Without an API key, sample menu and deterministic line-by-line text parsing remain available. The example sample extraction is clearly labelled as sample, not AI output.

## Source structure

```
oorderit-web/
  public/index.html      App shell
  public/styles.css      Responsive red/black design tokens and layouts
  public/app.js          Client router, views, state and API integration
  public/hero.svg        Local replacement illustration
  server.mjs             HTTP APIs, local storage, auth, payments and QR
  tests/flows.test.mjs    Node integration tests
  vendor/QRCode/        Vendored QR encoder (see source notices and license)
  .env.example           Optional server config
```

This version uses dependency-free JavaScript/CSS and Node HTTP APIs because installing React/Next.js packages was blocked by the package registry network restriction. The previously created Figma screenshots and design details were used because the fresh Figma API export hit the Starter plan tool limit. The homepage hero is a local illustration instead of the unavailable original Figma photo; restaurant image placeholders are retained. It is not a pixel-perfect Figma export. The design uses Inter if installed, otherwise a system font.

## Verification

See `npm test` for the current automated test results, including rebranding and migration tests. They cover prior functionality, GPS validation, independent customers and shops, database migration, GPS capture and error handling. Both JS files pass syntax checks. Browser visual/end-to-end verification could not be completed because the environment blocked Chromium localhost navigation with ERR_BLOCKED_BY_ADMINISTRATOR. Use the steps above for manual visual verification.

## Before production

This is a local demo, not production-ready or publicly deployed. Replace fixed demo OTP/seed passwords with an SMS provider and secure authentication (rate limits, OTP abuse controls, real MFA and recovery); add private authenticated scanning with quotas and upload security; migrate JSON persistence to a transactional database; add gateway sandbox/live split-settlement webhooks, reconciliation, refunds, and KYC; verify FSSAI, GST and privacy obligations; add restaurant location verification and business hours, production-grade image storage/validation, notifications and customer support. Use Cloudflare/Next.js migration and deployment only after implementing these requirements. QR codes and sample restaurant details are for demonstration. No license status or actual restaurant locations have been verified. Keep real user and vehicle details out of this demo.
# carbite
# carbitee
