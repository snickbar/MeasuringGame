# Mascot reaction polish v24

Created with the built-in image tool, with real transparency. Original generations and matching references are retained here; production uses the small WebP banks in `icons/mascot-poses`.

## Changes

- High Stakes pig: a second disappointed gesture, touching his hat brim sheepishly, plus two connecting drawings and a matching blink. No chips return after a toss.
- Worlds fox: a second worried gesture, scratching his cheek. The balloon envelope and basket retain the original pixels. Both worried choices continue their quiet facial idle.
- Existing sprite mascots: exhaust a bag of their existing reaction choices before repeating, with no immediate repeat across bags. A repaint keeps the same round choice.
- Monthly question: reuse the registered squirrel's fixed-body idle rather than the older tail-hug drawings that changed size.
- Monthly sad throw: new matching hold/release/settle drawings share their planted feet and tail. The tail joint stays above the feet and behind the hip. Corrected sad blinks reuse the exact decoded body outside the eye region.
- Monthly alternate sad gesture: shares the corrected planted feet. Existing toss times and final-summary acorn states remain intact.

## Runtime files

`pig-variants-v24.webp`: 4 cells. `worlds-variants-v24.webp`: 5 cells. `monthly-grounded-eyes-v24.webp`: 2 cells. The existing Monthly main and v23 gesture sheets are updated in place. `registration.json` records final sizes; all production sprite cells remain 256 px. Generated originals do not ship.

## Testing checklist

1. **Monthly question:** leave the keypad open for 10 seconds. Body/head size and planted feet stay steady; blinking and tail motion continue without a tail appearing from a foot.
2. **Monthly poor answer:** watch the acorn leave once, then leave the result open through a blink. Feet stay planted during hold/release/settle; no acorn returns. Repeat for both sad choices.
3. **High Stakes:** try winning, mixed and losing rounds. Watch for both disappointed gestures, quiet movement after they settle, and chips staying gone after a toss.
4. **Worlds:** lower the running average on several rounds to see the two worried choices. Balloon and basket stay the same size while the fox reacts and blinks.
5. **Other modes:** play several rounds in Party, Team vs Team, Daily, Team Worlds and High/Low. Existing happy/mixed/sad gestures should cycle before repeating. Bird/shark and paired characters keep their independent timing.
6. **All modes:** check transitions, wait-to-reveal exits, equipped frames, the bottom Lock button, and reduced motion. Repainting/rejoining should preserve the current reaction.

Validation: full mascot suite; new real-screen checks at 360/390/412 px; fixed-body/blink/foot/prop checks; player frames; keypad feedback and fit; result fit; CSS, animation-property, package and app-size checks.
