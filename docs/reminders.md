# "You're near a store" reminders

A web app can't watch your location in the background, so reminders come from your phone's own automation tools. These fire when you arrive at a store, not only when a bell ringer is there, because kettle locations aren't published.

## iPhone: Shortcuts automation

Do this once per store you visit often (each automation watches one place).

1. Open **Shortcuts** → **Automation** tab → **+** (or **New Automation**).
2. Choose **Arrive**.
3. **Location**: tap **Choose**, search for the store (e.g. "Target Roseville"), and pick it. Leave the radius small.
4. **Time range**: Any Time.
5. Choose **Run Immediately** (and turn off **Notify When Run**), then **Next**.
6. Choose **New Blank Automation**, then add the **Show Notification** action.
   - Text: `Red kettle out front? Open Better Buckets and tap. 🔔`
7. **Done**.

When the notification appears, open Better Buckets from your Home Screen and tap.

Why a notification and not "Open URL": Shortcuts opens links in Safari, and on iPhone a Home Screen web app keeps its tally separate from Safari's. A notification keeps all your taps in one place.

**Turn them off after the season:** in the Automation tab, swipe each one left to delete it, or toggle it off.

### Faster one-press logging (iPhone)

If you'd rather skip opening the app, use Better Buckets in Safari (bookmark it) instead of from the Home Screen. Then your Shortcuts can use **Open URLs** with:

```
https://roocase.github.io/better-buckets/?tap
```

That logs a tap the moment it opens. Bind that same shortcut to **Back Tap** (Settings → Accessibility → Touch → Back Tap) or the **Action Button**. Pick one way (Safari or Home Screen) and stick to it, since each keeps its own tally.

## Android: Tasker (or MacroDroid)

On Android, a Home Screen web app shares storage with Chrome, so `?tap` links log straight into your tally.

1. **Tasker** → **Profiles** → **+** → **Location**. Drop the pin on the store; radius about 100 m.
2. Task: **Alert → Notify**, title `Red kettle out front?`.
   - Add an action button that runs **Browse URL** with `https://roocase.github.io/better-buckets/?tap`.
3. Repeat per store, or use one profile per area.

You can also long-press the app icon for the built-in **Log a tap** shortcut.

## NFC sticker (either phone)

Write `https://roocase.github.io/better-buckets/?tap` to an NFC sticker (with an app like NFC Tools) and put it on your keychain or phone case. Tapping the phone to the sticker logs a tap. On iPhone this opens in Safari; see the note above.
