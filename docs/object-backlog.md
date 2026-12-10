# Requested object additions

Approved for the object list November 1, 2026. Checked entries are integrated measurement objects; unchecked entries remain planned additions.

## First group

- [x] Cherry — 25 mm fruit diameter, excluding the stem.
- [x] House mouse — 180 mm nose to tail tip, including the tail.
- [x] Spinning top — 100 mm upright height including the handle.
- [x] Single toy jack — 30 mm tip-to-tip span; one jack rather than a pile.
- [x] Spaghetti strainer — 250 mm bowl diameter, excluding the handles.
- [x] Soup ladle — 300 mm from the top of the handle to the bottom of the bowl.

## Additional Home artwork gaps

- [x] Seagull
- [x] Small songbird
- [x] Puffin
- [x] Seal — adult harbor seal, 1.5 m snout to rear flipper tips, stretched out.
- [x] Hawk
- [x] Tumbleweed — 600 mm diameter of a representative dry plant.
- [x] Satellite — 21 m representative communications satellite span with panels extended.
- [x] Tropical fish
- [x] Ordinary crab — red rock crab, 300 mm claw-tip span with claws spread; distinct from the existing horseshoe crab.
- [x] Cheese wedge — distinct from the existing cheese wheel.
- [x] Kitchen whisk

Cooking turner was declined by the user on November 6. It is not a planned addition; the existing grill spatula remains.

Bicycle, unicycle, jack-in-the-box, rabbit, dolphin, and cruise ship already exist as measurement objects. Their new Home animation artwork does not add duplicate collection entries.

## Batch 2 (November 6, 2026) — path to 500+ standard objects

Completed November 6. All 105 objects are active with production WebP artwork, scenery, Worlds assignments and the user's approved picker settings. Standard + fantasy objects: 501; total catalog including seasonal objects: 681. Approved choices are archived in `art-source/object-batch2-2026-11-06/approved-choices.json`; seven picker IDs map to live IDs through `anim/object-batch2-ids.mjs`. Checked against every seasonal pack; left out as duplicates: backpack, scissors, barbecue grill, spider web, tulip, bat, alarm clock (New Year "clock"), harp (St. Patrick's Irish harp), bucket (beach bucket), roast turkey (kept the live wild turkey).

## Batch 3 (November 19, 2026) — everyday objects + Retro Rewind World

Data: `art-source/object-batch3-2026-11-19/batch3.json` (51 new objects: id, name, plural, mm, measured dimension, Worlds, entrance style, scenery, art description). In the game as `BATCH3_DEFS` in `index.html`; an object only appears once its id is added to `BATCH3_IMAGE_IDS` and `items/<id>.webp` exists (like the seasonal packs). Entrance styles are in `anim/entry-styles.mjs`, scenery in `anim/scenery.mjs`. Retro Rewind opens as a World once 15 of its objects are live; it also needs a home screen (`home-retro.webp`), badge, survival emblem and reveal backdrop art.

Already in the game and reused (no duplicates added): motorcycle, rake, trash can (garbage can), rotary phone, lava lamp, tie-dye shirt (June pack). Existing retro items placed in the Retro World: rotary phone, lava lamp, boombox, vinyl record, retro game cartridge (left exactly as it was), typewriter.

Handheld game system (Game Boy-style) and retro game system (Atari-style, with joysticks) are both new; the existing retro game cartridge is untouched.

Generic names and designs for branded things (no logos, no known characters): Walkman, Atari, VW Beetle, Cabbage Patch, Barbie, Felix clock, Slinky, Magic 8 Ball, Etch A Sketch, Mr. Potato Head, Tamagotchi, Game Boy, Radio Flyer, Beanie Baby, Trapper Keeper, Transformer, Super Soaker, Blockbuster card, TI-86, Lisa Frank folders.

Open interpretations (change if wrong): "25c machine" = quarter gumball machine; "NY world's fair tower" = a Unisphere-style globe (43 m); McDonald's toys = one generic kids' meal toy; memorial wristband = plain rubber awareness wristband.

- [x] All 51 objects have artwork and are live (ids in `BATCH3_IMAGE_IDS`).
- [x] Retro Rewind World art: Rec Room home screen, Roller Rink reveal backdrop and Worlds badges are in the game (checked November 30).

## Batch 4 (December 9, 2026): animals to match the mascots

The mascot animals are all objects except a plain dog and a chameleon (checked December 9). Planned additions, art prompts on the "Animal Object Prompts" page. Sizes are first guesses; change if wrong. Worlds: dogs and cat with the Critters world, chameleon with Wild.

- [x] German shepherd (the generic dog) — 1100 mm nose to tail tip.
- [x] Toy Yorkie — 350 mm nose to tail tip.
- [x] Husky puppy — 450 mm nose to tail tip.
- [x] Calico munchkin cat — 180 mm height (a standing munchkin, short legs). There are already two cats: the domestic cat (750 mm) and the Halloween black cat (750 mm); this is the third and is the only one measured by height.
- [x] Chameleon — 400 mm nose to tail tip, veiled chameleon, tail gently curled.


## Batch 6 (December 10, 2026): six more objects

Data: `art-source/object-batch6-2026-12-10/batch6.json`. In the game as `BATCH3_DEFS` rows in `index.html`; each joins once `items/<id>.webp` exists and its id is added to `BATCH3_IMAGE_IDS`. Art prompts are on the "More Object Prompts" page. Entrance styles are in `anim/stack-anim.js`, scenery in `anim/scenery-moves.mjs`, "measured from" lines in `anim/measure-details.mjs`.

Already in the game, so not added: wolf (1700 mm), kangaroo (1500 mm), hippopotamus (3500 mm), rhinoceros (3700 mm), tank (the army tank, 9800 mm), tennis court (23770 mm). The cinder block (400 mm) is a close cousin of the house brick (215 mm) but a different object and size, so both stay.

- [ ] Matchbox — 53 mm longest edge. Tools & Gadgets, living-room scene, scoots in.
- [ ] Bowling lane — 18288 mm foul line to head pin (60 ft). Toys & Games, stadium scene, slides in.
- [ ] Thumbtack — 12 mm from the flat of the head to the pin tip. Tools & Gadgets and Tiny Things, tabletop scene, tumbles in.
- [ ] USB drive — 60 mm including the plug. Tools & Gadgets, library scene, scoots in.
- [ ] Cinder block — 400 mm long edge. Tools & Gadgets and Around Town, workshop scene, skids in.
- [ ] Groundhog — 600 mm nose to tail tip. Wild Animals, grass scene, waddles in.

Also fixed the a/an rule: "a USB drive", "a unicycle", "a unicorn" (it used to say "an" before any vowel letter).

## Batch 7 (December 10, 2026): six more objects

Data: `art-source/object-batch7-2026-12-10/batch7.json`, set up the same way as batch 6 (art pending, prompts on the "Newest Object Prompts" page).

Already in the game, so not added: VR headset (200 mm) and ride on mower (the riding lawn mower, 1800 mm). The potted houseplant (700 mm) is a bigger cousin of the potted succulent (100 mm) and flower pot (250 mm); kept.

- [ ] Desktop phone — 260 mm width of the base. Tools & Gadgets, tabletop scene, scoots in.
- [ ] Scarf — 1500 mm end to end, laid flat, fringe included. Home & Bedroom, living-room scene, glides in.
- [ ] Potted houseplant — 700 mm pot bottom to tallest leaf. Home & Bedroom, living-room scene, bounces in.
- [ ] Swing set — 2400 mm ground to top bar. Toys & Games and Around Town, grass scene, walks in.
- [ ] Playground slide — 3000 mm back of ladder to end of slide (wide side view). Toys & Games and Around Town, grass scene, walks in.
- [ ] Hopscotch grid — 3500 mm start line to far box (laid out horizontally). Toys & Games and Around Town, town scene, glides in.
