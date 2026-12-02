# Home movement ideas to revisit

Saved November 1, 2026. The first ambient-movement pass is implemented below; later ideas remain discussion only.

## Current Home polish pass — November 29

Keep two tracks active: finish the remaining scenery/tappable improvements, and smooth the large foreground characters' abrupt pose changes. Do not replace the broader scenery work with a small-critter-only animation pass. Review one scene at a time, preserve approved compositions and character identities, keep haptic feedback, honor reduced motion, and refresh the Style preview whenever the scene changes.

- The recent scenery pass is published for Garden, Backyard, Town, Dog Park, Launch Pad, Playroom, Safari, Underwater, Picnic, Arctic, Make Believe, Western, Space, Cat Room, Seaside, Kitchen and Kingdom.
- Beach / Toybox subject swap: oysters replace the Beach cubes; the original cube artwork and turning cap move beside the Toybox robot instead of blocks. Eight fixed closed shells support one hinged top oyster with a pearl: an occasional quiet peek, or a wider tap-to-open/wobble/glint/close reaction. Preserve the surfboard, robot, back-layer visitors, tap haptics, reduced motion and both Style previews. The remaining Beach scenery/tappable-visitor polish can still be reviewed separately.
- Garden: retain the sunflower and ladybug stack, distant potting shed/fence and tappable watering can/planter; the snail was removed after review. The top ladybug rests with open/blinking eyes and red covers down over his back. Those same two hinged panels open for a quiet, gentler idle motion after long rests, or a stronger four-flap wink/lift reaction on tap. A tap takes over the current idle angles smoothly. Covers return down over the abdomen after each action; no duplicate shell, fades or rotateY collapse. Keep haptics on taps only, no queued taps, reduced motion, cleanup and a refreshed Style preview.
- Seaside now has treasure chests, a rocky shoreline, a single moving sailboat, a continuous beam that accelerates on tap, and sixteen registered lid poses over a fixed chest body. Old unused chest poses stay in source but no longer ship. New lid/body artwork totals 761,702 bytes versus 637,620 bytes for the replaced set: 124,082 bytes net artwork growth.
- Pond / flamingo: use complete drawings with the bent near leg kept in front throughout the tap reaction. Register both planted hip and sole so the standing leg does not shrink as the head/wing moves. Tap reaction now takes 620 ms with quick 80 ms connecting beats; idle leg changes take 180 ms. Preserve haptics, reduced motion, head lift, cleanup and no queued taps. Retired pose banks stay in source and do not ship.
- Still to review for the newer general scenery pass: Beach. Holiday Mixup now has the approved autumn tree, summer cove and occasional sky fireworks. Workshop Yard was reviewed and accepted without another scenery pass. Start from existing effects rather than treating these as blank scenes; Beach already has its cruise ship and dolphin, for example. Proposed additions need the same scene-by-scene review as earlier changes.
- Jungle, Zoo, Fireside and Rec Room were already described as satisfactory by the user; their absence from the recent preview refresh list does not mean they need a redesign. They can still receive targeted foreground animation fixes where a pose change is visibly abrupt.
- For subsequent animation work, prioritize the large main subjects over tiny background animals. Stable character identity and body scale matter more than frame count. Prefer isolated parts with continuous joint motion where practical; use a small consistent pose set when anatomy must change. Reuse the same frame sequence in reverse where appropriate, register frames to common anchors, and measure the size change rather than defaulting every action to sixteen frames.

## Implemented ambient pass

- Kitchen: separate utensils sway from fixed peg holes; the clean wall has no duplicate tools.
- Games: a restrained surfboard rock, with a long rest.
- Town: small flag flutters between larger tap actions.
- Wheels: porthole glint and staggered engine lights, appropriate to the rocket artwork.
- Ants: staggered antenna twitches with quieter intervals.
- Sunflower: a brief pollen shake from the flower head, also responding to the flower tap.
- Snacks: strawberry leaves rustle with a longer rest.
- Corgi: occasional ear perks using the existing isolated ears.
- Lighthouse: a small shore wash, behind the foreground objects.
- Underwater: two anchored background seaweed clusters catch the current.
- Toy Box: an occasional antenna light pulse.
- Penguin: a small cold-breath puff from the beak.
- Desert: the existing attached flower nudges in a gust.
- Giraffe: quieter attentive ear flicks; a new directional eye pose is not part of this pass.
- Castle: a short sleepy eye peek using the existing expression patch.
- Space: a brief exhaust boost and an occasional shooting star behind the characters and rocket.
- Make Believe: a short occasional wink and slower tail sway, using existing complete poses rather than cutting a new ear out of the body.
- Holiday Mixup: a gentle gift-stack wiggle between tap surprises.

All detail animations use the scene's existing pause/disposal and reduced-motion handling. Ambient motion never synthesizes taps, queues reactions or plays new sounds. Button sparkles are unchanged.

## Approved second pass — November 1

- Wheels: a small robot rides a unicycle behind the rocket/cones. Articulated legs follow the pedals; wheel rotation matches linear travel and reverses visually on return crossings.
- Toy Box: an independently layered jack-in-the-box opens automatically and on tap. Active taps never queue or restart it. The beach ball now has separate horizontal, vertical and rotation layers, keeping its sideways speed steady through each bounce.
- Missing measurement objects are recorded in `docs/object-backlog.md`. The subsequent approved batch integrated cherry, mouse, spinning top, toy jack, seal, satellite, crab, tumbleweed, spaghetti strainer and soup ladle as regular measurement objects.
- Make Believe: a gray rabbit hops along the farther path, pauses in a settled pose, and passes behind the foreground. Original fairy remains.
- Surfboard beach: a slow distant cruise ship and occasional dolphin leap with entry/exit splashes. Dolphin stays clipped below the water before/after the leap; both sit behind foreground subjects.

### Home object audit for discussion

Confirmed existing measurement objects: bicycle, unicycle, jack-in-the-box, dolphin, cruise ship, rabbit, pigeon, honeybee, butterfly, ladybug, jellyfish, flying saucer, and the main foreground subjects/props (including lighthouse, refrigerator, corgi, turtle, ice cream cone and crocodile/alligator).

The audit's missing objects are now integrated: cherry, mouse, spinning top, a single toy jack, seal, satellite, ordinary crab, tumbleweed, spaghetti strainer, soup ladle, seagull, small songbird, puffin, hawk, tropical fish, cheese wedge and kitchen whisk. Cooking turner was declined by the user on November 6; the existing grill spatula remains. No additions remain outstanding from this audit. See the object backlog for current status.

The ball fix is implemented: steady horizontal travel, separate vertical bounce arcs, decreasing bounce height, and rotation matched to travel. The existing alternating route mirrors the rotation automatically on return crossings.

## Original suggestions

Start with the quieter scenes:
- Kitchen/fridge: utensils briefly sway and settle.
- Games: a loose piece rocks once.
- Town: a short mailbox-flag flutter.
- Wheels: headlights brighten briefly in sequence.

Other possibilities:
- Ants: an ant pauses and twitches its antennae.
- Sunflower: a brief pollen shake after the flower sways.
- Snacks: strawberry leaves rustle.
- Corgi: one ear lifts as if hearing something.
- Lighthouse: a small shore wave.
- Underwater: seaweed catches a current.
- Toy box: a subtle antenna pulse; the scene is already busy.
- Penguin: an occasional cold-breath puff.
- Desert: a gust nudges the cactus flower.
- Giraffe: a glance toward the ducks.
- Castle: the sleeping dragon opens one eye.
- Space: exhaust strengthens briefly and settles.
- Make Believe: a unicorn ear flick.
- Holiday Mixup: a gift wiggles.

Keep quiet intervals between actions. Birds flap occasionally; bugs flap continuously, like the fairy and bee. Keep wing roots and joints attached, preserve correct facing and rolling direction, and keep movement behind foreground objects where appropriate. Separate taps should animate independent objects together; repeated taps on an active object should neither interrupt nor queue another action.

Beach / Toybox follow-up: remove one complete cube while preserving sticker sizes and ground contact. Oyster opens from the rear hinge with an upright inner lid and a fully hidden pearl at rest.

Oyster v3: redraw matching lid surfaces without hinge tabs; keep the lower bowl and pearl opaque throughout; rotate solid front/back shell faces with backface culling instead of crossfading. Check opening, hold and closing snapshots plus lid/rim overlap on phones.

Oyster alignment correction: fit closed lid over the actual rear-rim silhouette, place its pivot on the rear join, and draw the raised lid behind the bowl and pearl. Audit opaque pixels for any exposed offset rim and inspect the full cycle at phone size.

Oyster complete drawn sequence: eight registered full-oyster frames replace all separate lid/bowl geometry. The lid is drawn upright at full opening; the shared shell width and bottom anchor are fixed. Open, hold and play backward to close, with no crossfades or scaling. Retire the old split-shell artwork from runtime.

Beach timing and ambience: oyster tap cycle 1.8 seconds (25% quicker), idle peek 2.1 seconds. Replace legacy confetti with sparse pale sea-spray droplets confined to the water band, retaining a few sun glints. Tap lock follows the oyster cycle duration.

All 25 Home particle review: preserve the approved garden, nature, underwater, snow, desert and space ambience. Picnic and Town use pollen/leaves, Playroom uses quiet room dust, Zoo drops stray feathers, Kingdom uses gold glints/mist instead of soot, and Seaside uses coastal spray instead of air bubbles. Kitchen fizz, Fireside embers and Launch Pad vapour stay close to their sources. Confetti/hearts remain only in the intentionally festive Holiday Mixup. Audit all selectable Homes, local movement, phone density, reduced motion, pause/cleanup and reliable button taps.

Kitchen polish: preserve the original layout, clean fridge, magnet shuffle, mouse and hanging tools. Upper handle opens a small right-hinged freezer peek with a matching interior; magnets stay attached to the original door artwork. Visible utensils swing about their peg holes and settle, independently of the fridge. Soda tap gives an immediate, clearer twelve-bubble burst from the top opening. Keep haptics, no queued repeat taps, reduced motion, cleanup, stable body scale and a current Style preview.

Kitchen follow-up: retain the small door angle but remove food props from its interior. Delete the offset splash sprite and the separate ambient fizz recipe. Attach every idle/tap bubble to the drinking-hole coordinates inside the moving pull-tab joint, so the plume starts on the can opening and follows it. Retire the unused splash and old interior art from installs.

Kitchen fizz correction: restore a substantial cream-white foamy crown, not just individual droplets. Three registered drawn plume poses have narrow stems at a common bottom-center point on the can drinking hole. Tap grows/holds/settles the crown while warm effervescent bubbles rise; idle keeps the gentler bubbles. The offset splash and detached ambient source remain retired.

Kingdom polish: preserve the castle composition, coin stack/spin and flying visitors. Castle now has its own sequential window glow and locally rippling flags, independent of dragon/coin taps. Sleeping dragon uses eight complete registered drawings for a head lift, gentle stretch and return, with a quiet occasional sleepy peek. Shared ground anchors and fixed canvas prevent whole-body growth. Castle/dragon taps include haptics, ignore repeats while active, honor reduced motion and clean up on exit. Refresh the Kingdom Style preview.

Kingdom flicker correction: remove the whole-background SVG displacement/SMIL flag effect and window drop-shadow filters after the phone glitch report. Keep flags static, preserving the castle light sequence, grounded dragon drawings, coin reaction and haptics. Regression-check that background plates and windows have no filters/displacement pipeline and that the toolbar, title and Home button geometry stay fixed during taps. Compare rendered title/button pixels at nine reaction times across three phone widths to catch disappearing artwork as well as layout shifts; Android hardware repaint behavior still needs confirmation on the phone.

Holiday Mixup seasonal pass: preserve the snowman, gifts, turkey surprise, ghost and rainbow. Add a separately layered autumn tree on the left, with sparse falling leaves and a stronger tap shake using the shared haptic/repeat-lock behavior. The new background plate adds a sandy turquoise-water cove on the right, blending into the snowy foreground. Small colored fireworks appear below the title after 6–11 seconds, then at random 14–26-second intervals. No full-screen filter, flashes or ambient tap sounds. Stop and remove bursts on Home exit/reduced motion; refresh the Style preview. The old winter-only plate remains in source but does not ship.

Holiday seasonal correction: remove the large left Christmas pine from the background behind the autumn tree; instead decorate the distant evergreen at the far right above the beach. Preserve the separate autumn tree, tap leaves, foreground snowman and gifts. Enlarge fireworks to 24 longer sparks spanning roughly twice the earlier diameter, with a 1.9-second expansion/fade; calculate their position below the title and left of the gifts. Fireworks stay behind the tree and main subjects. Refresh the Style preview and retire the overlapping-tree plate from runtime packaging.

Holiday tree grounding: lower the autumn tree slightly and match its reaction box to the tree artwork's 2:3 canvas, moving the sway pivot to the visible trunk base. An independent illustrated snowbank sits over the roots but behind the snowman and gifts. Check the trunk's solid-alpha base against the snowbank's actual alpha pixels at rest and during a tap on all three phone widths; retain haptics and refresh the Style preview.

December 2 Home refinement batch:
- Dog Park: uniformly enlarge the main corgi around its foot anchor, with a smaller increase on very narrow phones. Preserve the full settled food pile; independent loose kibble hops above the bowl without being cut by its old elliptical window, then settles behind the front lip.
- Underwater: enlarge the turtle around the same ground anchor. Five unchanged lower shells support a new turquoise hermit-crab shell; its separate orange head peeks from behind the cavity rim on tap and withdraws completely at rest. Preserve the fish, jellyfish, weeds and haptics.
- Arctic: remove one complete upright cube at its natural seam, preserving the remaining cubes' size, fixed bottom and original turning cap.
- Kitchen: the lower fridge handle now opens an independently hinged door with its own cool interior, shelves, milk and apples. Both doors keep their original cream artwork and close fully; repeat taps do not queue.
- Kingdom: three small, local smoke puffs leave the dragon's nostril during the raised-head part of its tap story. No whole-background filters return.
- Make Believe: a restrained rigid weight shift and stronger tap tail flick supplement the existing wink; no body scaling or pose-size changes.
- Picnic: two hinged half-lids open beneath the original fixed wooden handle, replacing the full lid's inverted scale-through-handle motion.
- Space: leftward shooting stars put the bright head at the leading end, with the trail aligned behind their travel direction. The existing correctly oriented detailed shooting star stays intact.
- Backyard, Safari and Seaside: extract the small painted sky-bird silhouettes into independently gliding/flapping halves. Repair only their tiny clear-sky patches at runtime; preserve source plates and all approved scenery. Reduced motion shows them at rest.
Refresh affected Style previews at their existing optimized dimensions. Keep all existing tap feedback, active-scene pause/cleanup and no queued reactions.

December 2 attachment/cropping corrections: reduce the turtle enlargement to 15% and register its complete silhouette clear of the shell stack. The hermit head now travels behind a mask derived from the actual shell aperture, with the mask, cavity and rim sharing one registered viewport; it never pops up around the shell. Check rendered newly revealed orange pixels against that aperture. Move Dog Park bowls 2% right; place airborne kibble outside the bowl art cell's crop and remove the hard ellipse cutting the resting pile. Use seven complete independent upright ice sprites with transparent margins instead of cutting a cube out of overlapping stack artwork, preserving the grounded bottom and tilted cap. Stronger outlined smoke clouds replace weak gradients. Picnic keeps a static open basket with no lid; two grounded, tappable flowers sway and release pollen behind the main objects, staying above the real play controls on short phones. Both fridge doors open wider (64/68 degrees) so their interiors can be seen. Refresh six previews and exclude the unused basket/lid sheet from installs while preserving source art.

Arctic top-cube pivot correction: the rotating detail wrapper spans the entire source canvas, so the old percentage pivot no longer followed the cap after shortening the stack. Register the pivot from the isolated cube's actual opaque bottom tip and its fitted placement. Keep the resting artwork and timing unchanged. A browser regression projects that visible contact through the rendered quad at both rotation extremes and intervening frames, verifying it remains within 0.3 CSS pixels of the same point on the upright cube below at 320, 390 and 430 widths.
