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
5. **Supporter fields** (`supporterUntil`, medal, name colour) are written by the app. Already on the launch list: write them only from a verified purchase receipt on a server.

## Plan, in order
**Stage 1 - lock each profile to its owner (no running cost, needs a Firebase console setting).**
- Turn on Anonymous sign-in. Every install signs in once (persisted after that) and gets a uid.
- New `owners/<deviceId>` node: written once with the uid, never changed (`!data.exists() && newData.val() === auth.uid`).
- Profile rules: a write is allowed only when `owners/<id>` equals the writer's uid. During the roll-out also allow the old rule when no owner is recorded yet, so every existing tester claims their profile on first launch; then remove that fallback.
- Same rule for the guest leaderboard entries (`h: 1`) so a hash cannot be overwritten by someone else.
- Offline stays working: the sign-in only has to succeed once; saves already queue locally and merge later (`scripts/verify-offline-quick-browser.cjs`). A brand new install that is offline simply claims its profile when it first gets a connection.
- **Deploy order matters:** ship the app update first (it claims and signs in), wait until testers have updated, then deploy the stricter rules. Deploying the rules first would lock everyone out.
- The rules have to be run against the emulator (`npm run test:db-rules`, `npm run test:profile-rules`) on the owner's PC, since the emulator cannot be downloaded in the cloud workspace.

**Stage 2 - make the server the judge of money (needs the Blaze plan and Cloud Functions).**
- Coin rewards, purchases, level/AP grants and supporter status are granted by a function that checks the evidence (a verified Play receipt, a finished game recorded in the room), not by the phone.
- Daily, Monthly and Survival scores are re-checked against the recorded guesses before they are listed.
- This is also what real billing needs, so do it together with it.

**Stage 3 - rooms.** Give each room a host uid and have players write only their own node (`players/<pid>/guess`), with scores computed from the guesses by whoever hosts and checked by the function in stage 2.

## Decisions for the owner
- Is turning on Anonymous sign-in in the Firebase console fine? (Stage 1 needs it.)
- Is it acceptable that a determined cheater can still change their own solo balance until stage 2 (Blaze), and that only the leaderboards and money are worth protecting first?
