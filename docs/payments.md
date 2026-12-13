# Payments: Every.org + confirmation webhook

## How a donation flows

1. You tap **Give $X now**. The app creates a random donation id and opens Every.org with the charity, amount and that id filled in.
2. You pay on Every.org (card, Apple Pay, PayPal, Venmo or bank). Every.org sends the money to the charity and emails you a tax receipt.
3. Every.org calls the **Worker** (in `/worker`) with the donation id and amount.
4. The app asks the Worker "did donation <id> go through?" and, once it has, clears your tally and records the actual amount you gave.

If the Worker isn't set up, everything still works: Every.org sends you back to the app after paying, and the app marks it given. You can always use **I donated it** / **I didn't** by hand.

Why the Worker matters on iPhone: a home-screen web app keeps separate storage from Safari. Every.org's "return to app" lands in Safari, so the home-screen app can't see it. The Worker lets the home-screen app find out on its own the next time you open it.

## What the Worker stores

Only the donation id, amount, charity name and date, kept for 120 days. The webhook also includes your name and email; the Worker drops them and never saves them.

## One-time setup (about 20 minutes)

### 1. Cloudflare Worker (free tier is plenty)

```bash
cd worker
npx wrangler login
npx wrangler kv namespace create DONATIONS     # paste the printed id into wrangler.toml
npx wrangler secret put WEBHOOK_PATH_SECRET    # enter a long random string, e.g. from: openssl rand -hex 24
npx wrangler deploy                            # prints your URL, e.g. https://better-buckets.<you>.workers.dev
node test.mjs                                  # optional local self-test
```

### 2. Every.org Partner Webhook

1. Sign in at https://www.every.org/developer.
2. Create a Partner Webhook with the URL `https://better-buckets.<you>.workers.dev/webhook/<WEBHOOK_PATH_SECRET>`.
3. Copy the webhook token it gives you.

To test without real money, use `staging.every.org` (test card 4242 4242 4242 4242, exp 04/42, CVC 242, ZIP 42424). That needs a staging account and its own webhook.

### 3. Point the app at it

Edit `config.js`:

```js
window.BB_CONFIG = {
  webhookToken: "<token from Every.org>",
  workerUrl: "https://better-buckets.<you>.workers.dev"
};
```

Commit and push; GitHub Pages redeploys automatically.

## Security notes

- Every.org's docs don't describe signing webhook requests, so the Worker relies on the secret in its URL. Keep that URL private.
- The webhook token ends up in the donate link, so it's effectively public. At worst, someone could make your webhook fire for donations they make themselves.
- Status lookups need the random 122-bit donation id, which only your device knows.

## Adding a charity

Add it to `charities.js` with its Every.org slug (from `every.org/<slug>`) or its EIN, e.g. `"12-3456789"`. In the app, **Somewhere else…** accepts the same, or any other donation URL (manual confirmation only).
