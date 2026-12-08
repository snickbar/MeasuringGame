# Supporter Pass and the ad spots

Decided with the owner on November 27, 2026. Prices and limits are a proposal that can change; everything is built with a fake purchase and a fake ad until launch (see pre-launch.md).

## The pass
- $4.99 a month or $34.99 a year. It is a time window (`profile.supporterUntil`, server milliseconds, plus `supporterPlan`), so it simply stops when the time runs out. Buying again adds time on top.
- Shop > Offers: the pass card sits under the Party Mode card until Party Mode is owned, then goes on top (`renderSupporterUi`). The card opens a details sheet with Monthly / Yearly.
- Perks:
  1. **Double coins with no ad.** Every "watch an ad to double" button becomes "Double coins · Free". It is still one tap, and still only double, never 4x. All the sites go through `adOrPass()`; the game reward screen gets the same through its `ad` and `free` ports (anim/game-rewards.mjs).
  2. **One free random capsule pull a day** (`profile.passPullDate`, claimed from the pass card or the Capsules tab; adds to `freePulls`).
  3. **Exclusive looks** (below): one aura, one border, name colors (no medal beside the name since December 7; bots never show a colour).
- Nothing the pass gives changes how a game is won, so it is never pay-to-win. No gold player card (yellow is already a player color).

## Exclusive looks
- One Founders aura, **Eclipse** (`SUPPORTER_AURAS`, anim/avatar-auras.mjs): a big gold starburst behind the head (two star layers turning slowly in opposite directions), with a warm glow and white sparkles; in its own fixed gold, never the card color. It is picked in the **normal Aura slot** of an avatar (Choose your avatar > Edit, or the avatar card), after the ordinary auras, but only a Founder can see or pick it: `aurasFor` lists it and `auraAllowed` accepts it only while `isSupporter()`. It needs the same Avatar Level (6) as every aura. It is saved like any aura (`profile.avatarAuras`), so it simply stops showing if the pass ends and comes back on renewal. Bots never wear it.
- **Gyroscope** (three tilted rings turning in 3D, each with a bead of light) is a normal aura for everyone, in the card color (`AURAS`).
- Six name colors in `NAME_COLOURS` (index.html), with a glowing golden one (`profile.supporterNameColor`). They keep a dark outline so they read on any card color.
- Name colors are chosen in the pass card > View your extras (`openSupporterExtras`), one full page that fits without scrolling (no Equip button: tapping a color equips it). The colour can also be flipped on both avatar cards (a SUPPORTER row with arrows under Aura): the Settings card saves it, the in-game Edit card ("This game only") changes it for that game only (`gameNameColor`). Finish: gold title with a bobbing medal and twinkles (placeholder until the banner art), drifting hearts, floating entrance, glowing preview card, check badge on the picked tile, sparkle burst on a pick (Web Animations); all endless motion is transform/opacity only and off for reduced motion: the sample avatar with your name, then "Bonus just for supporters: Choose your name color" (with Equip), then an "Also available for supporters" box with the Border and the Aura. Those two only **show what a Founder gets** (tap to preview on the sample avatar, tap again to remove; no Equip button) and say where to pick them.
- Everyone sees them: a supporter's room entry carries `supporter` and `nameColor` (`supporterRoomLook`, kept in step by `syncSupporterLookToRoom`); the aura and border ride in the room entry's normal `avatarAura` and `playerFrame` fields. `nameHtml(player)` draws the medal (before the name, so a long name never hides it) and the color on the player cards.
- **Jewel Setting border** (frame 24, `supporterFrames` in anim/player-frames.mjs): a thick gold bezel with a faceted gem at each corner and pearls along the edges. It is picked in the **normal Borders list** of an avatar (Level 3, like every border), visible only to a Founder (`frameAllowed`/`framesFor`). Like every border it follows the player's card color in each game: only the gold (band, claws, cups) is recoloured, the four gems and the pearls keep their own colors (`tintFrame` in index.html, hue-selective). Nobody can earn it from the ordinary rules (`canUsePlayerFrame` refuses it) and bots never wear it. Picture: `anim/player-frames/24.png` (also `equipped-24.png`, the untinted look), source in `art-source/player-frames/`. Tests: `npm run test:founder-pickers` (who can see and pick the two Founders items), `test:jewel-frame`, `test:frames` (try `FRAME_TEST_ID=24`), `test:supporter-pass`.

## Ad spots (rewarded ads only, nobody is forced to watch)
- Ad meter on the Capsules tab: watch 3 ads, get 1 random pull, once a day. This is the only capped spot.
- Free power-ups: any power-up you cannot afford is free for one ad, once per power-up per question, no daily cap.
- Double coins after a game, free revive in solo modes, the Coin Booster ad, and one extra hosted game.
- A 2-second guard after any ad stops a stray tap from starting another.

## Tests
`npm run test:supporter-pass`, `test:ad-meter`, `test:free-powerups`, `test:auras`. To check that a supporter's name color never break a card, run the layout tests with `SUP_STRESS=1` (every player becomes a supporter), for example
`SUP_STRESS=1 PLAY_LAYOUT_RESULTS=1 PLAY_LAYOUT_SIZES='[[360,640],[412,915]]' node scripts/verify-play-layout-browser.cjs`.
