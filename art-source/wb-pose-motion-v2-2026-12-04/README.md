# Which Is Bigger choice mascots v2

Adds two drawn steps into each of the six existing elephant and mouse gestures,
plus four neutral glance/blink drawings per character. Existing endpoint art is
retained. Each character uses one 30-frame WebP atlas: seven endpoints, twelve
connecting drawings, seven existing blink drawings and four new idle drawings.

All cells are 352 square and share a foot line at y=342. The game renders cells
at 176 CSS pixels, with fixed wrappers so pose changes cannot shift the cards.
The mouse's neutral stance now matches the other mouse poses in physical size.
The elephant rises naturally from its four-footed neutral stance into upright
gestures. Ordinary held gestures blink and breathe rather than replaying their
entrance, and neutral idle glances return through the same drawings.

`generations.json` records the prompts and original generation locations;
`originals` retains the four source sheets. The mouse's first sheet received a
background-only transparency correction before extraction. `build.py` extracts
the drawings, removes isolated alpha flecks, registers them against the existing
poses, and exports the two runtime atlases. `registration.json` records every
frame's bounds. Review JPGs are contact sheets on a cream background.

Runtime addition: approximately 1.15 MiB for both atlases. Source and review
files do not ship. Verify with `node scripts/verify-wb-pose-motion.mjs` and
`node scripts/verify-wb-pose-motion-browser.cjs`; the latter exercises the real
choice screen with an isolated profile at three phone widths.
