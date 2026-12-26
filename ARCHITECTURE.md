# Size Em Up! architecture

A map of the repository for anyone (or any Claude session) about to change it. Written December 22, 2026 against commit `9eebfa71`.

- **Rules for changes** are in [`CLAUDE.md`](CLAUDE.md). Read it first: it lists the checks that must pass.
- **Line numbers drift.** Ranges are approximate. The "Search for" column gives text to search for when a range has moved.
- Nothing here overrides the code. If the two disagree, trust the code and fix this file.

**Contents:** [Overview](#overview) · [1. Map of index.html](#1-map-of-indexhtml) · [2. Module inventory](#2-module-inventory) · [3. Database and Functions](#3-firebase-realtime-database-and-functions) · [4. Test, build and deploy](#4-testing-build-and-deploy) · [5. Constraints and launch stubs](#5-known-constraints-and-launch-stubs)

## Overview

- **What it is:** a guessing game ("how many ants long is a school bus?") with solo and party modes, in plain HTML, CSS and JavaScript. There is no framework and no bundler.
- **Where the code is:** most of the game is one big module inside `index.html` (30,354 lines). `anim/` holds everything split out of it.
- **Where it runs:** the website `size-em-up.web.app`, and an Android app (`com.vazostudios.sizeemup`, Capacitor) running the same files.
- **Backend:** Firebase project `measuring-game`: Realtime Database, Auth, Hosting and three Cloud Functions.

### Who runs a game

| Kind of game | Room lives in | Who moves it on |
|---|---|---|
| Quick Game | The phone (`anim/local-rooms.mjs`), code starting with `0` | This phone |
| Other solo modes (Daily, Worlds, Monthly, Survival, Which Is Bigger, Rapid Fire) | No room; saved in the profile | This phone |
| Party rooms (4-character code) | `rooms/{roomCode}` | The host's phone. Another player takes over if the host is lost |
| Play Online (code starting `O_`) | `publicMatchState`, read through `publicViews` | The server (`publicParty`). No player is host |

### A party round

**When a room is created:** never before the host is in it. A mode's settings page only keeps the rules on the phone (`hostRoomNow` → `pendingSettings`, no `pendingRoomCode`) and opens the avatar page; `openRoomAndJoin` makes the room when the host taps Join Lobby, and removes it again if the host left meanwhile or could not be seated. Back from the avatar page returns to the rules as they were left. Quick Game's private on-phone room is made at once. Checked by `npm run test:room-late`.

`waiting` → `countdown` → `question` → `answers` (second chance) → `animation` → `reveal` → `summary` → next round or `final`. `ended` means the room was closed. High Stakes, Bluff, Mayhem and Hat Trick each use one phase (`hs`, `bluff`, `mayhem`, `hattrick`) and keep their own stage inside it.

1. The host changes `phase` with `hostStep()`. The change is refused if the room moved on or somebody else is host.
2. Every phone listens to the room (`watchRoom`), and `applyPhase` draws the right screen.
3. Guesses and picks go through `sendMyAnswer()`, so a late one never lands in a later round.

### Folders

| Folder | Contents |
|---|---|
| `anim/` | Modules, stylesheets, the reveal engine (`stack-anim.js`), scene and mascot art |
| `items/`, `avatars/`, `icons/`, `backgrounds/`, `monthly/`, `sfx/` | Pictures and sounds that ship |
| `functions/` | Cloud Functions for Play Online |
| `scripts/` | Checks (`verify-*`), builders (`build-*`), publishing and one-off tools |
| `android/` | The Capacitor Android project |
| `docs/` | Decisions and plans, including [`pre-launch.md`](docs/pre-launch.md) and [`anti-cheat.md`](docs/anti-cheat.md) |
| `content/`, `dev-tools/`, `art-source/`, `archive/`, `store-listing/`, `android-twa/` | Source material and tools. Not shipped |
| `www/`, `live/`, `hosting/`, `output/` | Generated and git-ignored. Never edit |

## 1. Map of `index.html`

### Page head and CSS

| Lines | Section | Search for |
|---|---|---|
| 1–135 | Page head: early error catcher, desktop phone frame, `file://` notice, Home picture choice, meta tags | `<!DOCTYPE html>` |
| 136–344 | Base styles: button press look, in-app keyboard, screen open/close, question tips | `<style>` |
| 345–696 | Home screen, account chip and first-launch cards, coin and host packs in the Shop | `/* ---- Home screen ---- */` |
| 697–1050 | Style lists, capsule machine panel, avatar collection | `/* One label size for every Style tab` |
| 1051–1094 | Career tabs, Daily Challenge, solo tiles | `/* ---- Career: one screen, three tabs` |
| 1095–1519 | High Stakes, the poker pig, and the glass question box shared with Bluff | `/* ---- High Stakes ---- */` |
| 1520–1751 | Which Is Bigger, plus shared pinned-screen rules and mascot speech bubbles | `/* Which Is Bigger: two tappable object cards` |
| 1752–1856 | Monthly Challenge trail | `/* Monthly Challenge level list` |
| 1857–1962 | Achievements and the toast (`#ach-toast`) | `/* ---- Achievements ---- */` |
| 1963–2130 | Avatar card, sticker editor, auras | `/* Long-press zoom on an avatar tile` |
| 2131–2434 | Favorites, capsule machine art, Style previews | `/* Favorites: heart badge on tiles` |
| 2435–2563 | Shared page header, Back button, "My games" cards | `/* Reserve room on the right` |
| 2564–2841 | Settings, updates dialog, How to Play, create-game settings, presets | `/* ---- Settings screen ---- */` |
| 2842–3007 | Top toolbar, room row, bottom bar and reaction strip | `/* ---- App toolbar (persistent, every screen) ---- */` |
| 3008–3253 | Level-up pop-ups, lobby switches, stats and badges, Menu panel, exit and delete-account dialogs, lobby | `/* Level-up pop-up */` |
| 3254–3574 | Picture and pill buttons, number keys, two-way switches | `/* Picture buttons: the artwork is the background` |
| 3575–3833 | Game HUD, question boards, High/Low and Team Worlds question screens, animation stage | `/* High/Low Survival: a big round number` |
| 3834–4063 | Player score cards, AWAY tag, borders on cards, phone sizes | `/* Away player: card greys out` |
| 4064–4129 | Wait screen after Lock it in | `/* After Lock it in (Classic` |
| 4130–4230 | Emoji reactions | `/* ---- Emoji reaction picker` |
| 4231–4313 | Answers / second chance | `/* ---- Answers / second chance ---- */` |
| 4314–4336 | Left and ended screens | `/* ---- Left / ended game screens` |
| 4337–4457 | Reveal papers | `/* ---- Reveal ---- */` |
| 4458–4569 | Final results | `/* ---- Final results ---- */` |
| 4570–4784 | Round summary, Team vs Team and Team Worlds results | `/* ---- Round summary recap ---- */` |
| 4785–4853 | Paused, waiting lobby, kick dialog, connection notices (`#host-lost-bar`, `#net-pill`, `#solo-wait-bar`) | `/* ---- Paused overlay / kick modal` |
| 4854–4945 | Objects page, power-up tray | `/* Objects not found yet` |
| 4946–5061 | Accuracy meters, compact solo screens, final keypad and button overrides | `/* Team Worlds accuracy meter` |
| 5062–5106 | Stylesheets from `anim/` (order matters: later wins) | `anim/game-setup.css` |

### HTML: screens, modals and overlays

| Lines | Contents | Search for |
|---|---|---|
| 5107–5191 | Always-present parts: install banner, toolbar, Menu, exit dialog, room row, bottom bar | `<body>` |
| 5192–5219 | Home | `id="home-screen"` |
| 5220–5431 | Shop: capsules, offers, coins, Style, collection | `id="gacha-screen"` |
| 5432–5497 | Objects, Daily, Solo, Worlds, Monthly, Survival, Which Is Bigger, Rapid Fire, Party, Team and Career screens (mostly empty; JS fills them) | `id="items-screen"` |
| 5498–5605 | Settings, including the hidden Debug card | `id="settings-screen"` |
| 5606–5912 | How to Play text | `id="howto-screen"` |
| 5913–6114 | Create game, presets, save-preset dialog | `id="create-screen"` |
| 6115–6216 | Join, name and avatar, lobby | `id="join-screen"` |
| 6217–6297 | Game HUD: question, wait scene, answers, animation, reveal, summary views | `<div id="hud">` |
| 6298–6329 | High Stakes, Bluff, Mayhem, final, ended and left screens | `id="hs-screen"` |
| 6330–6359 | Connection notices, "only one here" card, paused, kick dialog, reactions panel | `id="solo-wait-bar"` |
| 6360–6365 | QR library and Home scene scripts | `qrcode-generator` |

Other pop-ups (object card, avatar card, level-up, purchase, QR) are created by JavaScript when needed.

### JavaScript: the game module

**Core: Firebase, rooms and connection**

| Lines | Section | Search for |
|---|---|---|
| 6366–6492 | Module imports. Audio on/off rules at about 6441, `DEBUG_TOOLS` at 6485 | `<script type="module">` |
| 6493–6526 | Shared keypad (`kpKeysHtml`, `kpApply`) and buffer power-up helpers | `var gameRewards;` |
| 6527–6560 | Firebase imports, config and start; local rooms; offline profile | `import { createPublicParty` |
| 6561–6682 | **Database wrappers** `ref/get/set/update/remove/onValue/runTransaction`. Every read and write goes through these | `const db = getDatabase(app)` |
| 6683–6719 | Auth start, Play Online client, server clock (`nowMs`) | `// ---- Google Sign-In (Android app only` |
| 6720–6767 | **Safe room writes:** `hostStep`, `sendAnswer`, `sendMyAnswer` | `// ---- Room writes that stay honest` |
| 6768–6895 | **Presence:** `healPresence`, `reportHidden`, `hostAwayTick`, Reconnecting pill, `lastActive` | `// ---- Presence: survive brief disconnects` |

**Profile, shop, cosmetics and names**

| Lines | Section | Search for |
|---|---|---|
| 6896–7345 | Avatars: rarity, capsule odds, avatar points, favorites, device id | `const AVATAR_TIERS = {` |
| 7346–7633 | Reactions table (`REACTIONS`), Style selection, locks, Random, sorting, tips | `function defaultCosmeticState()` |
| 7634–8030 | **Profile:** `defaultProfile`, cache, `applyProfileData`, `watchMyProfile`, `addCoins` | `function defaultProfile()` |
| 8031–8102 | **Launch stubs:** `showFakeAd`, `purchase`, `showFakePurchase` (see section 5) | `AD_METER_STEPS` |
| 8103–8309 | Supporter Pass, double-your-coins ad, ad meter | `// ---- Supporter Pass (` |
| 8310–8506 | `COSMETIC_CATALOG`, `buyOrEquipCosmetic` (stub), Starter Bundle, monthly reward tiles | `const COSMETIC_CATALOG = {` |
| 8507–9127 | Style tabs: Home pictures, backgrounds, boards, reactions, flairs | `// ---- Cosmetics rows` |
| 9128–9306 | Capsule pools and pulls, `avatarHtml` | `const GACHA_CATEGORIES` |
| 9307–9461 | Bot strength ranges and names | `const SOLO_MIN_BOTS` |
| 9462–9527 | Name screening (`checkName`), recent rooms | `// ---- Name screening ----` |

**Objects and questions**

| Lines | Section | Search for |
|---|---|---|
| 9528–10477 | `OBJECTS`: Regular objects with real size in mm | `const OBJECTS = [` |
| 10478–10725 | Pair rules (`MIN_SIZE_GAP`), `MONTH_PACKS`, holiday and fantasy objects | `const RELATIVE_MIN_RATIO` |
| 10726–11395 | Which dimension each object is measured by, `ALL_OBJECTS` | `const MEASUREMENT_GROUPS` |
| 11396–11574 | Picking pairs and wording the question (`generateQuestion`) | `const OBJECT_BY_ID` |
| 11575–11644 | Worlds list, daily questions | `// ---- Daily Challenge: the same 3 questions` |

**Shared elements, account and boards**

| Lines | Section | Search for |
|---|---|---|
| 11645–11937 | DOM references, join keyboard, team picker | `// ---- DOM refs ----` |
| 11938–12366 | **Auth and account:** Google sign-in, redeem codes, owner claim, delete account, sign out | `// ==================== Google Sign-In (native app only)` |
| 12367–12533 | Preset controls, reaction strip, HUD references, question tips | `// ---- Game presets (duplicate of` |
| 12534–13381 | Question boards: drawing, animating and fitting the question | `// ---- Question boards: paper (default)` |
| 13382–13519 | Room and player ids, local state (`roomState`, `isHost`), ranking, room deletion, default settings | `// ---- Room / player id helpers ----` |
| 13520–14122 | Avatar looks (borders, colors, stickers, auras), sticker editor, avatar pickers. The heading here still says "Home screen" | `// ==================== Home screen ====================` |
| 14123–14342 | Comfort settings, menu open/close, exit dialog, leaving a solo run | `function prefersReducedMotion()` |
| 14343–14743 | Quick Game save, pause and resume; leave-game dialog; toolbar; Career tabs | `// ---- Quick Game: leaving mid-game` |

**Game modes**

| Lines | Section | Search for |
|---|---|---|
| 14744–15389 | **Daily Challenge** | `// ==================== Daily Challenge: play, results` |
| 15390–15597 | **Rapid Fire** (rules and screen are in `anim/`) | `// ==================== Rapid Fire` |
| 15598–15651 | Solo hub. **Quick Game** starts here but runs on the party engine (see 23140 and 24278) | `// ==================== Solo hub` |
| 15652–16023 | Party hub and mode info screens. Starts **Bluff** (15859) and **Maker Mayhem** (15903) | `// ==================== Party Mode hub` |
| 16024–16942 | **High Stakes**: host loop, picks, bets, animation, results | `// ==================== High Stakes` |
| 16943–17400 | **Worlds** | `// ==================== Worlds: themed levels` |
| 17401–17512 | **Team Worlds** setup (its rounds run on the party engine) | `// ==================== Team Worlds` |
| 17513–17995 | **Monthly Challenge** | `// ==================== Monthly Challenge` |
| 17996–18603 | **Survival** | `// ==================== Survival: endless` |
| 18604–19061 | **Which Is Bigger** | `// ==================== Which Is Bigger` |

**Career, shop screens and pop-ups**

| Lines | Section | Search for |
|---|---|---|
| 19062–19498 | Career stats and badges, booster buttons | `// ---- Career > Stats ----` |
| 19499–19786 | Supporter Pass screens, tip jar, text fitting | `// ---- Supporter Pass UI` |
| 19787–20276 | Shop tabs, coin counter, capsule machine, avatar collection | `const SHOP_TABS` |
| 20277–20424 | Objects page | `const MONTH_NAMES` |
| 20425–20839 | Achievements and toasts (`showAchToast`) | `// ---- Achievements ----` |
| 20840–21472 | Level-ups, review ask, saving round stats, avatar card, capsule pull animation | `// ---- Level-up pop-up` |
| 21473–21608 | Result picture, invites, room QR | `// ---- Picture share card` |
| 21609–21798 | Host unlock and object pack purchases | `// ---- Room-code paywall` |
| 21799–22176 | Install banner, recovery after backgrounding, phone Back button, My games, invite links | `// ---- "Install app" banner` |

**Lobby, joining and bots**

| Lines | Section | Search for |
|---|---|---|
| 22177–22733 | Lobby player list, settings panel, presets, `joinRoomAsPlayer` | `// ==================== Lobby / join flow` |
| 22734–23363 | Create, join, name and avatar screens; `hostRoomNow`; `startQuickGameNow` (23140); rejoin | `// ---- Screen navigation: home` |
| 23364–23499 | Starting a game; `maybeReassignHost` | `async function startGameNow` |
| 23500–23720 | **Bots:** adding, looks, `scheduleBotGuesses`, `scheduleBotPicks`; kicking players | `function kickPlayer` |

**Party engine (Classic, Team vs Team, Team Worlds, High/Low, Quick Game)**

| Lines | Section | Search for |
|---|---|---|
| 23721–24079 | Loads and runs the stacking animation; its sounds (`playAnimCue`) | `// ==================== Answer animation` |
| 24080–24277 | Deadlines, question clock, `hostWatchdog`, on-screen timer | `// ==================== Timer plumbing` |
| 24278–24952 | **Host steps and scoring:** `startRound`, `lockQuestionAndAdvance`, `finishRoundScoring`, `advanceAfterSummary`, `playAgain` | `// ==================== Host-authoritative round transitions` |
| 24953–25272 | Pause, exit, ending or leaving a room | `// ==================== Pause / Exit` |
| 25273–25972 | Guess input, keypad feedback, object reels, wait scene | `// ==================== Guess input` |
| 25973–26357 | **Reactions** | `// ==================== Emoji reactions` |
| 26358–26510 | Answers and second chance | `// ==================== Answers / second-chance phase` |
| 26511–27144 | Reveal, including High/Low and Team Worlds | `// ==================== Reveal choreography` |
| 27145–27538 | Score cards, AWAY marks, round header, last-human wait, paused card | `// ==================== Score column / HUD top` |
| 27539–28442 | Summary and final results for each mode | `// ==================== Summary / final` |

**Sound, room sync, updates and debug**

| Lines | Section | Search for |
|---|---|---|
| 28443–29285 | **Audio:** vibration, confetti, winner flairs, `SFX_FILES` (29109), `playSound` | `// ==================== Sound / confetti` |
| 29286–29719 | Mode slideshow for the lobby; **`applyPhase`** (29418) switches every screen | `// ==================== Master phase switch` |
| 29720–29747 | Error reporting to `errors/` | `// ---- Crash and error reporting ----` |
| 29748–30127 | **Room sync:** Play Online lobby, `watchRoom` (29803); creates the power-up, Bluff, Mayhem and tutorial controllers | `joinOnlineParty` |
| 30128–30301 | Live updates and Play Store updates (Android only) | `// ==================== In-app updates` |
| 30302–30354 | **Debug tools** (if `DEBUG_TOOLS`), opening jingle, service worker | `if (DEBUG_TOOLS) {` |

## 2. Module inventory

Every `.mjs` and `.css` file in `anim/`. "Loaded by" is where the file is imported (`L` is the line in `index.html`). Files with no `index.html` entry are pulled in by the module named.

`anim/` also has four plain scripts:

| File | Owns |
|---|---|
| `early-errors.js` | Catches errors before the game starts, and reports a start that never finishes |
| `stack-anim.js` | The stacking reveal engine. Loaded on first use by `loadAnimModule()` in `index.html` |
| `orient-data.js` | How each object's picture is turned and which entrance it uses |
| `object-recency.js` | Generated by `sync-www`: which objects are newest |

### Rooms, connection and saving

| File | Owns | Loaded by |
|---|---|---|
| `room-writes.mjs` | Guards for room writes that must not land late: host steps (`commitHostStep`), guesses/picks (`commitAnswer`), High Stakes picks, ending a room, time limits, and `createWriteGate`, which works around a Firebase SDK bug (see Constraints) | index.html (import, L6372) |
| `room-safety.mjs` | Who is host and when: takeover (15 s in live play, 60 s otherwise), minimized hosts, handing over/returning the seat, joining, leaving, High Stakes state commits | index.html (import, L6490) |
| `solo-wait.mjs` | "Last human standing": the 90 s wait, the waiting lobby and Continue | index.html (import, L6491) |
| `local-rooms.mjs` | In-memory room store for Quick Game and other solo games, so they never touch the server (codes starting with `0`) | index.html (import, L6534), `offline-profile.mjs` |
| `question-clock.mjs` | Starts the guessing clock only once everyone's question board has finished drawing | index.html (import, L6370) |
| `bot-decisions.mjs` | Atomic "first answer wins" writes for bot guesses and picks | index.html (import, L6371) |
| `public-party.mjs` | Client side of Play Online: calls the `publicParty` function and maps a match into the normal game screens | index.html (import, L6527) |
| `host-allowance.mjs` | Free-games-with-friends limit: reserving and spending a start | index.html (import, L6469) |
| `room-qr.mjs` | Room QR code, invite links and the native QR scanner | index.html (import, L6482) |
| `offline-profile.mjs` | Saves profile changes on the phone while offline and merges them on reconnect | index.html (import, L6535) |
| `profile-writes.mjs` | Every profile save: read, change, small update with `_writeVersion`, retry if stale | index.html (import, L6536) |
| `profile-diff.mjs` | Turns two profile copies into a small multi-path update | `profile-writes.mjs` |
| `name-report.mjs`, `name-report.css` | Report or hide a player's name: `data-rep` rows, the card, the hidden list (`mg_hidden_players`) and the report queue (`mg_name_reports`); the css also styles the capsule chances | index.html |
| `error-report.mjs` | What gets reported to `errors/`, cleaned and rate-limited | index.html (import, L6488) |
| `live-updates.mjs` | Finds, validates and downloads live updates in the Android app | index.html (import, L6417) |

### Rules, scoring, questions and rewards

| File | Owns | Loaded by |
|---|---|---|
| `accuracy.mjs` | The one accuracy formula (`roundAccuracy`) | index.html (import, L6474) |
| `round-result-notes.mjs` | Best-guess tracking and the short comment on a zero-point guess | index.html (import, L6475) |
| `object-memory.mjs` | Makes recently seen objects less likely in random modes | index.html (import, L6477) |
| `make-believe.mjs` | Which objects are make-believe, and filtering them out of party rooms | index.html (import, L6470) |
| `powerups.mjs` | Power-up prices and rules (reroll, 50/50, buffer) | index.html (import, L6404), `powerup-ui.mjs`, `tutorial.mjs` |
| `powerup-ui.mjs` | Power-up tray, purchases, receipts and refunds | index.html (import, L6405) |
| `career-ledger.mjs` | Records rounds and games into career stats, history and leaderboards, exactly once each | index.html (import, L6480) |
| `opponent-xp.mjs` | XP and the bonus for tougher opponents | index.html (import, L6472), `career-ledger.mjs` |
| `game-rewards.mjs` | End-of-game coins, receipts and the Collect screen | index.html (import, L6464), `room-safety.mjs` |
| `starter-awards.mjs` | Starter coins and moving a guest profile into an account | index.html (import, L6471) |
| `award-tiers.mjs` | Escalating award chains (next tier appears after claiming) | index.html (import, L6466), `mode-awards.mjs` |
| `mode-awards.mjs` | Awards specific to each mode | index.html (import, L6465), `career-ledger.mjs` |
| `avatar-levels.mjs` | Avatar points to avatar level | index.html (import, L6380), `avatar-awards.mjs` |
| `avatar-awards.mjs` | Counts behind the avatar achievements | index.html (import, L6379) |
| `redeem-codes.mjs` | Redeem code rules and built-in codes | index.html (import, L6368) |
| `code-reward-dialog.mjs` | Preview and claim dialog for a code | index.html (import, L6369) |
| `rate-ask.mjs` | When to ask for a Google Play review | index.html (import, L6481) |
| `name-look.mjs` | Supporter name colors | index.html (import, L6476), `bluff-ui.mjs`, `mayhem-ui.mjs` |
| `board-id.mjs` | Hashes a guest's id before it goes on a public leaderboard | index.html (import, L6537) |

### Mode rules and screens

| File | Owns | Loaded by |
|---|---|---|
| `high-stakes.mjs` | High Stakes rules: antes, bets, payouts, bots (no screen code) | index.html (import, L6489), `rapid-fire.mjs`, `room-safety.mjs` |
| `high-low-survival.mjs` | High/Low lives, shield and theme rules | index.html (import, L6382) |
| `high-low-reveal.mjs` | High/Low ocean reveal | index.html (import, L6383), `high-low-tutorial.mjs` |
| `high-low-reveal-template.mjs` | HTML for that reveal | `high-low-reveal.mjs` |
| `high-low-actors.mjs` | Bird and shark actors | index.html (import, L6387), `high-low-reveal.mjs` |
| `high-low-reactions.mjs` | Their acting poses and timing | `high-low-water-effects.mjs`, `high-low-actors.mjs` |
| `high-low-water-effects.mjs` | Splashes and bottle water | `high-low-actors.mjs` |
| `high-low-bottles.mjs` | Message-in-a-bottle pieces | index.html (import, L6384) |
| `bluff.mjs` | Bluff the Room rules and bot choices | index.html (import, L6424), `bluff-ui.mjs` |
| `bluff-ui.mjs` | Bluff screen, votes, reveal and finale | index.html (import, L6425), `more-tutorials.mjs` |
| `bluff-reactions.mjs` | Bluff raccoon reactions | `bluff-ui.mjs`, `refined-mascot-timing.mjs`, `familiar-pose-idle.mjs`, +1 more |
| `mayhem.mjs` | Maker Mayhem rules, laps, wheel and scoring | index.html (import, L6426) |
| `mayhem-ui.mjs` | Mayhem screen and host loop | index.html (import, L6427) |
| `mayhem-reveal.mjs` | Mayhem reveal, including stacked-object questions | index.html (import, L6429) |
| `mayhem-feedback.mjs` | Mayhem sound and buzz cues | `mayhem-ui.mjs` |
| `mayhem-chameleon.mjs` | The chameleon mascot | index.html (import, L6428), `mayhem-ui.mjs` |
| `hat-trick.mjs` | Hat Trick rules: three answers, the star ladder, tuck or keep juggling, the Encore, bots, and what the host commits next | index.html (import), `hat-trick-ui.mjs` |
| `hat-trick-ui.mjs` | Hat Trick screen (question, measuring scene, reveal, round summary), its fit-to-phone steps (`data-tight` 0 to 5) and host loop | index.html (import) |
| `hat-trick-show.mjs` | The theatre: lights, curtain, smoke, confetti, flying stars | `hat-trick-ui.mjs` |
| `hat-trick-pig.mjs` | The juggling magician pig (draws with `pig-rig.mjs`, pictures in `icons/hat-trick/`) | index.html (podium), `hat-trick-ui.mjs` |
| `rapid-fire.mjs` | Rapid Fire run rules and question kinds | `rapid-fire-ui.mjs` |
| `rapid-fire-ui.mjs` | Rapid Fire screen | index.html (import, L6420) |
| `rapid-fire-pose.mjs` | Draws an object standing the way the reveal shows it | `mayhem-reveal.mjs`, `rapid-fire-ui.mjs` |
| `rapid-fire-rabbit.mjs` | Hurry the rabbit in the clock slot | index.html (import, L6421), `rapid-fire-ui.mjs` |
| `rapid-rabbit-drawn.mjs` | Hurry's drawn frames | `rapid-fire-rabbit.mjs` |
| `rapid-rabbit-rig.mjs` | Hurry's jointed rig | `rapid-fire-rabbit.mjs` |
| `which-bigger.mjs` | Which Is Bigger pair picking and difficulty | index.html (import, L6418), `rapid-fire.mjs` |
| `which-bigger-summary.mjs` | Its result scene | index.html (import, L6419) |
| `which-bigger-reactions.mjs` | Its animal reactions | index.html (import, L6422) |
| `wb-pose-motion.mjs` | Its mascots' motion | index.html (import, L6423) |
| `wb-drawings.mjs` | Its drawn pose sheets | `wb-pose-motion.mjs` |
| `survival-rigs.mjs` | Survival result battle scene | index.html (import, L6438) |
| `survival-puppets.mjs` | Jointed puppets used in it | `survival-rigs.mjs` |
| `monthly-challenge.mjs` | Monthly pairs, levels, boards and resets | index.html (import, L6479), `career-ledger.mjs`, `monthly-rewards.mjs` |
| `monthly-rewards.mjs` | Which monthly rewards are earned, and repairs | index.html (import, L6367) |
| `monthly-reactions.mjs` | Monthly squirrel reactions | index.html (import, L6389) |
| `world-progress-polish.mjs` | Animates only newly earned Worlds stars | index.html (import, L6436) |

### Reveal animation (the stacking picture)

| File | Owns | Loaded by |
|---|---|---|
| `scenery.mjs` | Reveal backgrounds: which scene each object gets, and drawing it (largest module) | `stack-anim.js`, `scenery-objects.mjs`, `scenery-moves.mjs`, `scene-viewer.mjs` |
| `scenery-data.mjs` | Generated floor measurements for the scenes | `stack-anim.js`, `scenery.mjs` |
| `scenery-moves.mjs` | Objects reassigned to newer scenes | `scenery.mjs` |
| `entry-styles.mjs` | How each object enters | `stack-anim.js`, `object-review.mjs`, `object-picker.mjs`, `entry-sound.mjs` |
| `entry-effects.mjs` | Dust, splashes and similar effects on entry and stacking | `stack-anim.js` |
| `entry-sound.mjs` | Entry sounds timed to the movement | index.html (import, L6374) |
| `landing-effects.mjs` | Landing effects by surface | `stack-anim.js` |
| `reveal-style.mjs` | How an object lands | `stack-anim.js` |
| `reveal-camera.mjs` | Camera framing helpers | `stack-anim.js` |
| `aquarium.mjs` | Aquarium scene | `scenery.mjs` |
| `diner-roadside-v4.mjs` | Diner roadside scene | `roadside-v4.mjs` |
| `food-park-v4.mjs` | Food truck park scene | `roadside-v4.mjs` |
| `roadside-v4.mjs` | Shared roadside scenes | `scenery.mjs` |
| `floor-perspective.mjs` | Perspective floors | `scenery.mjs` |
| `indoor-perspective.mjs` | Perspective indoor rooms | `scenery.mjs` |
| `retro-rink.mjs` | Roller rink scene | `scenery.mjs` |
| `retro-runner.mjs` | The little arcade game shown in the rink and on the Rec Room TV | `home-retro.mjs`, `retro-rink.mjs` |

### Objects and measuring

| File | Owns | Loaded by |
|---|---|---|
| `measure-details.mjs` | The "Measured from X to Y" sentence for every object (required, see CLAUDE.md) | `measure-popup.mjs` |
| `measure-popup.mjs` | "How is this measured?" pop-up and its arrow | index.html (import, L6468), `object-picker.mjs`, `object-details.mjs` |
| `measurement-guides.mjs` | Which way the measuring arrow runs on each picture | index.html (import, L6467), `measure-popup.mjs`, `object-details.mjs` |
| `object-details.mjs` | Object card with facts and stats | index.html (import, L6430) |
| `object-facts.mjs` | Unlocks and loads object facts | `career-ledger.mjs`, `mayhem-ui.mjs`, `object-details.mjs` |
| `object-facts-data.mjs` | Generated fact library | `object-facts.mjs` |
| `zoom-view.mjs` | Pinch, twist and drag on the big picture | `object-details.mjs` |
| `discoveries.mjs` | "New object discovered" records and tiles | index.html (import, L6411), `career-ledger.mjs` |
| `latest-object-art.mjs` | List of recently replaced pictures (object picker) | `object-picker.mjs` |
| `object-batch2-ids.mjs` | Old picker ids mapped to live ids (used by scripts only) | scripts only |

### Bots, avatars and player looks

| File | Owns | Loaded by |
|---|---|---|
| `bot-personalities.mjs` | The 13 avatar personalities and how they change guesses, speed and risk | index.html (import, L6375) |
| `bot-reactions.mjs` | When bots send reactions | index.html (import, L6440) |
| `bot-reaction-scenarios.mjs` | Which reaction fits the moment | `bot-reactions.mjs` |
| `reaction-availability.mjs` | When reactions may be sent or shown | index.html (import, L6435) |
| `reaction-entrance.mjs` | Entrance motion for a reaction | index.html (import, L6439) |
| `avatar-facts.mjs` | Fun fact per avatar | index.html (import, L6376) |
| `avatar-colors.mjs` | Recolors avatars, sticker spots | index.html (import, L6377) |
| `avatar-colors-data.mjs` | Generated color masks data | `avatar-colors.mjs` |
| `avatar-auras.mjs` | Animated auras | index.html (import, L6378) |
| `player-frames.mjs` | Borders (player frames): catalog, ownership and drawing | index.html (import, L6483), `bluff-ui.mjs`, `debug-tools.mjs` |
| `style-selection.mjs` | Which Style items are selected (equipped) | index.html (import, L6415), `learning-tutorials.mjs` |
| `flair-scenes.mjs` | Bigger winner flair scenes | index.html (import, L6373) |

### Mascots

| File | Owns | Loaded by |
|---|---|---|
| `mascot-poses.mjs` | Shared controller for all pose-sheet mascots | index.html (import, L6386), `bluff-ui.mjs`, `party-ant.mjs` |
| `mascot-action-timing.mjs` | Timelines for their actions | `rapid-rabbit-drawn.mjs`, `worlds-fox-reactions.mjs`, `remaining-mascot-timing.mjs`, +3 more |
| `mascot-natural-timing.mjs` | Natural variation in their timing | `monthly-reactions.mjs`, `worlds-fox-reactions.mjs`, `high-low-water-effects.mjs`, +6 more |
| `familiar-pose-idle.mjs` | Idle motion for the older mascots | `mascot-poses.mjs` |
| `extra-mascot-reactions.mjs` | Extra reaction art | `familiar-pose-idle.mjs`, `mascot-poses.mjs` |
| `refined-mascot-art.mjs` | Eye and base art for refined mascots | `mascot-poses.mjs` |
| `refined-mascot-timing.mjs` | Their timing | `mascot-poses.mjs` |
| `remaining-mascot-timing.mjs` | Timing for the rest | `mascot-poses.mjs` |
| `rig-reaction-variety.mjs` | Picks varied reactions for jointed mascots | `rapid-fire-rabbit.mjs`, `mayhem-chameleon.mjs`, `rapid-rabbit-rig.mjs`, +1 more |
| `party-ant.mjs` | Classic Party ant and the team mascots on the score card | index.html (import, L6402) |
| `quick-robot.mjs` | Quick Game robot | index.html (import, L6393) |
| `quick-robot-art.mjs` | Robot frames and playback | index.html (import, L6394), `quick-robot.mjs` |
| `quick-robot-pointing.mjs` | Robot on the wait screen | index.html (import, L6395) |
| `robot-action-timing.mjs` | Robot frame timing | `quick-robot-art.mjs`, `quick-robot.mjs` |
| `pig-rig.mjs` | High Stakes pig, jointed | index.html (import, L6437), `mascot-poses.mjs` |
| `pig-round-reactions.mjs` | Pig round reactions | `mascot-poses.mjs` |
| `rooster-reactions.mjs` | Daily Challenge rooster | index.html (import, L6390), `mascot-poses.mjs` |
| `worlds-fox-reactions.mjs` | Worlds fox | index.html (import, L6388), `mascot-poses.mjs` |
| `team-monkeys.mjs` | Team Worlds monkeys | `mascot-poses.mjs` |
| `team-pair-reactions.mjs` | Team vs Team cats and dogs | `mascot-poses.mjs` |
| `wait-mascot-exit.mjs` | Slides the waiting mascot off when the phase moves on | index.html (import, L6391) |

### Layout, feedback and celebrations

| File | Owns | Loaded by |
|---|---|---|
| `play-layout.mjs` | Pinned game layout (board, middle, buttons) shared by the play screens | index.html (import, L6385) |
| `bottom-actions.mjs` | Bottom button bar layout | index.html (import, L6407) |
| `auto-fit.mjs` | Shrinks labels that do not fit | index.html (import, L6406) |
| `screen-visibility.mjs` | Keeps a single full screen active | index.html (import, L6487) |
| `set-text.mjs` | Changes text cheaply | index.html (import, L6409) |
| `lazy-pictures.mjs` | Loads long picture grids as you scroll | index.html (import, L6408) |
| `physical-keyboard.mjs` | Real keyboards on the on-screen keypads | index.html (import, L6381) |
| `settings-name-editor.mjs` | Name editor in Settings | index.html (import, L6478) |
| `mode-identity.mjs` | Each mode's colors and backgrounds | index.html (import, L6431) |
| `game-polish.mjs` | Menu banners, info medallions and small screen polish | index.html (import, L6410) |
| `ui-delight.mjs` | Tap sparkles and small celebrations | index.html (import, L6441) |
| `lock-in.mjs` | "Lock it in" motion | index.html (import, L6396) |
| `game-motion.mjs` | Submission bounce, new leader and coin sparkle | index.html (import, L6473) |
| `moments.mjs` | Library of short celebration effects | index.html (import, L6397) |
| `round-moments.mjs` | Round events (all-in, last life, narrow escape...) | index.html (import, L6399) |
| `solo-moments.mjs` | Solo celebrations | index.html (import, L6401), `rapid-fire-ui.mjs` |
| `multiplayer-moments.mjs` | Matching guesses, boosts and winners | index.html (import, L6400) |
| `reward-moments.mjs` | Result and reward sequences | index.html (import, L6398) |
| `round-score-reveal.mjs` | Points counting up after a round | index.html (import, L6434) |
| `coin-pouch.mjs` | Toolbar coin pouch | index.html (import, L6392) |
| `audio-lifecycle.mjs` | Stops sound when the app or screen goes away | index.html (import, L6432) |
| `podium-audio.mjs` | Podium sounds | index.html (import, L6433) |
| `share-card.mjs` | Draws the shareable result picture | index.html (on demand, L21483) |

### Tutorials

| File | Owns | Loaded by |
|---|---|---|
| `tutorial.mjs` | First-game tips and the practice list | index.html (import, L6413) |
| `mode-tutorial.mjs` | "How to play" slideshow for each mode | index.html (import, L6416) |
| `more-tutorials.mjs` | Scenes for more modes | `mode-tutorial.mjs` |
| `party-tutorial.mjs` | Classic Party example | `more-tutorials.mjs`, `mode-tutorial.mjs` |
| `high-low-tutorial.mjs` | High/Low example | `mode-tutorial.mjs` |
| `learning-tutorials.mjs` | Scoring and Style lessons | index.html (import, L6412) |
| `menu-tour.mjs` | Guided tour of the menus | index.html (import, L6414) |

### Debug / Admin tools (behind `DEBUG_TOOLS`)

| File | Owns | Loaded by |
|---|---|---|
| `debug-tools.mjs` | Settings > Debug / Admin panel | index.html (import, L6484) |
| `object-picker.mjs` | Set how objects stand and enter | `debug-tools.mjs` |
| `scene-viewer.mjs` | Preview any reveal scene | `debug-tools.mjs` |

### Home screen scenes

| File | Owns | Loaded by |
|---|---|---|
| `home-scene.mjs` | Builds the living Home scene and loads the right one | index.html (script tag, L6364) |
| `home-fx.mjs` | Drifting particles, taps on them and their pops | index.html (script tag, L6363) |
| `home-particle-recipes.mjs` | Particle types per scene | `home-fx.mjs` |
| `home-motion.mjs` | Prop movement and tap reactions | `home-scene.mjs` |
| `home-moving-taps.mjs` | Taps on things that travel | `home-holiday.mjs`, `home-dog-park.mjs`, `home-picnic.mjs`, +12 more |
| `home-idle.mjs` | Small idle gestures | `home-scene.mjs` |
| `home-stories.mjs` | Background stories | `home-scene.mjs` |
| `home-worlds-util.mjs` | Placement helpers for detailed scenes | `home-retro.mjs`, `home-kingdom.mjs`, `home-holiday.mjs`, +9 more |
| `home-refinement-layout.mjs` | Position fixes on top of the generated layout | `home-scene.mjs` |
| `home-art-layout.mjs` | Generated: art positions | `home-scene.mjs`, `home-kitchen.mjs`, `home-unicorn.mjs` |
| `home-art-rig.mjs` | Generated (with one manual patch): moving parts | `home-scene.mjs`, `home-cubes.mjs` |
| `home-new-art.mjs` | Generated: newer art | `home-new-scenes.mjs` |
| `home-layer-sheets.mjs` | Generated: layer sheets | `home-motion.mjs` |
| `home-layer-art.mjs` | Assembles props from layer sheets | `home-new-scenes.mjs`, `home-picnic.mjs`, `home-motion.mjs`, +8 more |
| `home-idle-art.mjs` | Generated: kitchen tool crops | `home-scene.mjs` |
| `home-stories-art.mjs` | Story art cells | `home-stories.mjs` |
| `home-new-scenes.mjs` | Shared parts for newer scenes | `home-scene.mjs`, `home-motion.mjs` |
| `home-flight.mjs` | Flying dragon and birds | `home-scene.mjs`, `home-unicorn.mjs` |
| `home-painted-birds.mjs` | Separates painted birds from the sky | `home-scene.mjs` |
| `home-cubes.mjs` | Turning toy cubes | `home-motion.mjs` |
| `home-arctic.mjs` | Arctic: polar bear | `home-scene.mjs` |
| `home-backyard.mjs` | Backyard ants and bugs | `home-scene.mjs`, `home-motion.mjs` |
| `home-beach-oysters.mjs` | Beach oysters | `home-scene.mjs`, `home-motion.mjs` |
| `home-beach-visitors.mjs` | Beach visitors | `home-scene.mjs` |
| `home-bedroom.mjs` | Home & Bedroom | `home-scene.mjs` |
| `home-birds-bugs.mjs` | Birds & Bugs pond | `home-scene.mjs` |
| `home-cat-room.mjs` | Cat room | `home-scene.mjs` |
| `home-dog-park.mjs` | Dog park | `home-scene.mjs` |
| `home-flamingo.mjs` | Flamingo motion | `home-birds-bugs.mjs` |
| `home-flamingo-art.mjs` | Flamingo poses | `home-birds-bugs.mjs`, `home-flamingo.mjs` |
| `home-gadgets.mjs` | Tools & Gadgets | `home-scene.mjs` |
| `home-garden.mjs` | Garden | `home-scene.mjs` |
| `home-garden-ladybug.mjs` | Garden ladybug | `home-motion.mjs`, `home-garden.mjs` |
| `home-holiday.mjs` | Holiday mix | `home-scene.mjs` |
| `home-jungle.mjs` | Jungle | `home-scene.mjs` |
| `home-kingdom.mjs` | Fairy-tale kingdom dragon | `home-scene.mjs`, `home-motion.mjs` |
| `home-kingdom-art.mjs` | Its art box | `home-kingdom.mjs` |
| `home-kitchen.mjs` | Kitchen | `home-scene.mjs`, `home-motion.mjs` |
| `home-launch-site.mjs` | Rocket launch site | `home-scene.mjs` |
| `home-lighthouse.mjs` | Lighthouse | `home-scene.mjs`, `home-motion.mjs` |
| `home-picnic.mjs` | Picnic | `home-scene.mjs` |
| `home-playroom.mjs` | Playroom | `home-scene.mjs` |
| `home-reef.mjs` | Reef | `home-scene.mjs`, `home-motion.mjs` |
| `home-retro.mjs` | Rec Room | `home-scene.mjs` |
| `home-safari.mjs` | Safari | `home-scene.mjs` |
| `home-space.mjs` | Space | `home-scene.mjs` |
| `home-town.mjs` | Town | `home-scene.mjs` |
| `home-unicorn.mjs` | Unicorn | `home-scene.mjs` |
| `home-watermelon.mjs` | Watermelon ants (the default) | `home-scene.mjs` |
| `home-western.mjs` | Western | `home-scene.mjs` |
| `home-wild.mjs` | Zoo | `home-scene.mjs` |

### Development pages only (never shipped)

| File | Owns | Loaded by |
|---|---|---|
| `artwork-comparison.mjs` | Old/new artwork comparison page | `artwork-comparison.html` |
| `avatar-tier-choices.mjs` | Avatar rarity picks | `avatar-tier-review.mjs` |
| `avatar-tier-review.mjs` | Avatar rarity review page | `avatar-tier-review.html` |
| `cutout-review.mjs` | Cutout review page | `cutout-review.html` |
| `mode-identity-mockups.mjs` | Mode color mockups | `mode-identity-mockups.html` |
| `object-review.mjs` | Object review page | `object-review.html`, `object-review-batch2.html` |
| `object-review-model.mjs` | Its settings model | `object-review.mjs` |
| `object-review-prompts.mjs` | Generated copy of the question wording | `object-review.mjs` |
| `scenery-objects.mjs` | Scene per object page | `scenery-objects.html` |
| `sound-options.mjs` | Sound choices page | `sound-options.html` |
| `sound-review.mjs` | Sound review page | `sound-review.html` |
| `sound-review-scenes.mjs` | Example scenes for the sound pages | `sound-options.mjs` |
| `sound-review-synth.mjs` | Generated copy of the game's synth sounds | `sound-review.mjs`, `sound-options.mjs` |

### Stylesheets (`anim/*.css`)

| File | Styles | Loaded by |
|---|---|---|
| `cozy-system.css` | Shared menu look (cards, buttons, headers) | index.html (stylesheet, L5065) |
| `game-setup.css` | Setup screens (Quick Game, Host Party, presets) | index.html (stylesheet, L5062) |
| `settings-page.css` | Settings page | index.html (stylesheet, L5063) |
| `howto.css` | How to Play page | index.html (stylesheet, L5067) |
| `avatar-picker.css` | Avatar picker | index.html (stylesheet, L5068) |
| `game-polish.css` | Menu banners and screen polish | index.html (stylesheet, L5066) |
| `auto-fit.css` | Label fitting | index.html (stylesheet, L5082) |
| `mode-identity.css` | Mode backgrounds | index.html (stylesheet, L5083) |
| `ui-delight.css` | Tap sparkle and small celebrations | index.html (stylesheet, L5081) |
| `illustrated-details.css` | Illustrated details (timer, meters) | index.html (stylesheet, L5084) |
| `play-layout.css` | Pinned play layout and keypad density. Has its own required checks | index.html (stylesheet, L5095), `powerup-ui.mjs` |
| `short-window.css` | Split screen and very short windows | index.html (stylesheet, L5105) |
| `lock-in.css` | Lock it in | index.html (stylesheet, L5096) |
| `player-tint.css` | Player color on cards | index.html (stylesheet, L5099) |
| `equipped-player-frames.css` | Borders on player cards. Run `test:frames` after any change | index.html (stylesheet, L5089) |
| `game-rewards.css` | Collect screen | index.html (stylesheet, L77) |
| `coin-pouch.css` | Toolbar pouch | index.html (stylesheet, L5102) |
| `code-reward-dialog.css` | Code dialog | index.html (stylesheet, L5064) |
| `object-details.css` | Object card | index.html (stylesheet, L5086) |
| `discoveries.css` | Discovery tiles | `discoveries.mjs` |
| `moments.css` | Celebration effects | index.html (stylesheet, L5097) |
| `reward-moments.css` | Reward sequences | index.html (stylesheet, L5098) |
| `party-finale.css` | Party podium | index.html (stylesheet, L5094) |
| `party-ant.css` | Party ant | index.html (stylesheet, L5101) |
| `quick-robot.css` | Quick Game robot | index.html (stylesheet, L5100) |
| `mascot-poses.css` | Pose-sheet mascots | index.html (stylesheet, L5103) |
| `high-low-reveal.css` | High/Low ocean | index.html (stylesheet, L78) |
| `bluff.css` | Bluff the Room | `bluff-ui.mjs` |
| `mayhem.css` | Maker Mayhem | index.html (stylesheet, L5085), `mayhem-feedback.mjs` |
| `hat-trick.css` | Hat Trick (all scoped to its own screen, plus the podium pig) | index.html (stylesheet) |
| `rapid-fire.css` | Rapid Fire | index.html (stylesheet, L5088) |
| `which-bigger-summary.css` | Which Is Bigger results | index.html (stylesheet, L5087) |
| `survival-results.css` | Survival results | index.html (stylesheet, L5090) |
| `survival-puppets.css` | Survival puppets | index.html (stylesheet, L5091) |
| `daily-extras.css` | Daily streak card | index.html (stylesheet, L5092) |
| `monthly-extras.css` | Monthly trail extras | index.html (stylesheet, L5093) |
| `tutorial.css` | First-game tips | `tutorial.mjs` |
| `mode-tutorial.css` | Mode slideshows | `mode-tutorial.mjs` |
| `learning-tutorials.css` | Scoring and Style lessons | index.html (stylesheet, L5104), `learning-tutorials.mjs` |
| `menu-tour.css` | Menu tour | `menu-tour.mjs` |
| `home-fx.css` | Home title, tiles and particles | index.html (stylesheet, L5069) |
| `home-motion.css` | Home props | index.html (stylesheet, L5070) |
| `home-idle.css` | Home idle gestures | index.html (stylesheet, L5079) |
| `home-stories.css` | Home stories | index.html (stylesheet, L5080) |
| `home-new-scenes.css` | Newer Home scenes | index.html (stylesheet, L5071) |
| `home-cat-room.css` | Cat room | index.html (stylesheet, L5072) |
| `home-jungle.css` | Jungle | index.html (stylesheet, L5073) |
| `home-gadgets.css` | Tools & Gadgets | index.html (stylesheet, L5074) |
| `home-retro.css` | Rec Room | index.html (stylesheet, L5075) |
| `home-bedroom.css` | Home & Bedroom | index.html (stylesheet, L5076) |
| `home-wild.css` | Zoo | index.html (stylesheet, L5077) |
| `home-birds-bugs.css` | Birds & Bugs | index.html (stylesheet, L5078) |
| `avatar-tier-review.css` | Dev page only | `avatar-tier-review.html` |
| `mode-identity-mockups.css` | Dev page only | `mode-identity-mockups.html` |
| `sound-options.css` | Dev page only | `sound-options.html` |
| `sound-review.css` | Dev page only | `sound-review.html`, `artwork-comparison.html` |

## 3. Firebase Realtime Database and Functions

Rules are in `database.rules.json`. Anything not listed there is closed to players. In the table, "guest id" means the phone's 32-character id.

| Path | What it holds | Rules in one line |
|---|---|---|
| `rooms/{roomCode}` | One party room | 4-character codes only. Anyone with the code can read and write (signed-in users only if `config/requireAuth` is true). Name, avatar, guess and id formats are checked |
| `roomReactions/{roomCode}/{id}` | Emoji reactions, kept beside the room so sending one does not touch it. Fields: `playerId`, `name`, `avatar`, `emoji`, `rid`, `sentAt` | Same access as the room. The sender must have a seat, entries can only be added or removed (never edited), and `sentAt` must be within a minute |
| `profiles/{id}` | One player: coins, unlocks, looks, stats, history | Guest id: anyone who knows the id. Account: only that user. `_writeVersion` must go up by exactly 1 |
| `owners/{guestId}` | Which sign-in claimed a guest id | Signed-in read. Can be claimed once, and only removed by its owner |
| `codes/{CODE}` | Redeem codes | Signed-in read of one code. Never writable by players |
| `dailyCombos/{date}`, `monthlyCombos/{month}` | The shared questions | Public read. Written once, never changed |
| `daily/{date}/{id}`, `monthly/{key}/{id}` | Leaderboards: `n` name, `s` score, `a` accuracies, `t` time, `h` hashed guest id | Public read. One entry per player; an account can delete its own |
| `survival/{id}`, `rapidfire/{id}` | All-time bests | Public read. A new score must be higher |
| `survivalDays/{date}/{id}`, `rapidfireDays/{date}/{id}` | Each day's bests, used for the rolling 7-day boards | Same as above, per day |
| `reports/{date}/{id}` | Reports about players' names (`docs/name-reports.md`) | Add only. Nobody can read them from the app |
| `errors/{date}/{id}` | Error reports from phones | Add only. Nobody can read them from the app |
| `publicMatchState` | Play Online: `version` and `games/{code}` with the questions, answers, members and room | Closed. Server only |
| `publicViews/rooms/{code}` | The safe copy of a match that players see | Read only for members of that match. Server writes it |
| `config/requireAuth` | The switch used by the room rules | Not readable or writable by players. Set in the Firebase console |

Leaderboard ids are the account id, or a hash of the guest id (`anim/board-id.mjs`). A raw guest id works like a password for that profile, so never publish one.

### Key fields

**`rooms/{roomCode}`**

| Group | Fields |
|---|---|
| Flow | `phase`, `round`, `gameId`, `settings`, `paused`, `pausedAt`, `lastActive` |
| Clocks | `countdownEndsAt`, `questionClock`, `questionEndsAt`, `graceEndsAt`, `answersEndsAt`, `animStartAt`, `animEndsAt`, `revealAdvanceAt`, `summaryAdvanceAt` |
| Question and answers | `currentQuestion` (its `powerupKey` identifies the question), `guesses/{id}`, `answers`, `picks/{id}` |
| Results | `revealOrder`, `revealIndex`, `lastRoundPoints`, `truthPickedBy`, `finishedPlayers`, `closedAfterFinish` |
| `players/{id}` | `name`, `avatar`, `isHost`, `isBot`, `score`, `joinedAt`, `connected`, `disconnectedAt`, `hiddenAt` (app minimized), `ready`, `questionReady`, looks (`playerFrame`, `avatarColor`, `avatarSticker`, `avatarAura`) |
| Host changes | `hostOriginal`, `pendingHostReclaim`, `soloWait`, `lobbyHold`, `kickChallenges` |
| Object pool | `activePacks`, `seasonPacks`, `fantasyIds` (fixed when the game starts) |
| Mode state | `hs`, `hsQ`, `hsPre`, `hsPicks`, `hsPickAt`, `hsActs`, `hsFakes`, `hsRounds`; `bluff`; `mayhem`; `hattrick`; `hlRoles`, `hlLives`, `hlLast`; `teamWorldQuestions` |

**`profiles/{id}`**: the full list is `defaultProfile()` in `index.html`. Main groups:

- **Money:** `coins`, `freePulls`, `booster`, `powerupReceipts`
- **Unlocks:** `unlockedAvatars`, `cosmetics`, and the `*Packs` and `*Owned` fields
- **Looks:** `avatarFrames`, `avatarColors`, `avatarStickers`, `avatarAuras`
- **Progress:** `stats`, `history`, `achClaimed`, `avatarPoints`
- **Modes:** `daily`, `dailyStreak`, `worlds`, `monthly`, `survival`, `whichBigger`, `rapidFire`
- **Supporter and hosting:** `supporterUntil`, `supporterPlan`, `hostUnlocked`, `hostFreeDates`

### Cloud Functions (`functions/`, region `us-central1`, Node 22)

They only run Play Online. Party rooms and solo modes do not use them.

| Function | Type | What it does |
|---|---|---|
| `publicParty` | Callable | Handles every player action: `join`, `tick`, `ready`, `extend`, `guess`, `pick`, `leave`, `reaction`. Needs a signed-in (or anonymous) user. Changes the match in one transaction, then publishes the safe view. Refuses answers for a question that has finished |
| `publicPartyProjection` | Database trigger on `publicMatchState/games/{code}` | Copies the safe part of a match to `publicViews/rooms/{code}`. Never replaces a newer copy with an older one |
| `publicPartyCleanup` | Every minute | Moves unattended matches on, removes expired ones and republishes the views |

| File | Role |
|---|---|
| `index.mjs` | The three functions, and picking questions |
| `party-engine.mjs` | Match rules: seats, phases, scoring, timeouts. At most 32 matches at once |
| `public-bots.mjs` | Bot players |
| `catalog.json`, `avatar-ids.json`, `reactions.json`, `reveal-timing.mjs` | **Generated from the game** by `scripts/build-public-party-catalog.mjs`. Do not edit by hand |

More detail: [`functions/README.md`](functions/README.md).

## 4. Testing, build and deploy

### Commands

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | The main suite, 69 checks in order: rules, scoring, objects, rooms, saving, packaging, size. Stops at the first failure | Node, Chrome (two checks open a browser) |
| `npm run test:name-report` | Reporting and hiding names on boards, the report queue and rules, and the capsule chances on four phone sizes (`test:two-phones` does the results page of every mode) | Playwright |
| `npm run test:sky-speed` | With 1,500 to 100,000 objects the clouds and scenery stay slow enough to follow (no strobe), and ordinary scenes still move exactly with the camera | Playwright |
| `npm run test:two-phones` | A host and a friend on separate phones sharing one room (network delay, the friend's clock 7 s wrong): join by code, play every lobby game, stay in step, no needless redraws. About 30 minutes; `MODES=bluff node scripts/verify-two-phones-browser.cjs` plays one | Playwright |
| `npm run test:hat-trick` | Hat Trick rules, every screen on six phone sizes with 2 to 10 players, then four whole games (needs `npm run sync-www` first). About 25 minutes; `CASE=390x780:1:anim node scripts/verify-hat-trick-browser.cjs` plays one | Playwright |
| `npm run test:all-modes` | Builds `www/`, then plays Classic Party, Quick Game, High/Low, High Stakes, Hat Trick, Bluff and Mayhem from Home and back with a fake database. Takes 15 to 20 minutes. `MODES=quick,bluff` runs fewer | Playwright |
| `npm run test:back` | Phone Back on every menu and pop-up, ignored during a round; Escape; screen reader labels | Playwright |
| `npm run test:short-window` | Split screen and tiny windows: every key and Lock it in can be tapped, solo and party | Playwright |
| `npm run test:db-rules` | The database rules against the Firebase emulator: normal play is allowed, abuse is refused | Firebase CLI and Java. Run on the PC, not in the cloud workspace |

- **Playwright is not in `package.json`.** Install it separately, or set `NODE_PATH` to a global install.
- **Checks required by area** (borders, keypads, results, layout, objects) are in [`CLAUDE.md`](CLAUDE.md).
- **Other rules tests** that also need the emulator: `test:profile-rules`, `test:delete-rules`, `test:room-auth-rules`.
- **Many more** `test:*` scripts are in `package.json`, one per feature.

**Failures that are not from your change.** Compare with an untouched copy of `main` first.

- On December 22, 2026, `test:high-low` (bottle text 3 px low), `test:offline` and `test:rapid-fire` failed in the cloud workspace on unchanged code.
- `test:lobby` sometimes fails on High Stakes animation timing.
- `test:no-walls` can hit its own time limit on a slow machine. `PLAY_LAYOUT_LIMIT_MS=330000` gives it longer.
- An older list is in [`scripts/KNOWN-FAILING-TESTS.md`](scripts/KNOWN-FAILING-TESTS.md).

### How `www/` works

`npm run sync-www` rebuilds `www/` from scratch. It is the version that ships.

1. Copies only the files listed by `scripts/production-files.cjs` (no review pages, tools or source art).
2. Moves the big inline module from `index.html` into `www/app.mjs`, unchanged and with the same line numbers, so phones load it faster (`scripts/pack-index.cjs`).
3. Adds the Content Security Policy to the page. A new outside address must be added there, or the shipped game will block it.
4. Writes `app-version.json` from the commit time and hash.

Things to know:

- **Always edit `index.html` and `anim/`, never `www/`.**
- `sync-www` also rewrites `anim/object-recency.js`. If you did not mean to change it, run `git checkout anim/object-recency.js`.
- `index.html` must keep exactly one inline `<script type="module">`.
- `npm run test:package` rebuilds `www/` and checks the result.

### What gets deployed, and how

| Changed | How it goes live |
|---|---|
| Game code, art, sounds | **Automatic.** A push to `main` runs "Publish app live update": build, check, publish the update for the app, then deploy the website. About 4 minutes |
| `database.rules.json` | **By hand:** `npm run test:db-rules`, then `firebase deploy --only database --project measuring-game`. When code needs a new path, deploy the rules first |
| Cloud Functions | **By hand:** `firebase deploy --only functions:public-party --project measuring-game` |
| Native Android code or plugins | **New APK or bundle**, built on the owner's PC (`npm run cap:sync`, then the Android build). A live update cannot change these |

**Deploy the functions after changing any of these.** Until then, Play Online keeps using the old version while the rest of the game uses the new one.

- Anything in `functions/`
- Object sizes, names, wording, holiday packs, or how objects stand and enter
- The timing of the stacking animation in `anim/stack-anim.js`
- The list of avatars or reactions

The deploy runs `build-public-party-catalog.mjs` first, so the generated files are always fresh. Commit them if they changed.

Other workflows: "Clean up stale rooms" runs daily and deletes rooms idle for 24 hours, Survival and Rapid Fire day scores older than 10 days and error reports and name reports older than 90 (`cleanup-old-data.mjs`). "Build Android APK", "Migrate leaderboard ids" and "Clean up Hosting preview channels" are run by hand.

## 5. Known constraints and launch stubs

### Launch stubs: leave these alone

The game is not live yet. These stand in for real ads and payments, and the owner has asked that they stay **exactly as they are** until launch work begins. Do not remove, rename, refactor or "clean up" any of them unless the owner asks for that by name.

| Name | Where | What it does now | At launch |
|---|---|---|---|
| `DEBUG_TOOLS` | `index.html`, about 6485 | `true`. Shows Settings > Debug / Admin (unlock anything, set coins, object picker, scene viewer) and lets one test code be redeemed repeatedly | Set to `false` |
| `showFakeAd()` | about 8046 | A 2-second pretend ad. Resolves `true` when closed | Replace the inside with a real rewarded ad |
| `showFakePurchase()` | about 8075 | A pretend purchase card. "Buy Now" always succeeds and nothing is charged | Replace with real Google Play billing |
| `buyOrEquipCosmetic()` | about 8365 | Older buy-and-equip helper for `COSMETIC_CATALOG`. **Nothing calls it today**, so it looks like dead code | Kept on purpose. The owner decides |

Related wrappers: `adOrPass()` (about 8112) skips the ad for Supporters, and `purchase()` (about 8074) is the single place real billing is meant to plug in. Some buttons still call the two fake functions directly.

### Other switches to flip at launch

| Switch | Now | At launch |
|---|---|---|
| `DAILY_PLAYTEST_REPLAY` (about 14745) | `true`, so the Daily Challenge can be replayed | `false` |
| `CLASSIC_NEEDS_HUMAN` (about 23411) | `false`, so bots count as the second player | `true` |
| `config/requireAuth` (database) | Set in the Firebase console; missing or `false` means open rooms | `true`, after a two-phone test |

The full list is [`docs/pre-launch.md`](docs/pre-launch.md).

### Technical constraints

- **Never write to a room with a plain `update()` for a phase change, guess or pick.** Firebase saves writes made without signal and sends them later, possibly into the wrong round. Use `hostStep()` and `sendMyAnswer()`.
- **Always use the database wrappers**, never the `fb*` functions directly. They handle on-phone rooms, offline profiles, Play Online and the write gate.
- **The write gate must stay.** Firebase SDK 10.13 can lose a room transaction forever if the same phone writes to that room twice while it is in flight. `createWriteGate` makes those writes wait.
- **No transactions on a whole profile.** They used to fail and freeze saving. The wrapper turns them into small versioned updates.
- **Party rooms trust the players.** The host's phone does the scoring, and anyone with the code can write to the room. Only Play Online is checked by the server. Plans are in [`docs/anti-cheat.md`](docs/anti-cheat.md).
- **The game loads Firebase 10.13.0 from Google's servers.** The `firebase` version in `package.json` is not what the page uses.
- **Smallest supported phone is 320 x 650.** 320 x 568 is unsupported on purpose.
- **Never commit** keystores, passwords or service account keys.
