# Anti-cheat: what is protected, what is not, and the plan (November 30, 2026)

The game is not live yet, so none of this blocks playtesting. This is the checked list behind the pre-launch item "Anti-cheat: lock profiles to their owner".

## What protects a profile today
- A guest profile lives at `profiles/<deviceId>`, where the device id is a random 32-character secret that never leaves the phone: it is not written into rooms (players there get a random per-room id) and leaderboards list a guest under a one-way hash of it (`boardId`, `scripts/verify-board-id.mjs`). So nobody can find another player's profile key from the database or the leaderboards.
- Profile saves carry a `_writeVersion` that the database rules check (`scripts/verify-profile-write-rules.mjs`), so two phones or a retry cannot overwrite or double-pay a balance.
- Leaderboard entries have value limits in the rules (a Daily score above 300, a Survival run above 5000 and so on are refused) and can only be written once per day or month.

## What is not protected (the real gaps)
1. **A player editing their own profile.** The app is the only thing that decides coins, unlocks, levels and receipts, and `profiles/<id>` accepts any change from whoever holds the id. A modified app (or a direct database call using their own id) can give itself any balance. Rules cannot tell a real reward from a fake one.
2. **The id is a bearer password.** Whoever gets the 32 characters (a backup, a screenshot of debug info, malware) is that player. There is no sign-in behind it for guests.
3. **Rooms accept writes from anyone who knows the 4-letter code.** `rooms/$roomCode` is writable by any client; a modified app can rewrite another player's score or answers in a room it joined, or in one it guessed. Host-authoritative game logic runs inside the host's browser.
4. **Leaderboards trust the submitted score**, within the rule limits. A cheater can post the maximum.
5. **Supporter fields** (`supporterUntil`, medal, name color) are written by the app. Already on the launch list: write them only from a verified purchase receipt on a server.

## Plan, in order
**Stage 1 - lock each profile to its owner (no running cost, needs a Firebase console setting).**
- Turn on Anonymous sign-in. Every install signs in once (persisted after that) and gets a uid.
- New `owners/<deviceId>` node: written once with the uid, never changed (`!data.exists() && newData.val() === auth.uid`).
- Profile rules: a write is allowed only when `owners/<id>` equals the writer's uid. During the roll-out also allow the old rule when no owner is recorded yet, so every existing tester claims their profile on first launch; then remove that fallback.
- Same rule for the guest leaderboard entries (`h: 1`) so a hash cannot be overwritten by someone else.
- Offline stays working: the sign-in only has to succeed once; saves already queue locally and merge later (`scripts/verify-offline-quick-browser.cjs`). A brand new install that is offline simply claims its profile when it first gets a connection.
- **Deploy order matters:** ship the app update first (it claims and signs in), wait until testers have updated, then deploy the stricter rules. Deploying the rules first would lock everyone out.
- The rules have to be run against the emulator (`npm run test:db-rules`, `npm run test:profile-rules`) on the owner's PC, since the emulator cannot be downloaded in the cloud workspace.

**Hazards found when scoping the app side of stage 1 (November 30) - read before building it.**
- Sign-in is only set up inside the Android app (`if (isNativeApp)` creates `auth`). The website would need `initializeAuth` too.
- The existing sign-in code assumes any signed-in user is a Google account: `onAuthStateChanged` re-points the whole app (`deviceId`, profile watcher) at `user.uid`, and the starter-award code (`grantStarterAchievements`) refuses to run when `auth.currentUser.uid !== profileId`. A hidden anonymous user would trigger both. Every use must first learn to ignore anonymous users (`user.isAnonymous`).
- Leaving a Google account (`firebaseSignOut`) would sign in a brand new anonymous user. That uid is not the one that claimed the guest profile before the Google sign-in, so the guest profile on that phone would be locked out. It needs a re-claim path (for example: while signed in with Google, record that account as a second allowed owner of the guest profile; or link the anonymous user to the Google account instead of replacing it).
**Built so far (November 30) - steps 1 and 2 of that order are in the app.**
- `realUser(u)` in index.html: the hidden anonymous user is ignored by `onAuthStateChanged`, `grantStarterAchievements` and the sync diagnostic, so it never looks like a Google account. `auth` is now created on the website too (before, only inside the Android app).
- `claimGuestOwner()`: when online, with no Google user and no sign-in/out running, it signs in anonymously (no screen, no info) and writes `owners/<localDeviceId> = uid` once; the uid is cached in `mg_owner_uid`. It runs 3s after the first signed-out auth state, after a Google sign-out, and on `online`. Offline, sign-in switched off, or any error means it quietly skips; it never blocks play and joining a room never needs it. If the profile is already owned by another anonymous uid it only logs a warning.
- `database.rules.json` has a harmless `owners` node (readable/writable only by a signed-in user for a 32-hex id, written once to the writer's own uid). The profile rules are unchanged, so nothing can lock anyone out yet.
- Test: `npm run test:owner-claim` (claim written, guest label unchanged, nothing claimed when the console switch is off).
- Guest vs account (decided Nov 30): they stay separate. Signing in moves guest progress into the account and retires the guest copy (no duplicate coins). Signing out starts a fresh guest game; the account is untouched. The app now shows a Guest / Sign in chip on Home plus a red ! on Settings (guests, Android app), asks once at first launch (`mg_acctChoice`), confirms before sign-out, and never pays the guest Welcome bonus again on a phone that has been signed in before (`mg_everSignedIn`). Tests: `test:account-chip`, `test:account-choice`, `test:signout`.
- Still to do: real-phone test of Google sign-in and sign-out, the sign-out re-claim path (a sign-out gives a NEW anonymous uid), deploy, console switch, wait for updates, strict rules + emulator tests on the owner's PC.

- Order of work: (1) make all sign-in code anonymous-safe and test the Google flows on a real phone, (2) add the owner claim, (3) deploy the app, (4) turn on Anonymous sign-in in the Firebase console, (5) wait for testers to update, (6) deploy the strict rules with the emulator tests run on the owner's PC.
- Because of this it is a focused pre-launch task with real-device testing, not something to slip in beside other changes.

**Stage 2 - make the server the judge of money (needs the Blaze plan and Cloud Functions).**
- Coin rewards, purchases, level/AP grants and supporter status are granted by a function that checks the evidence (a verified Play receipt, a finished game recorded in the room), not by the phone.
- Daily, Monthly and Survival scores are re-checked against the recorded guesses before they are listed.
- This is also what real billing needs, so do it together with it.

**Rooms: sign-in switch (built November 30, 2026).**
- Rooms used to be open to anyone who knew a 4-letter code, signed in or not. `database.rules.json` now has a switch the owner controls from the Firebase console: `config/requireAuth`. Missing or `false` = rooms work exactly as before. `true` = only a signed-in user (every phone signs in quietly as anonymous, Google accounts count too) can read, create, change or delete a room. Clients cannot write `config`, so a player can never flip it.
- Because it is a switch, the rules can be deployed at any time without locking anyone out. The order is: deploy the app update (it waits a few seconds for the quiet sign-in before creating or joining a room: `ensureRoomSignIn`), wait until testers have it, create `config/requireAuth = true` in the console (Realtime Database > Data), play a game on two phones. If anything goes wrong, set it back to `false` and rooms open up again at once.
- Test: `npm run test:room-auth-rules` (emulator, run on the owner's PC; the switch off/on, signed-out blocked, signed-in allowed, clients cannot flip it). `npm run test:db-rules` still passes unchanged because the switch is off in it.
- What this stops: scripts and strangers who are not running the app guessing room codes and writing into rooms. What it does not stop: a player in the same room using a modified app (every player there is signed in). Pair it with App Check (Play Integrity, pre-launch list) so only the real app gets in.

**Why "own-node" room rules are a bigger job than they look (mapped November 30, 2026).** The game writes to a room from about 90 places, and roughly 45 of them are whole-room transactions or multi-path updates that any player runs, not just the host: leaving and host handover (`finishRoomDeparture`), kicks and kick challenges, High Stakes picks and acts (`hsActs`), reward collection (`rewardCollected`), team changes, pause and resume, avatar look updates (read, modify and write the player's own node). A rule that says "you may write only your own player node and only the host may change phase or round" would reject several of those on purpose-built paths (a player removing a departed host, the next host taking over, one player changing another's team). Doing it safely means redesigning those flows so each player writes only their own keys and a single referee (the host or, better, a Cloud Function) decides phase and scores. That is the Stage 3 work below and should be done together with the Stage 2 server, not squeezed into rules alone.

**Stage 3 - rooms.** Give each room a host uid and have players write only their own node (`players/<pid>/guess`), with scores computed from the guesses by whoever hosts and checked by the function in stage 2.

## Decisions for the owner
- Is turning on Anonymous sign-in in the Firebase console fine? (Stage 1 needs it.)
- Is it acceptable that a determined cheater can still change their own solo balance until stage 2 (Blaze), and that only the leaderboards and money are worth protecting first?
