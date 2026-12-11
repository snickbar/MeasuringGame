# Complete mascot pass v25

## What changed

High Stakes previously had two separate problems: the question idle cycled through different bodies, while the player-by-player result walkthrough deliberately held new poses instantly. One articulated pig now covers the dealer, question/locked answer, result walkthrough, own result, final results and any shared podium actor. The hat, head, monocle, torso and planted feet are the same picture throughout; arms rotate continuously, small expression regions blend, and the live pose survives redraws. Reduced motion retains that same renderer. Winning chips release once and do not return after the toss.

Rapid Fire now has two cheers, two disappointed gestures, three offers and two greetings. All settled poses keep gentle joint movement; the timer rabbit also blinks/moves his ears while holding each clock expression. Mayhem has three tap reactions and two win/lose/landing reactions, preserving the selected gesture on repaint and blending back to idle without a snap. Survival has two follow-throughs for every battle outcome, with identical impact timing and continuing small helmet/dragon movements. The dragon torso no longer scales. Elephant/mouse drawn choices exhaust each group before repeating.

The other mascots retain the improvements already checked in v22-v24. Their full existing regression checks run alongside this pass. Static menu/tutorial illustrations remain static; animated gameplay and result instances use the shared controllers.

## Appearance inventory

| Mascot | Instances to check |
|---|---|
| Classic Party ant | Locked-answer wait, reveal reactions, final podium; flag present throughout |
| Quick Game robot | Question/card perch, locked-answer wait, each answer reveal, round summary, podium |
| Team vs Team cats/dogs | Locked-answer wait, win/mixed/loss reactions, final podium |
| High/Low bird and shark | Waiting and result cards, both role outcomes, independent starts/holds/blinks |
| High Stakes pig | Opening dealer, question idle, locked choice, every player in the result walkthrough, own result, final win/tie/loss, shared podium if shown |
| Bluff raccoon | Making/writing, scale reveal, fooled-player result, round summary, final results/podium |
| Daily rooster | Question idle, answer/result reactions, final result |
| Monthly squirrel | Question idle, all answer reactions/throws, level/final result and held-acorn summary |
| Worlds fox | Each up/same/down average result and final level result |
| Team Worlds monkeys | Question/locked wait, slide out, answer/average result, round/final summary |
| Which Is Bigger elephant/mouse | Choice screen, locked/wait states, transition into next choice, all three correct/wrong result variants, final result |
| Rapid Fire rabbit | Timer calm/worried/panic/surprise/cheer/wince, intro, continue offer, good and poor end result |
| Mayhem chameleon | First-round wait, maker/choosing, watching wheel, rule landing, question, answer/round results, taps while moving |
| Survival knight/dragon | Safe, lost life, shield save, record/end screen, replay and idle between repeats |

## Testing checklist

1. Leave each question/wait/result open for about ten seconds. Watch for quiet movement and independent blinks rather than freezing or replaying transition fragments.
2. Trigger happy, mixed and disappointed outcomes over several rounds. Look for different appropriate gestures before repeats.
3. In High Stakes, watch the entire player walkthrough and your own winning gesture. Arms should travel between poses; body/hat/monocle/feet should stay the same size and location. Repeat with losses, a fresh deal and final results.
4. Watch props throughout transitions: ant flag stays present, pig chips and squirrel acorn stay gone after release, fox balloon/basket and raccoon notebook remain attached.
5. Let moving mascots finish a reaction. Rabbit/chameleon should settle smoothly into idle; bird/shark and paired characters should not blink together.
6. Try a screen redraw/rejoin and pause/resume, then Reduced Animation. No body swap or sudden zoom; reduced motion should settle quietly. Switch back to Full and check that motion resumes.
7. Check that equipped player frames, object labels and bottom buttons remain visible on your phone.

## Artwork and implementation

The built-in image tool created the retained transparent originals. `prompts.json` records the art requests. `build.py` packs the fixed body, two arms, chips, immutable gold details and small expression regions. Runtime files are under `icons/mascot-poses/pig-rig-v25`; `registration.json` records their size. Other new gestures reuse existing artwork and joints. Review/source files do not ship.

Validation covers actual phone-sized dealer/question/walkthrough/final screens, fixed body/hat/feet pixels through seventy pig samples, redraw continuity, full rig variety, live chameleon gestures, rabbit body dimensions, Survival impact timing, existing mascot suites, player frames, input feedback, result/keypad fit, package contents and size.
