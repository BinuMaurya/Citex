# CITEX PAY

CITEX PAY is a mobile-friendly UPI payment-link project. The GitHub Pages site is the frontend; the Cloudflare Worker is the secure link API.

## Features in this version
- UPI ID, fixed amount, recipient name and optional note.
- Server-stored payment-link records with random, unguessable IDs.
- Link records expire after 30 days.
- Payer page retrieves the amount/payee from the API, not from editable URL query parameters.
- UPI intent handoff to the payer's installed UPI app.
- Payment status remains pending until a real payment provider integration is added.

## Deploy the secure link API

### 1. Create Cloudflare KV
1. Sign in to Cloudflare and open **Workers & Pages → KV**.
2. Create a namespace named `CITEX_PAY_LINKS`.
3. Copy its namespace ID.

### 2. Deploy the Worker
1. Install Node.js and Wrangler, then authenticate:
   ```bash
   npm install -g wrangler
   wrangler login
   ```
2. In the repository, open `worker/wrangler.toml` and replace `REPLACE_WITH_YOUR_CLOUDFLARE_KV_NAMESPACE_ID` with the KV namespace ID.
3. From the `worker` directory run:
   ```bash
   wrangler deploy
   ```
4. Copy the Worker URL, usually `https://citex-pay-api.<your-account>.workers.dev`.

### 3. Connect GitHub Pages to the Worker
1. Open the repository's `app.js`.
2. Set `API_BASE` to your Worker URL, for example:
   ```js
   const API_BASE = "https://citex-pay-api.<your-account>.workers.dev";
   ```
3. Commit the change. GitHub Pages will redeploy the frontend.

For production, replace `ALLOWED_ORIGIN = "*"` with your exact GitHub Pages origin in Worker settings/config, and add rate limiting/abuse protection.

## Important payment limitations
This API makes the requested amount and recipient UPI ID tamper-resistant within CITEX PAY's link page by storing them server-side. It does **not** force every UPI app to prevent amount editing after the UPI intent opens. UPI app behavior is controlled by the app/bank.

This is not yet a live payment gateway. The Worker currently has no gateway order creation, signed webhook verification, or bank-confirmed status endpoint. The page must not show "successful" until an approved payment provider confirms the transaction server-side. A provider account, merchant onboarding and API credentials are required. Arbitrary third-party UPI IDs may need an approved marketplace/split-settlement arrangement; do not assume a standard merchant account can route funds to any VPA.

Never collect or store a UPI PIN or OTP. The payer enters the PIN only inside their trusted UPI app. A website cannot prevent the payer from closing the tab or guarantee Google Pay specifically opens.
