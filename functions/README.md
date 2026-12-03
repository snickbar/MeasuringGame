Classic Party public games
=========================

Deploy with `firebase deploy --only functions:public-party,database --project measuring-game`. The source predeploy builds the object catalog and exact reveal timing from the game. Backend dependencies and catalog files never enter the installed app. Hosting/app-update workflows publish the client separately.

The server owns seats, questions, bot decisions, scores and phase transitions. Queue admission transacts on the matchmaking root; existing games transact only on their own game. An authenticated caller must own a non-departed membership. Private ownership and unrevealed answers are never projected into readable rooms. Database rules permit membership-based reads and refuse every client write to public games.

Visible clients ask the controller to tick every two seconds; each request uses server time and an atomic reducer. No human receives host privileges. A scheduled sweep also handles abandoned rooms each minute. A 20-second presence lease distinguishes a lost connection from ordinary request jitter. All-human disconnects pause the game, then expire five minutes after the last human goes away. While another human keeps playing, an absent player's original seat remains reclaimable without an individual timeout, including after leaving for Home. Explicit resume restores ownership at the next question boundary and preserves the seat's score and cosmetics; it never replaces the current answer. Saved resume markers defer expiry to the service. Explicitly leaving an empty game closes it immediately, and a cancelled lobby seat is removed. No late admission after countdown begins.

This first release caps simultaneous rooms at 32. Each match gets a private absolute expiry at countdown: the five selected reveal durations plus five rounds of countdown (3s), answers (60s), second chance (15s), animation lead/tail (2.5s), four paper gaps (10s), winner hold (5.5s), and summary (6s). Add two minutes for polling/network jitter and the existing five-minute reconnect allowance, budgeted once per match. Heartbeats and repeated reconnects never move that deadline. Finished results expire after two minutes, or earlier at the hard deadline; the minute sweep removes expired rooms even if a client keeps sending heartbeats. Lobby extensions stop at two minutes from creation before the usual automatic start. Closed projections are small non-readable tombstones that prevent delayed events reviving a closed room. Monitor room count and callable latency before increasing capacity. Public names do not depend on avatar selection. Coin rewards use the existing finished-game receipt flow.

Online bot profiles are assigned per seat for the whole match, independently of names and avatars. A roster mixes casual, regular and strong abilities with rounding/precision habits, pace, bias and risk preferences. Guess/pick plans and deadlines are saved privately once per phase. Second-chance choices use each bot's own estimate, never the hidden truth marker. Emoji favorites are unique within a room, with quiet bots, at most one bot reaction per round and at most two per bot per match.

Public reveal pacing is fixed at 2.5 seconds between ordinary papers and a 5.5-second winner hold. The first paper starts immediately after the stacking animation. Private-party pacing remains client/host configurable. Public room IDs are internal reconnect identifiers; the client labels them Online game and omits human-only counts/avatar strips in saved-game lists.

Checks:

- `node scripts/verify-public-lifetime.mjs`

- `node scripts/verify-public-party.mjs`
- `node scripts/verify-public-bots.mjs`
- `node scripts/verify-public-reveal-timing.mjs`
- `node scripts/verify-public-party-browser.cjs`
- `firebase emulators:exec --only database --project demo-db-rules --config firebase.profile-test.json "node scripts/verify-public-party-controller.mjs"` exercises the actual callable handlers and five rounds through real database serialization.
- `firebase emulators:exec --only database --project demo-db-rules --config firebase.profile-test.json "node scripts/verify-db-rules.mjs && node scripts/verify-public-party-rules.mjs"`
- `$env:PUBLIC_PARTY_LIVE_TEST='1'; node scripts/verify-public-party-live.mjs` runs an explicitly enabled live smoke test with temporary accounts, cleans up its seats and deletes those accounts.

Rebuild the catalog after changing object measurements, names, membership, orientation or entry styles. Do not store secrets in these files. Cloud credentials remain in Firebase/Google Cloud.
