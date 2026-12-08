# Pre-launch list

The game is not live yet (only the owner and a friend or two are testing), so none of this blocks playtesting. Work through it before the public launch.

## Added November 27, 2026

**Firebase plan and limits**
- [x] Check the Firebase console (Usage and billing). If the project is on the free Spark plan, move it to pay-as-you-go Blaze before launch. Done November 30, 2026: the project is on Blaze (billing account "Firebase Payment").
  - Spark allows only **100 simultaneous Realtime Database connections** (about 10 full games), and it cannot be raised. New players are refused once it is full; players already connected keep playing. Blaze allows 200,000 per database.
  - Spark Hosting allows only **360 MB of transfer per day**. A first-time visitor downloads about 7 MB for the home screen alone (measured November 27), plus more as they open other screens, so Spark covers only a few dozen new visitors a day.
  - On Blaze, hosting transfer is $0.15/GB and database downloads $1/GB, so 10,000 new visitors is roughly $10 of hosting.
- [x] Set a budget alert on the billing account so a spike can never surprise anyone. Done November 30, 2026: a $25 monthly budget on measuring-game emails billing admins at 50%, 90% and 100%. It only emails, it does not stop spending. Service spend caps (which pause a service at 100%) exist only for Gemini, Cloud Run App Hosting and Cloud Run Functions, not Realtime Database or Hosting; use them for Cloud Functions when the anti-cheat server checks are built.
- [x] Check the service worker caches the game's files, so returning visitors cost no hosting transfer. Checked November 30, 2026 in a real browser against a copy of `firebase.json`'s headers (ETag/304 as Firebase Hosting does): a first visit downloads about 12 MB (276 requests, measured uncompressed, so a bit less on Firebase, which compresses text), a return visit about 0.15 MB and the next none, because the `no-cache` folders are re-checked and answered "not modified". The worker registers, controls the page from the second visit, and the game reloads with the network off. Live site, same day (Chrome DevTools, normal reload on a returning visit): 541 requests, 20.18 MB of resources, 902 B transferred at the page level (the service worker answers, so its own network checks are not in that number; Firebase console > Hosting > Usage shows the true daily transfer). The real game loads more than the local copy, so plan with up to about 20 MB (uncompressed) for a first visit: about $0.003 per new visitor on Blaze ($0.15/GB), about $30 per 10,000 new visitors.

**Web version (people will find the game through links and streams)**
- [x] Wide screens: the game shows in a phone-shaped column on laptops and desktops (done, `npm run test:desktop-frame`).
- [x] Physical keyboard: digits, Backspace and Enter on the answer keypads, letters and Enter on the name keyboards (done, `npm run test:physical-keyboard`).
- [x] Look at the menus and a Quick Game in a desktop browser (November 30, 2026: home, Solo, Party, Join, Shop, Stats, Style, Settings, Menu and a keyboard-played Quick Game all fine at 1366x700 and 1280x600). Short windows 480-639 tall used to get the wide art-less game; they now get the phone frame shrunk to fit (`npm run test:desktop-frame`).
- [ ] Still to look at on desktop: a real two-browser party room (join by code, keyboard), Team, High/Low, High Stakes and Bluff rounds, the Scan QR button with no camera, copying/sharing a room code, sound after the first click, and browser zoom (Ctrl + and Ctrl -). The frame is chosen when the page loads, so widening a narrow window afterwards needs a reload.
- [ ] The Install banner may not appear when the game is framed on desktop (the browser only offers install to the top page). Decide whether that matters.

**Name**
- [ ] Search the name "Size Em Up" before a public or store launch. A small downloadable Windows game called Size Em' Up already exists on itch.io (a different, single-player game). Get a lawyer's view if a trademark is wanted.

## Reliability and safety (added November 30, 2026)
- [x] Error reporting built (`docs/error-reporting.md`, `npm run test:error-report`). **Deploy the database rules for it to work.**
- [ ] Add Firebase Crashlytics to the Android app for native crashes the web logger cannot see.
- [ ] Turn on Firebase App Check (Play Integrity) so only the real app can write to the database.
- [ ] Rooms sign-in switch: rules are ready (`config/requireAuth`, see docs/anti-cheat.md). Run `npm run test:room-auth-rules` on the PC, deploy the database rules, wait for testers to update, then set `config/requireAuth` to `true` in the console and test two phones. Set it back to `false` to undo.
- [ ] Turn on automatic Realtime Database backups.
- [x] In-app account and data deletion built November 30, 2026 (Settings > Account > Delete my account and data; `npm run test:delete-account`). It removes the profile(s), the owner claim, a signed-in player's leaderboard rows and the sign-in, then clears the phone. **Still to do:** run `npm run test:delete-rules` on the owner's PC (the rules emulator cannot run in the cloud workspace) and then deploy the rules; test the Google reconfirm step on a real phone (it only exists in the Android app); decide how to purge a guest's leaderboard rows (a server job, because the rules cannot tell whose a hashed row is); Google Play also wants a web page or link where people can ask for deletion, add it to the Play listing.
- [ ] **Privacy policy review** (`privacy.html`): it was written when the game had no accounts. On November 30, 2026 added Google sign-in, error reports and the deletion route, but it still needs a full review before launch (leaderboards and nicknames, ads and kid-safe ad settings, purchases and the Supporter Pass, the Play Data safety form).

## Ads and the Supporter Pass (added November 27, 2026)
- [ ] Real rewarded ads replace the fake ad (it is one function, `showFakeAd`). Decide what happens to a timed Quick Game question while a real ad plays (the fake ad is only 2 seconds, a real one is 15-30), for example pause the timer.
- [ ] Log ads offered and ads watched per player, so the frequency of every ad spot can be tuned from real numbers.
- [ ] Supporter Pass is built with a fake purchase. At launch make it a real Google Play subscription ($4.99 a month, $34.99 a year): renewals, cancel, restore on a new phone, and `supporterUntil` written from the verified receipt on a server, never by the app. Until then the debug tools can add or remove the pass.
- [ ] Supporter extras: exclusive auras, name colors are built (the medal beside the name was dropped December 7; the name colour is the only mark, picked on the avatar cards or Supporter Extras, and never shown on bots) (docs/supporter-pass.md). The Founders aura (Eclipse) and border (Jewel Setting) are picked in the normal avatar Aura and Borders lists, visible only to Founders; the Founders sheet only previews them. If a Founder's pass runs out mid-game their aura and border stay until that game ends; a new game uses the ordinary rules.
- [ ] A supporter's name color comes from fields in their room entry, so a hacked phone could show them without the pass. Cosmetic only, but at launch have the server confirm the pass before it shows.

## Already decided to do at launch (from earlier notes)
- [ ] Real billing behind the purchase flow (purchases are fake until launch).
- [ ] Kid-safe ads and a parental gate (the audience is all ages; revive-a-life ads are for solo modes only).
- [ ] Anti-cheat: lock profiles to their owner (plan and gaps in docs/anti-cheat.md). Stage 1 is done and confirmed live November 30, 2026: Anonymous sign-in is on and each guest phone registers itself under `owners/<guestId>`. Still to do, ideally together with server-side checks (Blaze plan and Cloud Functions) in one pre-launch job:
  - [ ] First check whether other players can ever see a guest's profile id (room data, leaderboards). If they can, this matters more.
  - [ ] Strict profile rules: a guest profile can only be written by the phone that claimed it (checks `owners/<guestId>`), and a Google account profile only by that account.
  - [ ] A re-claim path, so signing out (new anonymous user), reinstalling or clearing app data never locks a player out of their own progress. This is the risky part.
  - [ ] Let the guest-to-account sign-in transfer still write to the retired guest profile.
  - [ ] Test every rule in the Firebase emulator on the owner's PC, then deploy only after all testers have updated the app.
  - [ ] Server-side checks for self-cheating (coins, XP), since owner-lock does not stop a player editing their own profile.
- [x] Offline reconnect test: `npm run test:offline` opens the app in airplane mode, plays a whole solo Quick Game, reconnects and checks the earned coins are merged once (about 5 minutes).
- [ ] Classic Party must need a second human. Decided November 30: yes. Built November 30 (`npm run test:classic-wait`): a lone host sees a "Waiting for another player" card with a "Play Quick Game instead" button, and Start Game stays dimmed. While testing, + Add bot still counts as the second player. **At launch flip `CLASSIC_NEEDS_HUMAN` to `true` (index.html, next to `classicPartyNeedsOpponent`)** so bots no longer count, then run `npm run test:classic-wait`. Also check by hand that Quick Game offered from the card feels right when a real friend joins a moment later (the card disappears and Start Game lights up).
- [x] Free hosting limit moved from "games hosted" to "games with friends" (built November 30, `npm run test:friend-limit`): a free player can create any party room and fill it with bots as often as they like; only a started game with another human in it uses the day's free game for that mode (an ad buys one more, the $4.99 removes the limit). When the free game is spent and nobody else is in the room, the lobby hides the room code behind an "Invite friends" card. A free host's Classic Party and Team vs Team games are fixed at 5 rounds (the host can't change the round count); in Bluff a free host can pick Auto or 1 turn each but not 2 (so at most one round per player); the other modes give a normal full game. The party cards no longer show the free/lock badge.
  - [ ] This is a soft, client-side gate: it hides the code and checks at Start, but a room can still be joined by anyone who has its code. Server-side enforcement (a Cloud Function or rule that checks the host's allowance when a second human joins) belongs with the anti-cheat job above.
  - [ ] Decide whether "Play again" with the same friends should cost another free game (today it does, as before).
- [ ] Marketing plan: the owner expects marketing to be the roadblock and asked to work on it when the time comes.
- [ ] Interest in copyrighting the game.
