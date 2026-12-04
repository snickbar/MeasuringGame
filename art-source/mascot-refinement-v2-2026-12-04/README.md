# Mascot refinement v2

Three small registered animation banks preserve the current character designs:

- Bluff: 11 frames, including existing notebook poses, two drawn steps into each
  result, a matching notebook shrug, and a resting blink. One shared body/head
  scale replaces the separate result picture sizes. The notebook remains held.
- Monthly: 25 frames, approved endpoints plus connecting artwork for the acorn
  hold, release and empty-handed settle, puzzled gesture and cheer. The first
  generated cheer step was a thinking gesture, so it is retained only in source,
  not played. The cheer release matches the flying acorn at 1.08 seconds. Other
  tosses release at 1.54 seconds and finish once; the acorn never reappears.
- Quick robot: 20 frames, existing endpoints plus whistle and antenna steps.
  Those gestures play forward and backward; abrupt wave/hop poses are omitted
  from this quiet idle until they have appropriate connecting drawings.

`generations.json` records prompts and source locations. Original PNGs and
reference collages remain here; only the three WebP strips ship. `build.py`
extracts/cleans alpha and registers each character using an anatomical landmark
(raccoon head span, squirrel cream muzzle, robot green screen), with one shared
safety adjustment. Raised arms, tails and airborne confetti cannot determine
individual character scale. `registration.json` records all frame measurements.
The old robot idle strip remains in source but is excluded from the app package.

Playback is in `anim/refined-mascot-timing.mjs` and the existing mascot controller.
The shared idle animation now rotates slightly without enlarging characters.
Validate with `node scripts/verify-mascot-refinements.mjs` and its browser check.
