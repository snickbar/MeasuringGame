# High Stakes pig personality correction v26

The first fixed-body pig lost the older character's personality. Long narrow arms looked disconnected, the chip-playing idle had become a small arm sway, and a pot winner initially saw disappointment while the pig walked through losing players. Cached expressions could also carry a sad face into a new winning pose.

This revision restores the older half-lidded, cheeky poker pig and his single red-and-white chip. Short, plump hooves attach inside the shoulders. Idle lifts, flips edge-on, catches and admires one chip, then pauses. Wins raise the hooves or toss the chip once; settled poses blink, wag the tail and make small appropriate gestures. Body, hat, feet and canvas dimensions remain fixed. Only the arms ease from a previous pose; the new result's correct expression appears immediately.

A pot winner sees a happy pig from the beginning of the result walkthrough through their own celebration, including after redraw/rejoin. Other players' cards are still highlighted in order. Dealer, question/locked choice, result walkthrough, own result and final/podium pig appearances share this controller. Static menu/tutorial drawings retain the older art.

## Test on your phone

1. Leave a High Stakes question open for a few seconds. He should flip and catch one chip, with a quiet pause, natural blinks and short hooves connected to his body.
2. Win a pot. He should smile immediately and remain happy while the player highlights move around the table, then celebrate your result. No initial frown.
3. Lose a hand, then win one. Watch the first moment of the new result: the sad face must not carry over. Repeat after a screen redraw/rejoin.
4. Watch both winning gestures. A tossed chip leaves once; it should not return after release. Idle flips always return to the same hoof.
5. Check the opening dealer and final win/loss screens. His proportions should match the question pig, with no changing body size or detached hooves.
6. Try Reduced Animation, then Full. Reduced stays still; Full resumes moving.

## Artwork

The built-in image tool made the retained transparent `parts-original.png` and `expressions-original.png`; `prompts.json` records both requests. `build.py` packs the fixed body, short hooves, single chip and expression regions into `icons/mascot-poses/pig-personality-v26/`. Source/review assets do not ship. The replaced v25 art remains in source but is excluded from app packages. Only the rendered expression regions are packed, preserving the reviewed pixels exactly. The six runtime pictures total 50,174 bytes, 33,066 bytes less than the replaced v25 set. `animation-poses.png` shows twelve rendered idle/flip/catch/reaction samples.

## Validation

New real-app checks cover immediate positive expression through the complete winning walkthrough, redraw, cached loss-to-win/rejoin, actual first-frame mouth pixels, one visible idle chip, flip/catch movement and native hoof dimensions at 360/390/412 px. Existing v25 checks retain dealer, question, mixed walkthrough, own result, final win/loss, fixed anatomy through seventy samples and Reduced Animation coverage. Frame, input, phone-layout, CSS, animation and production-package checks run before release.
