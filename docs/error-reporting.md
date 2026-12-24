# Error reporting

Errors that happen on players' phones are sent to the Firebase Realtime Database at `errors/<yyyy-mm-dd>/<id>` so a bug nobody mentioned still gets found.

- **What is sent**: the error message, a trimmed stack, where it happened (file:line), the app version (from `app-version.json`), `web` or `app`, the screen that was open, the mode and room phase, a shortened browser string and a short one-way tag of the install (not the profile id). Profile ids, account ids, room codes (including inside database paths such as `/rooms/ABCD/...`) and any URL query string are removed first (`clean()` in `anim/error-report.mjs`, with the same list in `anim/early-errors.js`).
- **What is not sent**: names, room codes, account ids, coins, anything from a profile.
- **Limits**: the same error once per session, at most 4 a minute and 15 a session, and harmless noise (lost connection, `ResizeObserver`, extension errors, cross-origin "Script error.") is ignored.
- **Dev machines**: nothing is sent from localhost or 127.0.0.1 unless the address has `?errlog`.
- **Rules**: `database.rules.json` lets a phone add one report with short fields and never read or change any. **Deploy the rules** (`firebase deploy --only database`) or the reports are refused.

## Errors during startup
`anim/early-errors.js` loads first, before any other script, and catches errors (including a script file that fails to load) until the game's reporter starts; the reporter then reports them. If the game has not finished starting 25 seconds after the page opened, and the page stayed on screen the whole time, it sends what it caught itself (same fields, same list, marked `d: startup`) plus one "The game did not finish starting" report: that is a blank-screen crash. Checked by `node scripts/verify-early-errors-browser.cjs`.

## Reading them
1. Firebase console > Realtime Database > Data > `errors` > the three dots > Export JSON.
2. `node scripts/summarize-errors.mjs errors.json` groups them, most common first, with how many phones, which screens and which versions.

## Not covered yet
- Native Android crashes (the app closing itself) and "app not responding" freezes never reach this logger because the web page is already gone. For installs from Google Play (closed testing included) Play Console shows them under Android vitals > Crashes and ANRs, with no extra code. Crashlytics would only add detail on top of that.
- Anyone can write reports, so a script could fill the log. Turning on Firebase App Check (see pre-launch) limits writes to the real app.
- Old reports are deleted after 90 days by the daily job (`scripts/cleanup-old-data.mjs`).
