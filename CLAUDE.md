# Size Em Up! - rules for changes

Read ARCHITECTURE.md before exploring the code.

## Equipped player frames must never be lost (check EVERY time)
Players can equip a custom border ("player frame"). It must show on every player card in every mode: High Stakes cards
(including your turn), High/Low player cards, score cards, High Stakes final rows, lobby cards, Bluff cards.
Changes to card layout, borders, backgrounds, glows, padding or z-index keep breaking it, so after ANY such change:

1. Run `npm run test:frames` (scripts/verify-frames-browser.cjs). It checks every card template still renders the frame
   and, in a real browser, that the frame picture is drawn, visible and not turned off by another rule.
2. If you add a new kind of player card, give it the frame: add `player-frame-host` to the card (see `hsFrameCls(p)`),
   append the frame art (see `hsFrameArt(p)` / `showPlayerFrame`), and add the card to the case list in that script.
3. A card's own border or glow must never replace the frame. Keep the card border transparent and draw glows on
   pseudo-elements underneath the frame art (see `.hs-pl.turn.player-frame-host`).

## Other checks before pushing
`npm run sync-www`, `npm run test:css`, `node scripts/verify-animation-properties.mjs`, `node scripts/verify-size-budget.mjs`.
When the user points out a visual problem on one screen, check and fix it on every game mode and screen.

## Number keypads must keep their feedback (check EVERY time)
Every number keypad presses on touch-down and gives the tap sound, a tiny buzz and a brief brightness glow on the key and the typed number
(`numpadFeedback`, the team keypad handler, and the shared `.dc-key` handler (every typed-answer keypad except the team one is built by `kpKeysHtml()`)). Never replace them with click-only handlers, and
give any new keypad kind the same treatment. Run `npm run test:numpad` after touching keypads, question screens or input code.

## Keypads must never pass the bottom edge (check EVERY time)
Every mode's keypad and its Lock/Submit button must stay fully on screen, and the question board must not collapse, on small phones.
After touching keypads, key sizes, the question board or `anim/play-layout.*`, run `npm run test:keypad-fit` (the pinned-layout audit at
320x650, 360x640, 360x740, 390x650, 392x830 and 412x915; Bluff has no keypad so it is skipped). If a screen is too tall, shrink the keys
(the density rules in `anim/play-layout.css`) rather than let anything run off the bottom. 320x650 is supported and checked. 320x568 (a 2016 iPhone SE) is officially unsupported: Worlds, High/Low and Team Worlds overflow there on purpose (decided November 30, 2026), but the input area keeps scrolling (`overflow:auto`) so every key can still be reached above the Lock button. Never turn that scrolling off, and do not add 320x568 to the audits.

## Result screens must fit (check EVERY time)
After touching the answer reveal papers, the wait scene after Lock it in, `anim/play-layout.*` or the reveal CSS, run `npm run test:result-fit`
(360x640, 360x740, 393x786, 412x915). It fails on a big empty gap under the question board, papers shrunk below 0.65, the last paper unable to
scroll into view, or a wait screen that overflows. Not every paper has to be visible at once: with many players the worst ones may scroll away,
but the papers must not shrink tiny to fit all 10.

## The default avatar only changes in Settings
Picking an avatar for one game (the name/avatar screen, its random button, or the automatic swap when someone else has taken yours) only changes
`currentAvatar` for that game. The saved default (`mg_avatar`) is written only by `setDefaultAvatar()`, called from the Settings picker (and its random
button) and Equip in the shop. A new game starts from `defaultAvatarId()`. Run `npm run test:avatar-default` after touching avatar pickers.

## The party result layout must survive the phase change
`applyPhase` clears `data-play-layout` on every non-question phase (`restoreHighLow`). Reveal and summary put it back with `keepParty`; without it the papers and score cards are cut by a flat edge under the board even though the test fixtures (which set the attribute by hand) pass. Run `npm run test:result-layout` after touching `applyPhase` or the play-layout.

## No invisible walls (check EVERY time)
No box may clip, mask or scroll-cut content along an axis that cannot scroll, and scroll areas reach up/down behind transparent chrome (board, status row, power-up tray, button bars) so no flat edge ever cuts a card in view.
Run `npm run test:no-walls` (320x650, 360x640, 390x780, 412x915) after touching any `overflow`, `clip-path`, `mask`, scroll box or `anim/play-layout.*`. Boxes that clip on purpose live in `WALL_ALLOW` in `scripts/verify-play-layout-browser.cjs`
with the reason; add to it only for a visible, bordered decorative frame. The power-up tray pads the score sidebar, so `anim/powerup-ui.mjs` must keep publishing `--sc-pu` (checked by `test:result-layout`).

## Every object needs its own measuring sentence (check EVERY time)
Each object (including ones still waiting for art) has a line in `anim/measure-details.mjs`: "Measured from X to Y." plus optional chips (`✓ Includes…` / `✗ Not…`). Never leave the generic "longest side" fallback. When adding objects, write the sentence, then make sure the guide arrow agrees with it (`anim/measurement-guides.mjs`: pictures about as wide as tall need `VERTICAL_LENGTH` when the sentence runs top to bottom). Run `node scripts/verify-object-description-audit.mjs` and `node scripts/verify-thumbnail-guides.mjs`; the first fails on any object without a sentence.
