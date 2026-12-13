# Better Buckets

Every time you walk past a red kettle bell ringer this holiday season, tap one button. That tap is a pledge of an amount you choose, earmarked for an LGBTQ+-affirming charity instead.

## How it works

1. Open the app on your phone and **Add to Home Screen**.
2. In **Settings**, pick an amount per tap and a charity (or enter your own).
3. Pass a kettle, tap the bell.
4. When you're ready, hit **Give $X now**. The total is copied to your clipboard and the charity's donation page opens. Pay there, come back, tap **I donated it**, and your tally resets.

Taps are batched on purpose: card processing fees eat a big share of a $5 donation, so one $60 gift at the end of December does more good than twelve $5 ones.

## One-press logging

Opening the app at `…/?tap` logs a tap immediately. Use that with:
- The home-screen icon's long-press **Log a tap** shortcut (Android)
- An iOS Shortcut ("Open URL") bound to Back Tap or the Action Button
- An NFC sticker on your keychain or phone case

## Included charities

| Charity | Focus |
|---|---|
| The Trevor Project | Crisis support and suicide prevention for LGBTQ+ youth |
| Ali Forney Center | Housing for homeless LGBTQ+ youth |
| True Colors United | Ending LGBTQ+ youth homelessness |
| Trans Lifeline | Peer support hotline and microgrants for trans people |

Edit `charities.js` to add more.

## Privacy

No accounts, no server, no tracking. Everything lives in your browser's local storage on your device. Export to CSV from **History** if you want a record for taxes.

## Running it

It's a static site with no build step. Locally: `python3 -m http.server`, then open http://localhost:8000.

Hosting: every push to `main` deploys to GitHub Pages through `.github/workflows/pages.yml`. One-time setup: **Settings → Pages → Source: GitHub Actions**. The site lands at `https://roocase.github.io/better-buckets/`. A service worker caches it for offline use.

## Ideas for later

- Truly automatic payment through a donation API (e.g. Every.org or Stripe), which needs a small backend
- Geofence reminders near stores during kettle season
- Shared team totals
