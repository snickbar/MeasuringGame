# Error reporting

Errors that happen on players' phones are sent to the Firebase Realtime Database at `errors/<yyyy-mm-dd>/<id>` so a bug nobody mentioned still gets found.

- **What is sent**: the error message, a trimmed stack, where it happened (file:line), the app version (from `app-version.json`), `web` or `app`, the screen that was open, the mode and room phase, a shortened browser string and a short one-way tag of the install (not the profile id). Any 32-character profile id and any URL query string is removed first (`anim/error-report.mjs`).
- **What is not sent**: names, room codes, coins, anything from a profile.
- **Limits**: the same error once per session, at most 4 a minute and 15 a session, and harmless noise (lost connection, `ResizeObserver`, extension errors, cross-origin "Script error.") is ignored.
- **Dev machines**: nothing is sent from localhost or 127.0.0.1 unless the address has `?errlog`.
- **Rules**: `database.rules.json` lets a phone add one report with short fields and never read or change any. **Deploy the rules** (`firebase deploy --only database`) or the reports are refused.

## Reading them
1. Firebase console > Realtime Database > Data > `errors` > the three dots > Export JSON.
2. `node scripts/summarize-errors.mjs errors.json` groups them, most common first, with how many phones, which screens and which versions.

## Not covered yet
- Native Android crashes (the app closing itself) never reach this logger because the web page is already gone. Add Firebase Crashlytics to the Android app before launch (`docs/pre-launch.md`).
- Anyone can write reports, so a script could fill the log. Turning on Firebase App Check (see pre-launch) limits writes to the real app.
- Old reports are never deleted: clear old days from the console now and then.
