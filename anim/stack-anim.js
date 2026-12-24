// The answer animation: a big object stands on the right, and copies of the small object hop in
// on the left and stack up end to end until they reach the same height. If the count is huge the
// camera zooms in on the stack, follows it up, then zooms back out. The last copy is cut off when
// the answer is not a whole number.
//
// How to use it:
//   const anim = createStackAnimation(containerElement, { imageUrl: (o) => o.image });
//   const scene = await anim.prepare(unitObject, targetObject);   // loads the two pictures
//   anim.start(scene, { startAt: performance.now(), onDone() { ... } });
//
// Everything is drawn from a time, so any moment can be drawn on its own (scene.render(t)). That is
// how a player who joins or reloads partway through jumps straight to the right place.
//
// An object is { id, name, plural, mm, image }. Which way each picture faces lives in VISUAL below.

// ---- How each picture is drawn ----
// turn180 / mirror: set with the orientation picker so the picture faces the right way when the
// object stands up on the left. noMirror: the picture has writing, so it is never mirrored.
// axis 'height': the picture already has the object's length running up and down (a door, a
// tower), so it is not turned. upright: stands upright but is stored lying down (Big Ben).
// A web retry needs fresh dependency URLs too, because browsers cache failed
// module loads. Native loads have no query string and retain bundled paths.
const moduleRetry = new URL(import.meta.url).search;
const [{ ORIENT }, { landingStyleFor, landingPose }, { landingSurfaceFor, drawLandingEffect },
  { loadScenery, drawSceneryLayers, drawSceneryFloor, groundScaleFor, isNight }, { FLOOR_DATA }, { entryPose, entryKindFor, landingEffectFor }, { drawStackEffect, drawSettleEffect }, { cameraLedFraming, smootherCameraEase }] = await Promise.all([
  import('./orient-data.js' + moduleRetry), import('./reveal-style.mjs' + moduleRetry),
  import('./landing-effects.mjs' + moduleRetry), import('./scenery.mjs' + moduleRetry),
  import('./scenery-data.mjs' + moduleRetry), import('./entry-styles.mjs' + moduleRetry),
  import('./entry-effects.mjs' + moduleRetry),
  import('./reveal-camera.mjs' + moduleRetry),
]);

// The old hand-set list below is no longer used: the pictures are now turned from ORIENT (saved with the
// Object Orientation page). It is kept here for reference.
const VISUAL = {
  'grain-of-sand': { turn180: true, mirror: true },
  'poppy-seed': { turn180: false, mirror: false },
  'sesame-seed': { turn180: false, mirror: false },
  'ant': { turn180: true, mirror: true },
  'grain-of-rice': { turn180: true, mirror: true },
  'ladybug': { turn180: false, mirror: false },
  'human-eyelash': { turn180: false, mirror: false },
  'honeybee': { turn180: false, mirror: false },
  'die': { turn180: false, mirror: false },
  'quarter': { turn180: false, mirror: false, noMirror: true },
  'paperclip': { turn180: false, mirror: false },
  'chicken-nugget': { turn180: true, mirror: true },
  'cockroach': { turn180: false, mirror: false },
  'ping-pong-ball': { turn180: false, mirror: false },
  'golf-ball': { turn180: false, mirror: false },
  'cork': { turn180: false, mirror: false },
  'clown-nose': { turn180: false, mirror: false },
  'aa-battery': { turn180: false, mirror: false },
  'domino': { turn180: false, mirror: false },
  'rubiks-cube': { turn180: false, mirror: false },
  'tennis-ball': { turn180: false, mirror: false },
  'baseball': { turn180: false, mirror: false },
  'hockey-puck': { turn180: false, mirror: false },
  'credit-card': { turn180: false, mirror: false, noMirror: true },
  'playing-card': { turn180: false, mirror: false, noMirror: true, axis: 'height' },
  'rubber-duck': { turn180: true, mirror: true },
  'donut': { turn180: false, mirror: false },
  'toilet-paper-square': { turn180: false, mirror: false },
  'dvd': { turn180: false, mirror: false },
  'index-card': { turn180: false, mirror: false },
  'smartphone': { turn180: false, mirror: false, axis: 'height' },
  'hot-dog': { turn180: false, mirror: false, axis: 'height' },
  'pencil': { turn180: false, mirror: false, axis: 'height' },
  'toothbrush': { turn180: true, mirror: true },
  'banana': { turn180: true, mirror: true },
  'house-brick': { turn180: false, mirror: false },
  'bowling-ball': { turn180: false, mirror: false },
  'soccer-ball': { turn180: true, mirror: true },
  'basketball': { turn180: true, mirror: true },
  'football': { turn180: false, mirror: false },
  'sheet-of-paper-a4': { turn180: true, mirror: true, axis: 'height' },
  'vinyl-record': { turn180: false, mirror: false },
  'foot-long-sub': { turn180: true, mirror: false, axis: 'height' },
  'bowling-pin': { turn180: false, mirror: false },
  'rubber-chicken': { turn180: true, mirror: true },
  'dachshund': { turn180: false, mirror: false },
  'trumpet': { turn180: true, mirror: true },
  'violin': { turn180: false, mirror: false, axis: 'height' },
  'long-stem-rose': { turn180: false, mirror: false, axis: 'height' },
  'baguette': { turn180: false, mirror: false, axis: 'height' },
  'baseball-bat': { turn180: true, mirror: true },
  'traffic-cone': { turn180: false, mirror: false, axis: 'height' },
  'domestic-cat': { turn180: true, mirror: true },
  'skateboard': { turn180: false, mirror: false },
  'umbrella': { turn180: true, mirror: true },
  'acoustic-guitar': { turn180: false, mirror: false },
  'capybara': { turn180: true, mirror: true },
  'broom': { turn180: true, mirror: true },
  'pool-noodle': { turn180: false, mirror: false, axis: 'height' },
  'adult-human': { turn180: false, mirror: false, axis: 'height' },
  'yoga-mat': { turn180: false, mirror: false },
  'bicycle': { turn180: false, mirror: false },
  'surfboard': { turn180: true, mirror: true },
  'door': { turn180: false, mirror: false, axis: 'height' },
  'queen-size-bed': { turn180: false, mirror: false, axis: 'height' },
  'ostrich': { turn180: false, mirror: true, axis: 'height' },
  'polar-bear': { turn180: true, mirror: true },
  'komodo-dragon': { turn180: true, mirror: true },
  'grand-piano': { turn180: true, mirror: true },
  'alligator': { turn180: true, mirror: true },
  'moai': { turn180: false, mirror: true, axis: 'height' },
  'saltwater-crocodile': { turn180: true, mirror: true },
  'great-white-shark': { turn180: false, mirror: false },
  'car': { turn180: false, mirror: false },
  'canoe': { turn180: false, mirror: false },
  'green-anaconda': { turn180: true, mirror: true },
  'minivan': { turn180: true, mirror: true },
  'giraffe': { turn180: false, mirror: true, axis: 'height' },
  't-rex': { turn180: false, mirror: true, axis: 'height' },
  'shipping-container': { turn180: false, mirror: false },
  'elephant': { turn180: true, mirror: true },
  'killer-whale': { turn180: true, mirror: true },
  'fire-truck': { turn180: true, mirror: true },
  'palm-tree': { turn180: false, mirror: false, axis: 'height' },
  'double-decker-bus': { turn180: true, mirror: true },
  'school-bus': { turn180: true, mirror: true },
  'telephone-pole': { turn180: false, mirror: false, axis: 'height' },
  'giant-squid': { turn180: true, mirror: true },
  'fighter-jet': { turn180: true, mirror: true },
  'semi-truck': { turn180: true, mirror: true },
  'blue-whale': { turn180: true, mirror: true },
  'basketball-court': { turn180: false, mirror: false },
  'stonehenge': { turn180: false, mirror: false },
  'space-shuttle': { turn180: true, mirror: true },
  'boeing-737': { turn180: false, mirror: false },
  'statue-of-liberty': { turn180: false, mirror: false, axis: 'height' },
  'olympic-pool': { turn180: false, mirror: false, axis: 'height' },
  'leaning-tower-of-pisa': { turn180: false, mirror: false, axis: 'height' },
  'blimp': { turn180: true, mirror: true },
  'big-ben': { turn180: false, mirror: false, noMirror: true, upright: true },
  'football-field': { turn180: false, mirror: false, noMirror: true, axis: 'height' },
  'great-pyramid': { turn180: false, mirror: false, axis: 'height' },
  'washington-monument': { turn180: false, mirror: false, axis: 'height' },
  'space-needle': { turn180: false, mirror: false, axis: 'height' },
  'colosseum': { turn180: false, mirror: false },
  'gateway-arch': { turn180: false, mirror: false, axis: 'height' },
  'titanic': { turn180: true, mirror: true },
  'eiffel-tower': { turn180: false, mirror: false, axis: 'height' },
  'aircraft-carrier': { turn180: true, mirror: true },
  'empire-state-building': { turn180: false, mirror: false, axis: 'height' },
  'angel-falls': { turn180: false, mirror: false, axis: 'height' },
  'brooklyn-bridge': { turn180: false, mirror: false },
  'grand-canyon': { turn180: false, mirror: false, axis: 'height' },
  'mount-fuji': { turn180: false, mirror: false, axis: 'height' },
  'central-park': { turn180: false, mirror: false, axis: 'height' },
  'mount-everest': { turn180: false, mirror: false, axis: 'height' },
};

// How each object travels in: 'walk' bounces along, 'drive' rattles along, 'fly' lifts off and
// lands, 'sail' rocks gently, and anything else gives a few hops.
const MOTION = {
  "mine-cart": { small: "drive", big: "drive" },
  "cymbal-monkey": { small: "waddle", big: "waddle" },
  "floor-lamp": "bounce",
  "green-shade-desk-lamp": "only-slide",
  "full-length-mirror": "waddle",
  "grandfather-clock": "walk",
  "birdcage": "drive",
  "dreamcatcher": "fly",
  "water-cooler": "waddle",
  "trench-coat": "scoot",
  "wedding-dress": "walk",
  "bathrobe": "scoot",
  "foam-clog": "walk",
  "hoop-earring": "roll",
  "masquerade-mask": "scoot",
  "wire-coat-hanger": "tumble",
  "shampoo-bottle": "only-slide",
  "bar-of-soap": "skitter",
  "shaving-razor": "waddle",
  "medicine-bottle": "only-slide",
  "hair-dryer": "drive",
  "clothing-iron": "drive",
  "potted-succulent": "bounce",
  "marshmallow": "tumble",
  "cheese-cracker": "tumble",
  "cup-of-instant-noodles": "skid",
  "meat-kabob": "sail",
  "waffle": "roll",
  "coconut-drink-with-umbrella": "walk",
  "juice-box": "bounce",
  "pickle-jar": "walk",
  "red-party-cup": "skid",
  "mason-jar": "skid",
  "shark-tooth": "tumble",
  "earthworm": "scoot",
  "metal-flip-lighter": "fly",
  "combination-lock": "tumble",
  "pager": "sail",
  "tablet": "tumble",
  "classic-cell-phone": "skitter",
  "3d-slide-viewer-toy": "walk",
  "hand-saw": "sail",
  "paint-roller": "scoot",
  "clapperboard": "only-slide",
  "yo-yo": "walk",
  "dart": "skid",
  "dartboard": "roll",
  "championship-belt": "only-slide",
  "football-championship-trophy": "bounce",
  "home-plate": "tumble",
  "bobblehead": "bounce",
  "chess-knight": "skid",
  "megaphone": "scoot",
  "cheer-pom-pom": "bounce",
  "golden-film-award-statuette": "waddle",
  "slot-machine": "walk",
  "field-goal-posts": "waddle",
  "walk-of-fame-star": "tumble",
  "barber-pole": "only-slide",
  "sword": "sail",
  "shield": "tumble",
  "suit-of-armor": "walk",
  "crystal-ball": "waddle",
  "pirate-treasure-chest": "waddle",
  "ship-anchor": "sail",
  "king-tut-s-mask": "only-slide",
  "giant-anteater": "walk",
  "sea-bass": "swim",
  "woolly-mammoth": "walk",
  "egyptian-sarcophagus": "waddle",
  "mona-lisa-painting": "tumble",
  "world-s-largest-ball-of-twine": "roll",
  "old-faithful": "scoot",
  "dirt-bike": "skid",
  "dune-buggy": "skid",
  "stand-up-electric-scooter": "skid",
  "mars-rover": "drive",
  "giant-hot-dog-truck": "drive",
  "ice-resurfacer": "drive",
  "riding-lawn-mower": "drive",
  "gas-pump": "walk",
  "atm": "waddle",
  "elevator": "only-slide",
  "inflatable-tube-man": "bounce",
  "oil-pumpjack": "only-slide",
  "shopping-cart": "drive",
  "dry-cleaning-machine": "waddle",
  "wedding-arch": "waddle",
  "gazebo": "walk",
  "classroom-chalkboard": "only-slide",
  "lucy-the-elephant": "only-slide",
  "the-bean": "only-slide",
  "berlin-wall-section": "only-slide",
  "mount-vesuvius": "only-slide",
  "louvre-pyramid": "only-slide",
  "buckingham-palace": "only-slide",
  "the-white-house": "only-slide",
  "flatiron-building": "waddle",
  "chrysler-building": "only-slide",
  "the-gherkin": "only-slide",
  "st-peter-s-basilica": "only-slide",
  "hen": "walk",
  "horned-bull": "walk",
  "praying-mantis": "skitter",
  "black-widow-spider": "skitter",
  "tarantula": "skitter",
  "scorpion": "skitter",
  "grasshopper": "only-slide",
  "monarch-butterfly": "flap",
  "stag-beetle": "skitter",
  "pickaxe": "waddle",
  "paint-bucket": "sail",
  "bumper-sticker": "scoot",
  "dollar-bill": "scoot",
  "monster-truck-tire": "roll",
  "beach-lounge-chair": "scoot",
  "keg": "tumble",
  "fuzzy-dice": "bounce",
  "classic-1950s-car": "drive",
  "hamster-wheel": "roll",
  "pet-bed": "sail",
  "doormat": "scoot",
  "pipe-organ": "walk",
  "human-heart": "bounce",
  "human-brain": "scoot",
  "inflatable-lawn-snowman": "waddle",
  "matchbox": "scoot",
  "bowling-lane": "only-slide",
  "thumbtack": "tumble",
  "usb-drive": "sail",
  "cinder-block": "drive",
  "groundhog": "waddle",
  "desktop-phone": "drive",
  "scarf": "only-slide",
  "potted-houseplant": "bounce",
  "swing-set": "walk",
  "playground-slide": "walk",
  "hopscotch-grid": "only-slide",
  "german-shepherd": "walk",
  "toy-yorkie": "only-slide",
  "husky-puppy": "walk",
  "calico-munchkin-cat": "walk",
  "chameleon": "walk",
  "caterpillar": "skitter",
  "stilt-walker": "waddle",
  "firefly": "flap",
  "boxy-suv": "drive",
  "go-kart": "skid",
  "sit-on-top-kayak": "sail",
  "enclosed-lifeboat": "sail",
  "cherry": "bounce",
  "mouse": "skitter",
  "spinning-top": "skid",
  "toy-jack": "tumble",
  "seal": "drive",
  "satellite": "sail",
  "crab": "walk",
  "tumbleweed": "roll",
  "spaghetti-strainer": "sail",
  "soup-ladle": "waddle",
  "piggy-bank": "walk",
  "cupcake": "walk",
  "sushi-piece": "scoot",
  "red-spotted-mushroom": "bounce",
  "fishbowl": "walk",
  "diving-helmet": "sail",
  "tape-measure": "sail",
  "paint-palette": "roll",
  "snowflake": "swim",
  "water-drop": "bounce",
  "meteorite": "tumble",
  "asteroid": "roll",
  "tiger": "walk",
  "moose": "walk",
  "wolf": "walk",
  "fox": "walk",
  "raccoon": "walk",
  "cheetah": "walk",
  "camel": "walk",
  "meerkat": "walk",
  "monkey": "walk",
  "koala": "walk",
  "red-panda": "walk",
  "squirrel": "walk",
  "wild-turkey": "walk",
  "sloth": "walk",
  "bison": "walk",
  "otter": "walk",
  "peacock": "walk",
  "llama": "walk",
  "pony": "walk",
  "sheep": "walk",
  "goat": "walk",
  "donkey": "walk",
  "rooster": "walk",
  "walrus": "walk",
  "toucan": "walk",
  "parrot": "walk",
  "cobra": "drive",
  "goldfish": "swim",
  "guinea-pig": "skitter",
  "ferret": "walk",
  "tortoise": "walk",
  "lobster": "walk",
  "clownfish": "swim",
  "tropical-fish": "swim",
  "sea-turtle": "fly",
  "shrimp": "fly",
  "oyster": "walk",
  "seagull": "walk",
  "hawk": "walk",
  "songbird": "walk",
  "puffin": "walk",
  "dragonfly": "fly",
  "cheese-wedge": "bounce",
  "whisk": "waddle",
  "toaster": "walk",
  "microwave": "drive",
  "kettle": "walk",
  "blender": "sail",
  "frying-pan": "sail",
  "fork": "walk",
  "butcher-knife": "walk",
  "stapler": "only-slide",
  "screwdriver": "waddle",
  "camera": "walk",
  "headphones": "sail",
  "typewriter": "drive",
  "microscope": "walk",
  "beaker": "drive",
  "pair-of-glasses": "skitter",
  "wristwatch": "sail",
  "sock": "only-slide",
  "vacuum-cleaner": "drive",
  "rotary-phone": "drive",
  "boombox": "walk",
  "telescope": "drive",
  "shovel": "only-slide",
  "rake": "waddle",
  "wheelbarrow": "skid",
  "coiled-garden-hose": "scoot",
  "lawnmower": "drive",
  "drone": "fly",
  "drum-kit": "waddle",
  "flute": "only-slide",
  "tuba": "bounce",
  "accordion": "scoot",
  "banjo": "sail",
  "feather": "fly",
  "bird-nest": "bounce",
  "beehive": "waddle",
  "pine-tree": "waddle",
  "campfire": "walk",
  "boulder": "tumble",
  "driftwood": "walk",
  "icicle": "sail",
  "dandelion": "waddle",
  "subway-train-car": "drive",
  "tow-truck": "drive",
  "bulldozer": "drive",
  "cable-car": "drive",
  "monster-truck": "drive",
  "tank": "drive",
  "gondola": "sail",
  "jet-ski": "skid",
  "mount-rushmore": "drive",
  "uluru": "skitter",
  "hollywood-sign": "sail",
  "petra-treasury": "drive",
  "parthenon": "drive",
  "great-wall-of-china": "walk",
  "machu-picchu": "skitter",
  "neuschwanstein-castle": "scoot",
  "tower-bridge": "walk",
  "petronas-towers": "waddle",
  "taipei-101": "waddle",
  "alcatraz": "slide",
  "tennis-court": "only-slide",
  "ice-hockey-rink": "waddle",
  "coast-redwood": "skid",
  "submarine": "fly",
  "cargo-ship": "sail",
  "freight-train": "drive",
  "radio-mast": "waddle",
  "sports-stadium": "walk",
  "radio-telescope": "waddle",
  "water-slide": "walk",
  "roller-coaster": "drive",
  "airport-runway": "skid",
  "potato-chip-tube": "waddle",
  "single-use-snack-bag": "tumble",
  "soft-pretzel": "drive",
  "nail": "sail",
  "hammer": "waddle",
  "action-figure": "waddle",
  "laser-sword": "fly",
  "ant": "skitter",
  "cockroach": "skitter",
  "ladybug": "skitter",
  "domestic-cat": "walk",
  "elephant": "walk",
  "car": "skid",
  "bicycle": "skid",
  "double-decker-bus": "drive",
  "boeing-737": "drive",
  "blimp": "fly",
  "honeybee": "flap",
  "seahorse": "swim",
  "stingray": "fly",
  "birthday-cake": "bounce",
  "property-trading-board-game": "tumble",
  "chicken-noodle-soup-can": "skid",
  "candy-coated-chocolate": "sail",
  "chainsaw": "drive",
  "chandelier": "walk",
  "chessboard": "waddle",
  "chocolate-chip-cookie": "roll",
  "churro": "scoot",
  "claw-machine": "waddle",
  "floss-container": "walk",
  "funhouse-mirror": "waddle",
  "greenhouse": "waddle",
  "hawaiian-shirt": "fly",
  "hot-tub": "walk",
  "hotel": "waddle",
  "ice-cream-sundae": "bounce",
  "lemon": "tumble",
  "life-ring": "roll",
  "marine-buoy": "waddle",
  "meatball": "roll",
  "motorcycle-helmet": "skid",
  "pizza-oven": "walk",
  "recliner": "waddle",
  "turntable": "sail",
  "paper-towel-roll": "skitter",
  "rosebush": "tumble",
  "running-track": "waddle",
  "smore": "scoot",
  "safety-pin": "fly",
  "santa-monica-pier": "walk",
  "skeeball-machine": "drive",
  "statue-of-david": "waddle",
  "steak": "scoot",
  "stone-fireplace": "waddle",
  "sun-visor": "sail",
  "toilet": "skitter",
  "twin-bell-alarm-clock": "waddle",
  "washing-machine": "walk",
  "winery-cask": "walk",
  "zipper-ride": "waddle",
  "aa-battery": "waddle",
  "above-ground-pool": "sail",
  "acorn": "roll",
  "acoustic-guitar": "walk",
  "adult-human": "waddle",
  "alligator": "scoot",
  "ambulance": "skid",
  "angel-falls": "skid",
  "anvil": "walk",
  "apple": "roll",
  "apple-pie": "waddle",
  "jumbotron": "skid",
  "baby-bottle": "bounce",
  "baby-chick": "walk",
  "baby-dragon": "waddle",
  "baby-lamb": "waddle",
  "backpack": "bounce",
  "shuttlecock": "swim",
  "bagel": "roll",
  "baguette": "walk",
  "bald-eagle": "waddle",
  "balloon": "fly",
  "banana": "skitter",
  "barbecue-grill": "skid",
  "barn-silo": "scoot",
  "barracuda": "swim",
  "barrel": "tumble",
  "barstool": "waddle",
  "baseball": "roll",
  "baseball-glove": "tumble",
  "basketball": "roll",
  "basketball-backboard": "walk",
  "basketball-court": "waddle",
  "bat": "fly",
  "bathtub": "walk",
  "beach-ball": "roll",
  "beach-bucket": "waddle",
  "beach-towel": "fly",
  "beach-umbrella": "scoot",
  "beer-bottle": "bounce",
  "bicycle-bell": "walk",
  "big-ben": "waddle",
  "football-tv": "waddle",
  "bigfoot": "waddle",
  "black-bear": "walk",
  "black-cat": "walk",
  "blade-of-grass": "skitter",
  "blue-whale": "swim",
  "blueberry": "roll",
  "boba-tea": "bounce",
  "bodyboard": "drive",
  "wine-bottle": "waddle",
  "bouquet": "bounce",
  "mashed-potatoes": "walk",
  "stuffing": "walk",
  "bowling-ball": "roll",
  "bowling-pin": "waddle",
  "breakfast-tray": "walk",
  "brooklyn-bridge": "skid",
  "brown-bear": "walk",
  "bunny-ears": "bounce",
  "burj-khalifa": "skid",
  "bus-shelter": "walk",
  "butterfly": "flap",
  "button": "roll",
  "cactus": "waddle",
  "calculator": "fly",
  "camping-lantern": "bounce",
  "candy-corn": "tumble",
  "canoe": "sail",
  "capybara": "skitter",
  "car-tire": "roll",
  "carousel": "sail",
  "carrot": "bounce",
  "casserole-dish": "walk",
  "castle": "sail",
  "cauldron": "bounce",
  "centaur": "drive",
  "central-park": "skid",
  "champagne-glass": "waddle",
  "checkers-piece": "roll",
  "cheesesteak": "walk",
  "chocolate-drop": "bounce",
  "christ-statue": "skid",
  "ornament": "roll",
  "christmas-stocking": "bounce",
  "christmas-tree": "waddle",
  "clock": "roll",
  "clothespin": "fly",
  "clover-cookie": "tumble",
  "clown-nose": "bounce",
  "cn-tower": "skid",
  "coffee-mug": "walk",
  "coffee-pod": "bounce",
  "coffin": "drive",
  "fall-leaf": "sail",
  "colosseum": "skid",
  "comb": "waddle",
  "convenient-receipt": "sail",
  "conversation-heart": "tumble",
  "cooler": "walk",
  "cork": "waddle",
  "corn-on-the-cob": "waddle",
  "corn-stalk": "drive",
  "cornucopia": "only-slide",
  "cotton-candy": "sail",
  "couch": "only-slide",
  "countdown-sign": "bounce",
  "cow": "walk",
  "cowboy-hat": "walk",
  "cranberry": "roll",
  "crayon": "drive",
  "cream-pie": "walk",
  "credit-card": "waddle",
  "cruise-ship": "sail",
  "cucumber": "scoot",
  "cupid": "flap",
  "cupids-arrow": "skid",
  "cyclops": "walk",
  "dachshund": "walk",
  "daisy": "waddle",
  "deer": "walk",
  "die": "tumble",
  "dinner-roll": "bounce",
  "disco-ball": "roll",
  "dog-bowl": "only-slide",
  "dolphin": "swim",
  "domino": "drive",
  "donut": "roll",
  "door": "waddle",
  "western-dragon": "fly",
  "drinking-straw": "bounce",
  "drum-stick": "drive",
  "duck": "walk",
  "dumpster": "waddle",
  "dvd": "roll",
  "dwarf": "walk",
  "easter-basket": "fly",
  "easter-egg": "tumble",
  "egg-basket": "sail",
  "egg": "tumble",
  "eiffel-tower": "waddle",
  "electric-eel": "swim",
  "empire-state-building": "waddle",
  "excavator": "drive",
  "exit-sign": "drive",
  "fairy": "flap",
  "fake-mustache": "scoot",
  "fighter-jet": "skid",
  "fire-extinguisher": "walk",
  "fire-hydrant": "walk",
  "fire-truck": "drive",
  "firecracker": "waddle",
  "fireworks": "sail",
  "fishing-boat": "sail",
  "fishing-rod": "sail",
  "flagpole": "waddle",
  "flamingo": "walk",
  "flip-flop": "only-slide",
  "flower-pot": "sail",
  "flying-saucer": "fly",
  "foam-finger": "waddle",
  "folding-chair": "drive",
  "foot-long-sub": "scoot",
  "football": "bounce",
  "football-field": "sail",
  "football-helmet": "drive",
  "four-leaf-clover": "bounce",
  "french-fry": "scoot",
  "robot": "walk",
  "frisbee": "roll",
  "frog": "only-slide",
  "garbage-truck": "drive",
  "garden-gnome": "walk",
  "garden-trowel": "drive",
  "gateway-arch": "waddle",
  "ghost": "swim",
  "giant-anthill": "drive",
  "kaiju": "walk",
  "panda": "walk",
  "parade-puppy-balloon": "fly",
  "giant-squid": "swim",
  "gingerbread-house": "drive",
  "giraffe": "walk",
  "sparkling-lemonade": "drive",
  "globe": "waddle",
  "glue-stick": "bounce",
  "goblin": "walk",
  "gold-bar": "walk",
  "gold-coin": "roll",
  "golden-gate-bridge": "drive",
  "golf-ball": "roll",
  "golf-club": "waddle",
  "gorilla": "walk",
  "graduation-cap": "drive",
  "grain-of-rice": "tumble",
  "grand-canyon": "skid",
  "grand-piano": "drive",
  "gravy-boat": "bounce",
  "great-pyramid": "waddle",
  "great-white-shark": "sail",
  "green-anaconda": "skitter",
  "green-beer-mug": "sail",
  "green-top-hat": "walk",
  "grill-spatula": "drive",
  "gummy-bear": "bounce",
  "hairbrush": "drive",
  "hamburger": "only-slide",
  "hammerhead-shark": "skid",
  "hammock": "only-slide",
  "hamster": "skitter",
  "handbag": "only-slide",
  "haunted-house": "waddle",
  "heart-balloon": "fly",
  "chocolate-box": "tumble",
  "heart": "waddle",
  "hedgehog": "skitter",
  "helicopter": "fly",
  "billboard": "waddle",
  "hippopotamus": "walk",
  "hockey-puck": "drive",
  "hockey-stick": "only-slide",
  "hoover-dam": "drive",
  "horse": "walk",
  "horseshoe": "tumble",
  "horseshoe-crab": "swim",
  "hot-air-balloon": "fly",
  "hot-dog": "scoot",
  "hot-dog-cart": "drive",
  "house-brick": "walk",
  "key": "only-slide",
  "human-eyelash": "fly",
  "ice-cream-cone": "bounce",
  "ice-cream-truck": "drive",
  "ice-cube": "tumble",
  "ice-cream-sandwich": "only-slide",
  "index-card": "skitter",
  "insulated-tumbler": "waddle",
  "irish-harp": "waddle",
  "jack-in-the-box": "bounce",
  "pumpkin": "sail",
  "jelly-bean": "bounce",
  "jellyfish": "swim",
  "jewelry-box": "tumble",
  "airliner": "skid",
  "kangaroo": "only-slide",
  "ketchup-bottle": "bounce",
  "scooter": "skid",
  "kiddie-pool": "bounce",
  "killer-whale": "sail",
  "koi-fish": "swim",
  "komodo-dragon": "walk",
  "kraken": "swim",
  "laptop": "drive",
  "lava-lamp": "waddle",
  "leaning-tower-of-pisa": "skid",
  "lemonade-pitcher": "only-slide",
  "leprechaun": "walk",
  "leprechaun-hat": "waddle",
  "letter-block": "tumble",
  "license-plate": "walk",
  "light-bulb": "tumble",
  "lighthouse": "waddle",
  "lincoln-tunnel": "skid",
  "lion": "walk",
  "candle": "waddle",
  "alien": "walk",
  "sliced-bread-loaf": "bounce",
  "loch-ness-monster": "swim",
  "london-eye": "fly",
  "long-stem-rose": "waddle",
  "lottery-ticket": "skitter",
  "lunchbox": "walk",
  "magic-wand": "only-slide",
  "mailbox": "waddle",
  "manhole-cover": "roll",
  "manta-ray": "swim",
  "maraca": "waddle",
  "marble": "roll",
  "mariana-trench": "skid",
  "marshmallow-chick": "bounce",
  "menorah": "bounce",
  "mermaid": "swim",
  "minivan": "drive",
  "minotaur": "walk",
  "moai": "waddle",
  "saturn-rocket": "waddle",
  "mop": "scoot",
  "mothers-day-card": "walk",
  "motorcycle": "skid",
  "mount-everest": "waddle",
  "mount-fuji": "waddle",
  "mount-kilimanjaro": "drive",
  "hot-cocoa-mug": "only-slide",
  "mummy": "waddle",
  "napkin": "only-slide",
  "newspaper-box": "waddle",
  "niagara-falls": "sail",
  "noisemaker": "only-slide",
  "notebook": "tumble",
  "notre-dame": "drive",
  "nutcracker": "walk",
  "oak-tree": "scoot",
  "octopus": "swim",
  "olympic-pool": "waddle",
  "ostrich": "walk",
  "novelty-glasses": "bounce",
  "owl": "walk",
  "paintbrush": "walk",
  "barbecue-tongs": "only-slide",
  "handcuffs": "skitter",
  "ice-skates": "skid",
  "jeans": "only-slide",
  "skis": "drive",
  "sunglasses": "skitter",
  "chattering-teeth": "skitter",
  "winter-gloves": "walk",
  "palm-tree": "waddle",
  "paperclip": "drive",
  "park-bench": "only-slide",
  "parking-meter": "waddle",
  "party-hat": "bounce",
  "streamer": "fly",
  "peanut": "skitter",
  "pearl-necklace": "waddle",
  "pegasus": "flap",
  "pencil": "waddle",
  "pencil-case": "only-slide",
  "pencil-sharpener": "walk",
  "penguin": "waddle",
  "penny": "roll",
  "phoenix": "flap",
  "phone-booth": "drive",
  "picnic-basket": "drive",
  "picnic-table": "skitter",
  "pie-server": "bounce",
  "confetti": "tumble",
  "cheerio": "roll",
  "pig": "walk",
  "pigeon": "walk",
  "pilgrim-hat": "bounce",
  "pillow": "drive",
  "pinata": "waddle",
  "pineapple": "tumble",
  "pinecone": "sail",
  "ping-pong-ball": "only-slide",
  "lawn-flamingo": "waddle",
  "pizza-slice": "skitter",
  "plastic-egg": "bounce",
  "playing-card": "tumble",
  "plunger": "only-slide",
  "pogo-stick": "only-slide",
  "poker-chip": "roll",
  "polar-bear": "walk",
  "pool-cue": "drive",
  "pool-noodle": "waddle",
  "poppy-seed": "sail",
  "popsicle": "bounce",
  "porta-potty": "waddle",
  "pot-of-gold": "drive",
  "power-line-tower": "waddle",
  "present": "tumble",
  "pufferfish": "swim",
  "pumpkin-pie": "scoot",
  "quarter": "roll",
  "queen-size-bed": "drive",
  "rabbit": "bounce",
  "ribs": "scoot",
  "rain-boot": "only-slide",
  "rainbow": "fly",
  "rainbow-kite": "skid",
  "whistle": "drive",
  "refrigerator": "waddle",
  "reindeer": "walk",
  "retro-cartridge": "only-slide",
  "rhinoceros": "skid",
  "turkey": "scoot",
  "rose-petal": "flap",
  "rowboat": "sail",
  "rubber-chicken": "scoot",
  "rubber-duck": "sail",
  "rubiks-cube": "tumble",
  "ruler": "fly",
  "sailboat": "sail",
  "saltwater-crocodile": "walk",
  "sand-dollar": "roll",
  "sandcastle": "skitter",
  "santa-hat": "only-slide",
  "saxophone": "waddle",
  "scarecrow": "waddle",
  "school-bell": "waddle",
  "school-bus": "drive",
  "school-desk": "drive",
  "locker": "waddle",
  "scissors": "fly",
  "scrunchie": "roll",
  "seashell": "tumble",
  "semi-truck": "drive",
  "serape": "sail",
  "sesame-seed": "fly",
  "bagpipes": "waddle",
  "shamrock": "tumble",
  "sheet-of-paper-a4": "tumble",
  "shillelagh": "waddle",
  "shipping-container": "waddle",
  "skateboard": "skid",
  "skeleton": "walk",
  "sleigh": "skid",
  "smartphone": "walk",
  "snail": "scoot",
  "sneaker": "only-slide",
  "snorkel-mask": "fly",
  "snow-globe": "only-slide",
  "snow-tube": "sail",
  "snowboard": "skid",
  "snowman": "bounce",
  "soccer-ball": "roll",
  "soccer-goal": "drive",
  "soda-can": "only-slide",
  "sombrero": "fly",
  "space-needle": "only-slide",
  "space-shuttle": "drive",
  "sparkler": "waddle",
  "spider-web": "tumble",
  "mistletoe": "tumble",
  "pancakes": "scoot",
  "starfish": "tumble",
  "statue-of-liberty": "waddle",
  "ladder": "waddle",
  "stethoscope": "skitter",
  "butter-stick": "scoot",
  "stonehenge": "drive",
  "stop-sign": "waddle",
  "stork": "walk",
  "strawberry": "tumble",
  "streetlight": "waddle",
  "christmas-lights": "only-slide",
  "suitcase": "drive",
  "sun-hat": "sail",
  "sunflower": "waddle",
  "sunflower-bouquet": "only-slide",
  "sunscreen-bottle": "bounce",
  "surfboard": "skid",
  "sweet-potato-casserole": "walk",
  "swordfish": "swim",
  "sydney-opera-house": "fly",
  "t-rex": "walk",
  "taco": "scoot",
  "taj-mahal": "skitter",
  "tamale": "scoot",
  "tanning-booth": "sail",
  "taxi": "drive",
  "teacup": "fly",
  "teacup-ride": "drive",
  "teddy-bear": "waddle",
  "teepee": "waddle",
  "telephone-pole": "waddle",
  "tennis-ball": "bounce",
  "tennis-racket": "only-slide",
  "textbook": "tumble",
  "tie-dye-shirt": "fly",
  "necktie": "swim",
  "times-square-ball": "drive",
  "titanic": "sail",
  "toilet-paper-square": "tumble",
  "tombstone": "waddle",
  "toolbox": "skitter",
  "tooth": "tumble",
  "toothbrush": "sail",
  "tower-crane": "skid",
  "town-fountain": "drive",
  "lego-brick": "fly",
  "toy-car": "skid",
  "tractor": "drive",
  "traffic-cone": "bounce",
  "traffic-light": "skitter",
  "locomotive": "drive",
  "trash-can": "skitter",
  "trick-or-treat-bucket": "waddle",
  "troll": "walk",
  "trumpet": "only-slide",
  "toothpaste": "scoot",
  "tulip": "waddle",
  "wishbone": "waddle",
  "turtle": "walk",
  "tv-remote": "drive",
  "umbrella": "fly",
  "uncle-sam-hat": "fly",
  "unicorn": "walk",
  "unicycle": "waddle",
  "valentines-card": "only-slide",
  "vampire-cape": "swim",
  "vending-machine": "waddle",
  "game-controller": "only-slide",
  "vinyl-record": "roll",
  "violin": "only-slide",
  "volleyball": "bounce",
  "vr-headset": "waddle",
  "washington-monument": "skid",
  "water-tower": "waddle",
  "watering-can": "only-slide",
  "watermelon": "sail",
  "wedding-ring": "roll",
  "werewolf": "walk",
  "whale-shark": "swim",
  "cheese-wheel": "scoot",
  "whiskey-glass": "walk",
  "pizza-pie": "roll",
  "whoopee-cushion": "bounce",
  "wind-turbine": "waddle",
  "windmill": "drive",
  "wine-glass": "waddle",
  "earbuds": "fly",
  "earbuds-case": "tumble",
  "witch-hat": "fly",
  "witch-broom": "waddle",
  "wooden-block": "only-slide",
  "yeti": "walk",
  "yoga-mat": "drive",
  "zebra": "walk",
  "baggy-pants": "waddle",
  "bean-bag-chair": "scoot",
  "cat-wall-clock": "only-slide",
  "calculator-watch": "tumble",
  "classic-bug-car": "drive",
  "coil-spring-toy": "skitter",
  "comic-book": "tumble",
  "disposable-camera": "only-slide",
  "double-cheeseburger": "scoot",
  "egg-digital-pet": "roll",
  "fashion-doll": "waddle",
  "floor-jukebox": "drive",
  "fortune-ball": "roll",
  "gallon-of-milk": "only-slide",
  "graphing-calculator": "tumble",
  "handheld-game-system": "tumble",
  "hay-bale": "scoot",
  "harp": "drive",
  "briefcase": "walk",
  "axolotl-plush": "scoot",
  "dumpling-squishy": "bounce",
  "roadside-diner": "drive",
  "drawing-screen-toy": "fly",
  "leaf-blower": "only-slide",
  "mood-ring": "roll",
  "pet-rock": "waddle",
  "photo-booth-strip": "sail",
  "plasma-globe": "skid",
  "plastic-army-man": "walk",
  "plastic-food-container": "only-slide",
  "potato-toy": "waddle",
  "portable-cassette-player": "tumble",
  "pruning-shears": "only-slide",
  "pump-water-blaster": "skid",
  "quarter-gumball-machine": "sail",
  "recycling-bin": "skid",
  "red-toy-wagon": "drive",
  "retro-game-system": "walk",
  "roller-skate": "skid",
  "rubber-wristband": "walk",
  "school-folder": "tumble",
  "smiley-pin": "roll",
  "stuffed-bean-toy": "bounce",
  "sugar-cube": "tumble",
  "three-ring-binder": "only-slide",
  "transforming-robot-toy": "fly",
  "tv-dinner": "sail",
  "combo-video-player": "walk",
  "video-rental-card": "fly",
  "videotape": "walk",
  "wall-payphone": "waddle",
  "weed-whacker": "drive",
  "worlds-fair-globe": "only-slide",
  "yarn-hair-doll": "bounce",
  "kids-meal-toy": "bounce"
};
// The entrance saved for an object (one style for both sides), or null when it uses the automatic one. Used by the Object picker.
export function savedEntranceOf(id) {
  const m = MOTION[id];
  if (typeof m === 'string') return m;
  if (!m) return null;
  return m.small !== 'slide' ? m.small : (m.big !== 'slide' ? m.big : null);
}


export const LIGHT_THEME = {
  stage: '#e6eefb', skyTop: '#a9cdf1', skyBottom: '#e6f2fd', ground: '#d3e5c3', cloudAlpha: 0.95,
  guide: '#6c86b4', ink: '#16223a', muted: '#55657f', warm: '#d96a06',
};
export const DARK_THEME = {
  dark: true,
  stage: '#111b31', skyTop: '#0b1730', skyBottom: '#1c3158', ground: '#16261f', cloudAlpha: 0.28,
  guide: '#4a6490', ink: '#eaf0fb', muted: '#9db0cf', warm: '#ffa24d',
};

// ---- Layout and timing ----
const G = 14;              // side gutter inside the stage
const GAP = 26;            // space between the stack and the big object in the final view
const PAD_TOP = 18;
const PAD_BOTTOM = 52;
const H_MAX = 400;         // tallest the big object is drawn in the final view
const MIN_THICK = 14;      // thinnest a true-scale stack may be before the camera takes over
const STRIP_W = 18;        // widest the stack may be in the final view when it is too thin to see
const STRIP_W_MIN = 9;     // ...and the thinnest
const STRIP_LEN = 40;       // about how long each copy is drawn there, so thin things (rice) are not drawn huge
// Playback, sound cues and shared room deadlines use the same slower clock.
const PLAYBACK_TIME_SCALE = 1.2;
const BIG_S = 1.1;         // seconds for an object that already stands upright (a door, a tower) to hop in
const BIG_WALK = 1.3;      // seconds the big object spends walking, driving or gliding in
const BIG_LEAN = 0.9;      // seconds it takes to lean back upright
const BIG_HOLD = 0.3;      // pause on the upright big object before the camera moves
const SM_WALK = 0.9;       // the same two steps for the first small object
const SM_LEAN = 0.7;
const HOP_S = 0.95;        // seconds one object spends hopping in
const ZOOM_S = 2.4;        // seconds for the final zoom out
const HOLD_S = 0.35;       // pause on the finished stack before zooming out
const FAST_TICK_MIN = 50;   // fast ticking only for answers over this many copies
const FAST_TICK_AT = 0.25;  // ...and only once this share of the stack-up has gone by
const GROUND_N = 4;        // the first few objects after the first come in along the ground, then jump up onto the stack
const FIRST_ENTRY = 1.6;   // seconds for an upright first object to travel in with its own style
// Extra seconds the second to fourth objects spend travelling along the ground before they jump up.
const approachOf = (i) => (i >= 1 && i < GROUND_N ? 0.65 - 0.12 * (i - 1) : 0);
const K_MAX = 18;          // objects that hop in one by one before the stack starts to stream
const PEAK_RATE = 1500;    // fastest the stream normally goes, in objects per second
const CLOSE_HOLD = 0.3;     // seconds the camera stays close after the first small object lands
const CLOSE_EASE = 0.9;     // seconds it then takes to ease back to the climbing zoom
const STACK_BEND_S = 2.4;   // seconds a finished tall stack bends and settles
const STACK_BEND_W = 2 * Math.PI * 1.25;   // its swing (radians a second)
const STACK_BEND_DAMP = 1.9;   // how fast the swing dies out
const STACK_BEND_LAG = 1.1;    // how far the top trails the middle (radians)
const SKY_RUSH_PX = 4000;  // a climb faster than this (pixels per second) gets the gentler sky
const PAN_PX = 450;        // fastest the stack may rise on screen (pixels per second) before the camera backs off

const GRASS_W = 220;       // width of one grass tile on screen
const GRASS_DIRT = 127 / 145;   // how far down the picture the dirt begins

const CLOUDS = [
  { x: 0.14, y: 0.10, s: 1.0 }, { x: 0.62, y: 0.18, s: 1.3 }, { x: 0.88, y: 0.42, s: 0.8 },
  { x: 0.30, y: 0.50, s: 1.1 }, { x: 0.72, y: 0.74, s: 0.9 }, { x: 0.10, y: 0.88, s: 0.7 },
];

// The hop: where the object is, as a share of the way in from the left, and how it squashes on landing.
const HOPS = [
  { o: 0,    x: 1,    y: -26, e: 'in' },
  { o: 0.16, x: 0.80, y: 0,   e: 'out' },
  { o: 0.30, x: 0.64, y: -34, e: 'in' },
  { o: 0.44, x: 0.48, y: 0,   e: 'out' },
  { o: 0.57, x: 0.32, y: -26, e: 'in' },
  { o: 0.69, x: 0.18, y: 0,   e: 'out' },
  { o: 0.80, x: 0.07, y: -16, e: 'in' },
  { o: 0.90, x: 0,    y: 0,   e: 'out', sx: 1.06, sy: 0.92 },
  { o: 1,    x: 0,    y: 0,   e: 'lin', sx: 1, sy: 1 },
];

function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
function smooth(x) { return x * x * (3 - 2 * x); }
function easeBy(kind, x) {
  if (kind === 'in') return x * x;
  if (kind === 'out') return 1 - (1 - x) * (1 - x);
  return x;
}
function hopAt(f) {
  let k = 0;
  while (k < HOPS.length - 2 && f >= HOPS[k + 1].o) k++;
  const a = HOPS[k];
  const b = HOPS[k + 1];
  const e = easeBy(a.e, clamp((f - a.o) / (b.o - a.o), 0, 1));
  const asx = a.sx == null ? 1 : a.sx;
  const asy = a.sy == null ? 1 : a.sy;
  const bsx = b.sx == null ? 1 : b.sx;
  const bsy = b.sy == null ? 1 : b.sy;
  return {
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e,
    sx: asx + (bsx - asx) * e,
    sy: asy + (bsy - asy) * e,
  };
}
// Lift off the floor, in pixels, while travelling in. u runs 0 to 1 and it settles to 0 at the end.
function travelLift(kind, u, thick, dist) {
  const env = clamp((1 - u) * 5, 0, 1);
  if (kind === 'walk') {
    const amp = clamp(thick * 0.05 + 2, 3, 9);
    const cycles = clamp(Math.round(dist / (thick + 30) * 1.5), 3, 14);
    return amp * Math.abs(Math.sin(Math.PI * cycles * u)) * env;
  }
  if (kind === 'drive') return 1.3 * Math.abs(Math.sin(Math.PI * 30 * u)) * env;
  if (kind === 'fly') return 12 * Math.sin(Math.PI * u) * (0.8 + 0.2 * Math.sin(Math.PI * 8 * u));
  if (kind === 'sail') return 2 * Math.abs(Math.sin(Math.PI * 4 * u)) * env;
  return 10 * Math.abs(Math.sin(Math.PI * 3 * u)) * env;
}

// How many objects long, written the way the answer is shown (more decimals for small answers).
export function decimalsFor(R) { return R >= 100 ? 0 : (R >= 10 ? 1 : 2); }
export function formatCount(v, R) { return v.toLocaleString('en-US', { maximumFractionDigits: decimalsFor(R) }); }

function visualOf(o) {
  const v = VISUAL[o.id] || {};
  return {
    turn180: !!v.turn180, mirror: !!v.mirror, noMirror: !!v.noMirror, leanFlip: !!v.leanFlip,
    axisHeight: v.axis === 'height', upright: !!v.upright,
  };
}

// Which way an object leans up from lying down. Small ones on the left lean back to the left
// and the big one on the right leans back to the right (that is what the saved settings give).
const ORIENT_DEFAULT = { rot: 0, flip: false, leanL: 'ccw', leanR: 'cw', mirR: false };
function orientOf(o) { return ORIENT[o.id] || ORIENT_DEFAULT; }
// extraMirror is true for the big object on the right. Returns how it swings up to stand: 'ccw' on the
// left and 'cw' on the right by default, or null when it does not turn (it already stands as it is).
function leanOf(o, extraMirror, st = orientOf(o)) {
  const l = extraMirror ? st.leanR : st.leanL;
  return l === 'cw' || l === 'ccw' ? l : null;
}
// The picture turned and flipped so it stands on the ground facing right (before any turning).
function poseOf(img, st, mirrorExtra) {
  const angle = st.rot * Math.PI / 180, cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const w = Math.round(img.naturalWidth * cos + img.naturalHeight * sin), h = Math.round(img.naturalWidth * sin + img.naturalHeight * cos);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.translate(w / 2, h / 2);
  if (!!st.flip !== !!mirrorExtra) x.scale(-1, 1);
  x.rotate(st.rot * Math.PI / 180);
  x.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return c;
}

// The timeline (in seconds) depends only on the two objects and how many times the small one fits,
// never on the screen size. So the host can work out how long the animation lasts, and every
// player's screen plays it on the same clock.
function timelineFor(R, bigLean, smLean, styledFirst = false, cameraLed = false) {
    const starts = [];
    const tLeanStart = bigLean ? BIG_WALK : BIG_S;
    const tLeanEnd = bigLean ? BIG_WALK + BIG_LEAN : BIG_S;
    const tZ0 = tLeanEnd + BIG_HOLD;
    const tZ1 = tZ0 + (cameraLed ? 1.15 : 0.75);
    // A large comparison's overview can make a single small object sub-pixel-sized.
    // Finish the preview camera move before any small objects start entering.
    let tt = cameraLed ? tZ1 + .06 : tZ1 - .1;
    const whole = Math.floor(R + 1e-9);
    const nHop = Math.min(K_MAX, whole);
    const durs = [];
    let gapLast = 0.07;
    for (let i = 0; i < nHop; i++) {
      starts.push(tt);
      if (i === 0 && smLean) {
        // The first object comes in like the big one: walks in, then leans up.
        durs.push(SM_WALK + SM_LEAN);
        tt += SM_WALK + SM_LEAN - 0.3;
        continue;
      }
      const prevLand = i > 0 ? starts[i - 1] + durs[i - 1] : 0;
      let dur = i === 0 && styledFirst ? FIRST_ENTRY : Math.max(0.45, HOP_S * Math.pow(0.93, i)) + approachOf(i);
      dur = Math.max(dur, prevLand + 0.05 - tt);   // objects always land in order
      durs.push(dur);
      gapLast = Math.max(0.07, 0.36 * Math.pow(0.86, i));
      // While the first few come along the ground the next one waits until this one starts to jump.
      tt += i < GROUND_N ? (i === 0 ? dur * 0.8 : approachOf(i) * 0.85 + 0.12) : gapLast;
    }
    const lastLand = starts[nHop - 1] + durs[nHop - 1];

    let kk = 0, streamCap = 1;
    const G_TABLE = [0, 1];
    // The stream starts the moment the last hop lands, at the pace the landings had reached.
    const tB0 = lastLand;
    const M = Math.max(0, R - nHop);
    const rate0 = 1 / gapLast;
    let TB = Math.min(10, 2 + 1.6 * Math.log10(Math.max(1, R / nHop)));
    // The stream's pace: starts at the pace of the hops, speeds up smoothly (capped), then
    // eases off to a stop over the last quarter so the camera never halts or lurches.
    const FADE_AT = 0.75;
    const fadeW = (x) => (x <= FADE_AT ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (x - FADE_AT) / (1 - FADE_AT)));
    const STEPS = 400;
    const integral = (k, cap) => {
      let sum = 0;
      for (let i = 0; i < STEPS; i++) {
        const x = (i + 0.5) / STEPS;
        sum += Math.min(Math.exp(k * x), cap) * fadeW(x);
      }
      return sum / STEPS;
    };
    const I0 = integral(0, 1);
    if (M > 0 && M / (TB * rate0) > I0) {
      const need = M / (TB * rate0);
      const cap = Math.max(PEAK_RATE / rate0, need * 1.6);
      let lo = 0, hi = 40;
      for (let it = 0; it < 60; it++) {
        const mid = (lo + hi) / 2;
        if (integral(mid, cap) < need) lo = mid; else hi = mid;
      }
      kk = (lo + hi) / 2;
      streamCap = cap;
    } else {
      TB = Math.max(0.3, M / (rate0 * I0));
    }
    // Running total of the pace, as a table to read the count from.
    G_TABLE.length = 0;
    let acc = 0;
    G_TABLE.push(0);
    for (let i = 0; i < STEPS; i++) {
      const x = (i + 0.5) / STEPS;
      acc += Math.min(Math.exp(kk * x), streamCap) * fadeW(x);
      G_TABLE.push(acc);
    }
    for (let i = 0; i <= STEPS; i++) G_TABLE[i] /= acc;
    const tB1 = tB0 + TB;
    const tHoldEnd = tB1 + HOLD_S;
    const tEnd = tHoldEnd + ZOOM_S;

  return { starts, durs, nHop, gapLast, tLeanStart, tLeanEnd, tZ0, tZ1, tB0, tB1, tHoldEnd, tEnd, TB, M, G_TABLE };
}

export function animationDuration(unitIn, targetIn) {
  let unit = unitIn;
  let target = targetIn;
  if (unit.mm > target.mm) { [unit, target] = [target, unit]; }
  const bigLean = leanOf(target, true);
  const smLean = leanOf(unit, false);
  const saved = MOTION[unit.id];
  const kind = entryKindFor(unit, typeof saved === 'string' ? saved : saved?.small || 'slide', !!smLean);
  return timelineFor(target.mm / unit.mm, bigLean, smLean, kind !== 'slide').tEnd * PLAYBACK_TIME_SCALE;
}

export function createStackAnimation(container, options = {}) {
  // Review tools may supply isolated draft settings; normal game callers use saved data.
  const orientationFor = options.orientationFor || orientOf;
  const leanFor = (o, right) => leanOf(o, right, orientationFor(o));
  // A review tool can still supply its own styles; otherwise the saved style is kept where it was picked by
  // hand and every other object gets one chosen for it (see entry-styles.mjs). lean is true for an object that
  // arrives lying down, which then never spins or tips over.
  const motionFor = options.motionFor || ((o, right, lean = false) => {
    const saved = MOTION[o.id];
    return entryKindFor(o, typeof saved === 'string' ? saved : saved?.[right ? 'big' : 'small'] || 'slide', !!lean);
  });
  // Where the entry pose turns: a rolling or tumbling one about its middle, the others about their feet.
  const spins = (kind) => kind === 'roll' || kind === 'tumble';
  const theme = { ...LIGHT_THEME, ...(options.theme || {}) };
  const imageUrl = options.imageUrl || ((o) => o.image);
  const formatTally = options.formatTally || formatCount;
  const reduceMotion = options.reduceMotion != null
    ? options.reduceMotion
    : (document.documentElement.dataset.motion==='reduce'||(document.documentElement.dataset.motion!=='full'&&!!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)));
  // Objects that turn to stand arrive right side up and turn during their hop (false = arrive already turned).
  const rotateInJump = options.rotateInJump !== false;
  // Polish switches (on unless set to false): a little crouch before the second to fourth objects jump, flatter hops
  // as the stack grows, and a small sway when a big object finishes standing up.
  const crouchJump = options.crouchJump !== false, flatHops = options.flatHops !== false, bigSway = options.bigSway !== false, stackSway = options.stackSway !== false;
  const flipFacing = !!options.flipFacing;   // swaps which of the two pictures is mirrored
  // The caller can mirror the running count elsewhere (via start()'s onFrame,
  // which now also receives the current shown value) instead of showing it
  // under the floor here - its styles/text are still kept up to date either
  // way, just never attached to the page.
  const hideTally = !!options.hideTally;

  // ---- The stage: a canvas, with the running count under the floor ----
  container.style.position = 'relative';
  container.style.overflow = 'hidden';
  container.style.background = theme.stage;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;';
  const ctx = canvas.getContext('2d');
  // The caller can also ask for the number alone, no unit name beside it (Team Worlds already
  // names the unit once, right above, as one of the two compared objects - repeating it here
  // read as redundant, per the user's own request).
  const hideUnit = !!options.hideUnit;
  const tallyRowStyle = 'display:flex;align-items:baseline;gap:6px;white-space:nowrap;font-variant-numeric:tabular-nums;font-family:inherit;';
  // Padding with an equal negative margin: the boxes clip overflow (for the ellipsis), and this gives the text halo room so it is not cut into a box, without moving anything.
  const tallyNumberStyle = 'flex:none;font-weight:700;font-size:26px;line-height:1;padding:7px 8px;margin:-7px -8px;';
  const tallyLabelStyle = 'font-weight:700;overflow:hidden;text-overflow:ellipsis;padding:7px 8px;margin:-7px -8px;';
  const tally = document.createElement('div');
  tally.style.cssText = 'position:absolute;' + tallyRowStyle;
  const nEl = document.createElement('span');
  nEl.style.cssText = tallyNumberStyle;
  const uEl = document.createElement('span');
  uEl.style.cssText = tallyLabelStyle;
  const guessEl = document.createElement('div');
  guessEl.className = 'stack-your-guess';
  guessEl.style.cssText = 'position:absolute;max-width:calc(50% - 20px);text-align:right;pointer-events:none;';
  const guessRow = document.createElement('div');
  guessRow.style.cssText = tallyRowStyle + 'justify-content:flex-end;';
  const guessLabel = document.createElement('span');
  guessLabel.style.cssText = tallyLabelStyle;
  guessLabel.textContent = 'Your guess:';
  const guessNumber = document.createElement('span');
  guessNumber.style.cssText = tallyNumberStyle + 'flex-shrink:1;overflow:hidden;text-overflow:ellipsis;';
  guessRow.append(guessLabel, guessNumber);
  guessEl.append(guessRow);
  guessEl.hidden = true;
  tally.append(nEl);
  if (!hideUnit) tally.append(uEl);
  container.append(canvas);
  if (!hideTally) container.append(tally);
  container.append(guessEl);

  let raf = 0;
  // Live clock for the scenery (skaters, water, lights): it runs from the first frame and keeps running while the final picture is held,
  // instead of following the (clamped) scene time, which sat still for the lead-in and froze at the end. null = use the scene time.
  let sceneryClock = null;
  let runId = 0;
  let destroyed = false;

  const sceneryBase = options.sceneryBase || new URL('.', import.meta.url).href;
  const grassImg = new Image();
  grassImg.src = sceneryBase + 'grass.webp';
  const cloudImg = new Image();
  cloudImg.src = sceneryBase + 'cloud.webp';
  const originalSceneryReady = Promise.all([grassImg, cloudImg].map(image =>
    image.complete ? Promise.resolve() : new Promise(resolve => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    })));

  // ---- Pictures: each is turned so the object's length runs up and down ----
  const pics = new Map();
  function loadPicture(o) {
    const url = imageUrl(o);
    const have = pics.get(o.id);
    if (have && have.url === url) return have.promise;
    if (have) {
      // The same object came back with a different picture (an item with two looks): drop what was built from the old one.
      pics.delete(o.id);
      for (const k of [o.id, o.id + ':m']) { poseCache.delete(k); spriteCache.delete(k); }
    }
    const entry = { url };
    entry.promise = new Promise((resolve, reject) => {
      const im = new Image();
      let settled = false;
      const timeout = setTimeout(() => finish(new Error('Picture load timed out for ' + o.id)), 8000);
      function finish(error) {
        if (settled) return;
        settled = true;
        clearTimeout(timeout); im.onload = im.onerror = null;
        if (error) reject(error);
        else { entry.img = im; resolve(entry); }
      }
      im.onload = () => finish();
      im.onerror = () => finish(new Error('Could not load the picture for ' + o.id));
      im.src = url;
    }).catch(error => {
      // A late failure from old artwork must not evict its replacement.
      if (pics.get(o.id) === entry) pics.delete(o.id);
      throw error;
    });
    pics.set(o.id, entry);
    return entry.promise;
  }

  // The picture as it first lies on the ground (its saved standing pose, mirrored on the right if set).
  const poseCache = new Map();
  function poseFor(o, extraMirror) {
    const key = o.id + (extraMirror ? ':m' : '');
    if (!poseCache.has(key)) {
      const st = orientationFor(o);
      const pose = poseOf(pics.get(o.id).img, st, extraMirror && st.mirR);
      // Transparent export margins must not act as invisible space under an object.
      // Use the same trimmed pose for its travelling, turning and stacked sprites.
      const pixels = pose.getContext('2d').getImageData(0, 0, pose.width, pose.height).data;
      let left = pose.width, right = -1, top = pose.height, bottom = -1;
      for (let y = 0; y < pose.height; y++) for (let x = 0; x < pose.width; x++) {
        if (pixels[(y * pose.width + x) * 4 + 3] < 48) continue;
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      if (right >= left && bottom >= top) {
        const trimmed = document.createElement('canvas');
        trimmed.width = right - left + 1; trimmed.height = bottom - top + 1;
        trimmed.getContext('2d').drawImage(pose, left, top, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
        poseCache.set(key, trimmed);
      } else poseCache.set(key, pose);
    }
    return poseCache.get(key);
  }
  // The picture as it stands in the stack: the pose turned a quarter turn the way it swings up, or just the
  // pose when it does not turn.
  const spriteCache = new Map();
  function spriteFor(o, extraMirror) {
    const key = o.id + (extraMirror ? ':m' : '');
    if (spriteCache.has(key)) return spriteCache.get(key);
    const lean = leanFor(o, extraMirror);
    const p = poseFor(o, extraMirror);
    let c = p;
    if (lean) {
      c = document.createElement('canvas');
      c.width = p.height;
      c.height = p.width;
      const x = c.getContext('2d');
      if (lean === 'ccw') { x.translate(0, c.height); x.rotate(-Math.PI / 2); }
      else { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
      x.drawImage(p, 0, 0);
    }
    spriteCache.set(key, c);
    return c;
  }
  // The picture lying on the ground before it swings up to stand.
  function lyingSprite(o, extraMirror, lean) {
    return poseFor(o, extraMirror);
  }
  function aspectFor(o, extraMirror) { const c = spriteFor(o, extraMirror); return c.width / c.height; }

  // Loads the two pictures and works out the whole animation for this pair at this width.
  // The container must be on screen (so it has a width) when this is called. sizing.hMax is the
  // tallest the big object may be drawn (the game passes less on short screens). sizing.minStageH is
  // the least height the stage may have (the game passes the space under the question).
  async function prepare(unitIn, targetIn, sizing = {}) {
    let unit = unitIn;
    let target = targetIn;
    if (unit.mm > target.mm) { [unit, target] = [target, unit]; }
    const [kit] = await Promise.all([loadScenery(target, sceneryBase + 'scenery/'), loadPicture(unit), loadPicture(target), originalSceneryReady]);
    if (destroyed || sizing.isCurrent?.() === false) return null;
    return buildScene(unit, target, sizing.hMax || H_MAX, sizing.minStageH || 0, kit, sizing.guess, sizing.cameraMotion);
  }

  function buildScene(unit, target, hMax, minStageH, kit, guess, cameraMotion) {
    const R = target.mm / unit.mm;
    const cameraLed = cameraMotion === 'camera-led' && R >= 8;
    const bigObjectOnly = (cameraMotion == null || cameraMotion === 'big-object-only') && R >= 8;
    const aBig = aspectFor(target, !flipFacing);
    const aSm = aspectFor(unit, flipFacing);
    const stripW = clamp(STRIP_LEN * aSm, STRIP_W_MIN, STRIP_W);   // width of the stack when it is shown as a strip
    const smallSprite = spriteFor(unit, flipFacing);
    const bigSprite = spriteFor(target, !flipFacing);
    const bigLanding = landingStyleFor(target), smallLanding = landingStyleFor(unit);
    const scenery = kit.id;
    const busyStackBackground = ["diner", "foodtrucks", "stadium"].includes(scenery);
    const bigLean = leanFor(target, !flipFacing);
    const smLean = leanFor(unit, flipFacing);
    const bigLying = bigLean ? lyingSprite(target, !flipFacing, bigLean) : null;
    const smLying = smLean ? lyingSprite(unit, flipFacing, smLean) : null;
    // What the page needs to time the arrival sound to the picture: the size and distance each object's walk-in was last drawn with.
    const entryMeasure = {};
    const poseOf = (who, kind, u, o) => { entryMeasure[who] = { thick: o.thick, dist: o.dist }; return entryPose(kind, u, o); };
    const bigKind = motionFor(target, !flipFacing, bigLean);
    const smKind = motionFor(unit, flipFacing, smLean);
    const dark = !!theme.dark;
    const night = isNight(kit.config, dark), earthyFloor = scenery === 'forest' || scenery === 'farm' || night || !!kit.config.lightTally;
    const skyColors = night ? (kit.config.nightSky || kit.config.sky) : (!dark && kit.config.sky) ? kit.config.sky : [theme.skyTop, theme.skyBottom];
    const groundCol = night ? '#51576b' : kit.config.floor && !dark ? FLOOR_DATA[kit.config.floor].color : theme.ground;
    const { cloudAlpha } = theme;
    const guide = scenery === 'space' || night ? '#adafd4' : theme.guide;

    // ---- Final view: the big object at most H_MAX tall, the stack beside it ----
    const W = container.clientWidth || 360;

    let H = hMax;
    let fast = false;   // too thin to draw at true scale: the final stack is drawn as a wider strip
    for (let k = 0; k < 3; k++) {
      fast = (H / R) * aSm < MIN_THICK;
      const fit = fast
        ? (W - 2 * G - GAP - stripW) / aBig
        : (W - 2 * G - GAP) / (aBig + aSm / R);
      H = Math.min(hMax, fit);
    }

    // The camera starts zoomed out on the big object, zooms in on the stack, follows it up and
    // zooms back out. Pairs that fit at true scale get a gentler zoom.
    // The stage is at least minStageH tall: when the scene is shorter than that (two round objects
    // are limited by the width), the extra height is sky above, so the floor stays at the bottom.
    const padTop = PAD_TOP + Math.max(0, (minStageH || 0) - (PAD_TOP + H + PAD_BOTTOM));
    const stageH = padTop + H + PAD_BOTTOM;
    const floorY = padTop + H;
    const bigThick = H * aBig;
    let bigX = W - G - bigThick;

    // ---- World: tile length l, stack height Hw, in the units of the close-up ----
    let l, Hw, cEnd;
    // The close-up of the small object as it comes in (big comparisons): about 56 px thick and at least 100 px long, but never
    // more than half the stage height, 55% of its width along its length (it lies across on the way in) or 60% of it across.
    const closeUp = Math.min(clamp(56 / aSm, 100, Math.max(100, Math.min(200, H * 0.5, W * 0.55))), W * 0.6 / aSm);
    if (fast) {
      l = closeUp;
    } else {
      l = Math.max(H / R, Math.min(H / (R * 0.55), 110 / aSm), R >= 8 ? closeUp : 0);
    }
    Hw = l * R;
    cEnd = H / Hw;
    const tw = l * aSm;
    const Tw = Hw * aBig;
    const colWFinal = fast ? stripW : tw * cEnd;
    // Centre the pair (stack and big object) across the stage in the final view.
    const pairW = colWFinal + GAP + bigThick;
    bigX = (W - pairW) / 2 + colWFinal + GAP;
    const colCenterX = bigX - GAP - colWFinal / 2;
    const bigLeftWorld = (colWFinal / 2 + GAP) / cEnd;
    const stripMin = fast ? stripW : 0;
    // Use spare stage height while keeping both sides of the comparison visible.
    const finaleScale = clamp((floorY - stageH * .10) / H, 1, (W - 2 * G) / pairW);

    const { starts, durs, nHop, gapLast, tLeanStart, tLeanEnd, tZ0, tZ1, tB0, tB1, tHoldEnd, tEnd, TB, M, G_TABLE } =
      timelineFor(R, bigLean, smLean, smKind !== 'slide', cameraLed);
    // Preserve the complete original entry sequence. Only the target can move after
    // the first four ground arrivals have landed; the camera and stack never change.
    const lastGround=Math.min(GROUND_N,nHop)-1;
    const moveBigStart=starts[lastGround]+durs[lastGround]+.12;

    const streamG = (x) => {
      const pos = clamp(x, 0, 1) * (G_TABLE.length - 1);
      const k = Math.min(G_TABLE.length - 2, Math.floor(pos));
      return G_TABLE[k] + (G_TABLE[k + 1] - G_TABLE[k]) * (pos - k);
    };
    const streamCount = (t) => nHop + M * streamG(clamp((t - tB0) / TB, 0, 1));

    // ---- Sound cues: moments on the timeline where a sound belongs. The engine only announces
    // them (opts.onCue); the page decides what to play. ----
    const cues = [];
    cues.push({ t: 0.05, name: 'swipe', vol: 0.5, rate: 1, kind: bigKind, who: 'big', mm: target.mm, ahead: 0.05 * PLAYBACK_TIME_SCALE, dur: (bigLean ? BIG_WALK : BIG_S) * PLAYBACK_TIME_SCALE });          // the big one arrives (the page may play its way of travelling instead of the swipe)
    cues.push({ t: tZ0, name: 'swipe', vol: 0.35, rate: 1.25 });                      // camera zooms in
    for (let i = 0; i < nHop; i++) {                                                  // each hop lands
      cues.push({ t: starts[i] + durs[i], name: 'tap', vol: 0.45, rate: 0.9 + 0.5 * (i / Math.max(1, nHop - 1)) });
    }
    if (smKind !== 'slide') cues.push({ t: starts[0] + 0.02, name: 'entry', vol: 0.4, rate: 1, kind: smKind, who: 'small', mm: unit.mm, ahead: 0.02 * PLAYBACK_TIME_SCALE, dur: (smLean ? SM_WALK : durs[0]) * PLAYBACK_TIME_SCALE });   // the first small one comes in its own way
    if (M >= 1) {                                                                     // the stream
      // Copies keep clicking one by one; the fast ticking only joins for big answers, partway through.
      const fastOn = R >= FAST_TICK_MIN;
      const fastFrom = tB0 + TB * FAST_TICK_AT;
      let tk = tB0;
      while (tk < tB1) {
        const rate = (streamCount(tk + 0.05) - streamCount(tk)) / 0.05;
        if (fastOn && tk >= fastFrom) {
          cues.push({ t: tk, name: 'tick', vol: 0.4, rate: 1 + 0.8 * ((tk - tB0) / TB) });
        } else {
          cues.push({ t: tk, name: 'tap', vol: 0.45, rate: 1.4 });
        }
        tk += 1 / Math.min(Math.max(rate, 1), 16);
      }
    }
    if (R - Math.floor(R + 1e-9) > 1e-6) cues.push({ t: tB1, name: 'cardflip', vol: 0.6, rate: 1.1 });   // the last copy gets cut
    cues.push({ t: tHoldEnd, name: 'zoomback', vol: 0.3, rate: 1 });                  // zoom back out
    cues.push({ t: tEnd, name: 'reveal', vol: 0.5, rate: 1 });                        // the answer appears
    cues.sort((p, q) => p.t - q.t);

    // Camera anchors for the climb.
    const axClimb = W * 0.42;
    const ay = stageH * 0.34;
    const floorStartY = stageH * .88; // the stack stands low on screen while the camera climbs

    function climbTop(t) {
      // Follow the stack as it lands: average the landed count over a short window centred on t,
      // so the camera eases from the hops into the stream with no pause or jump. The window
      // narrows as the pace picks up, so the camera never gets ahead of the newest objects.
      const rate = Math.max(0, (stackCount(t + 0.15) - stackCount(t - 0.15)) / 0.3);
      const win = 0.3 * Math.min(1, (1 / gapLast) / Math.max(rate, 1e-9));
      const SAMPLES = 24;
      let sum = 0;
      let weights = 0;
      for (let k = 0; k < SAMPLES; k++) {
        const u = (k + 0.5) / SAMPLES;
        const w = 6 * u * (1 - u);
        sum += w * stackCount(t + win * (u - 0.5));
        weights += w;
      }
      return (sum / weights) * l;   // weights add up to a hair over 1, which at 100,000 objects is 100 objects off
    }
    function landedAt(t) {
      let n = 0;
      while (n < nHop && starts[n] + durs[n] <= t) n++;
      return n;
    }
    function stackCount(t) {
      if (t >= tB0) return t >= tB1 ? R : streamCount(t);
      return landedAt(t);
    }

    // The climb never rises faster than PAN_PX pixels a second on screen: when objects arrive too
    // quickly, the camera backs off (zooms out) so you can always see the newest ones arriving.
    // Worked out ahead of time, and only ever allowed to zoom out further, never back in.
    const cMin = Math.min(1, Math.max(0.01, 6 / tw));
    const C_STEP = 0.02;
    const cTable = [];
    {
      let cRun = 1;
      const tStart = tZ1;
      const tStop = Math.max(tB1, tStart);
      for (let k = 0; tStart + k * C_STEP <= tStop + C_STEP; k++) {
        const tk = tStart + k * C_STEP;
        const rate = Math.max(0, (stackCount(tk + 0.3) - stackCount(tk - 0.3)) / 0.6);
        const tgt = rate > 0 ? clamp(PAN_PX / (rate * l), cMin, 1) : 1;
        cRun = Math.min(cRun, tgt);
        cTable.push(cRun);
      }
      // The running minimum drops in little steps (each landing changes the rate), which reads as
      // stutter. Smooth it by averaging each value with the ones just ahead of it, twice over.
      // Looking only forward means the zoom can only get further out sooner, never later, so the
      // newest objects stay in view.
      const SMOOTH_N = Math.round(0.8 / C_STEP);
      let L = cTable.map(Math.log);
      for (let pass = 0; pass < 2; pass++) {
        const out = new Array(L.length);
        let run = 0;
        let hi = 0;
        for (let k = 0; k < L.length; k++) {
          const top = Math.min(L.length - 1, k + SMOOTH_N);
          while (hi <= top) { run += L[hi]; hi++; }
          if (k > 0) run -= L[k - 1];
          out[k] = run / (top - k + 1);
        }
        L = out;
      }
      // Stay close on the small object while it comes in and lands (the look-ahead above would otherwise start pulling back
      // before it even arrives), then ease back as the stack starts to climb.
      const holdTo = (nHop ? starts[0] + durs[0] : tStart) + CLOSE_HOLD, easeTo = holdTo + CLOSE_EASE;
      for (let k = 0; k < L.length; k++) {
        const tk = tStart + k * C_STEP;
        const w = tk <= holdTo ? 0 : tk >= easeTo ? 1 : smooth((tk - holdTo) / CLOSE_EASE);
        cTable[k] = Math.exp(L[k] * w);
      }
    }
    function climbScale(t) {
      if (t <= tZ1) return 1;
      const x = (t - tZ1) / C_STEP;
      const k = Math.floor(x);
      if (k >= cTable.length - 1) return cTable[cTable.length - 1];
      const a = cTable[k];
      const b = cTable[k + 1];
      return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * (x - k));
    }
    const pullbackEase=t=>{
      const u=clamp((t-tHoldEnd)/ZOOM_S,0,1);
      return cameraLed?smootherCameraEase(u):.5-.5*Math.cos(Math.PI*u);
    };
    function baseCameraAt(t) {
      if (t < tZ0) return { c: cEnd, sx0: colCenterX, sy0: floorY };
      if (t < tZ1) {
        const u = (t - tZ0) / (tZ1 - tZ0);
        const e = cameraLed ? smootherCameraEase(u) : 0.5 - 0.5 * Math.cos(Math.PI * u);
        return {
          c: Math.exp(Math.log(cEnd) * (1 - e)),
          sx0: colCenterX + (axClimb - colCenterX) * e,
          sy0: floorY + (floorStartY - floorY) * e,
        };
      }
      if (t < tHoldEnd) {
        const c = climbScale(t);
        return { c, sx0: axClimb, sy0: Math.max(floorStartY, ay + climbTop(t) * c) };
      }
      const u = clamp((t - tHoldEnd) / ZOOM_S, 0, 1);
      const e = pullbackEase(t);
      const c0 = climbScale(tHoldEnd);
      const c = Math.exp(Math.log(c0) + (Math.log(cEnd) - Math.log(c0)) * e);
      const topY = ay + (padTop - ay) * e;
      return { c, sx0: axClimb + (colCenterX - axClimb) * e, sy0: topY + Hw * c };
    }

    function previewStackWidth(c){
      const w=tw*c;
      return fast && R>=100 ? Math.max(w,Math.min(aSm*30,w*3)) : w;
    }
    function cameraAt(t){
      const cam=baseCameraAt(t);
      if(!cameraLed || t<tZ0)return cam;
      const phase=t<tZ1?'in':t<tHoldEnd?'climb':'out';
      const progress=phase==='in'?smootherCameraEase((t-tZ0)/(tZ1-tZ0)):phase==='out'?pullbackEase(t):1;
      return {...cam,...cameraLedFraming({phase,progress,width:W,gutter:G,initialStackX:colCenterX,
        initialScale:cEnd,targetGapWorld:bigLeftWorld,targetWidthWorld:Tw,scale:cam.c,
        stackWidth:previewStackWidth(cam.c),closeStackWidth:previewStackWidth(1)})};
    }
    // How far the sky and scenery have scrolled for a camera height. With thousands of objects the camera shoots up at tens of thousands
    // of pixels a second (it cannot zoom out enough to stay under PAN_PX), and clouds tied to it were somewhere else in every frame: a
    // strobe. In those scenes the scenery follows the camera exactly while the ground is near, then ever more gently the higher it gets.
    // It depends only on the height, so the way back down matches the way up. Every other scene is untouched.
    let skyRush = false;
    for (let t = tZ1, last = null; t <= tHoldEnd && !skyRush; t += 0.05) {
      const y = cameraAt(t).sy0;
      if (last !== null && Math.abs(y - last) / 0.05 > SKY_RUSH_PX) skyRush = true;
      last = y;
    }
    const skyNear = stageH * 1.25;
    const skyEase = stageH * 3;   // bigger = climbs further into the open sky, but faster
    const skyShift = (px) => !skyRush || px <= skyNear ? px : skyNear + skyEase * Math.log(1 + (px - skyNear) / skyEase);
    function targetFrame(t, cam) {
      let x=cam.sx0+(cam.targetGap??bigLeftWorld)*cam.c;
      if(bigObjectOnly && t>moveBigStart && t<tEnd){
        const eOut=pullbackEase(t),zoom=1+(finaleScale-1)*eOut;
        const base=Math.max(tw*cam.c,stripMin*eOut*zoom);
        let stackWidth=fast&&R>=100?Math.max(base,Math.min(aSm*30,base*3)):base;
        if(fast&&R>=100&&eOut>0){
          const c0=cameraAt(tHoldEnd).c,cZ=cameraAt(tEnd).c;
          const ls0=tw*c0/aSm,from=ls0+Math.max(0,Math.min(30,ls0*3)-ls0);
          const to=Math.max(tw*cZ,stripMin)*finaleScale/aSm;
          stackWidth=Math.max(base,Math.exp(Math.log(from)+(Math.log(to)-Math.log(from))*eOut)*aSm);
        }
        const clearance=Math.max(28,Math.min(36,W*.075));
        const closest=cam.sx0+stackWidth/2+clearance;
        const desired=Math.max(closest,Math.min(x,W-G-Tw*cam.c));
        const amount=smootherCameraEase((t-moveBigStart)/1.25)*(1-eOut);
        // If the target is entirely off-screen, start its visible approach just outside
        // the viewport instead of spending the whole move crossing invisible space.
        const from=Math.min(x,W+24);
        x=from+(Math.min(x,desired)-from)*amount;
      }
      return { x, y: cam.sy0 - Hw * cam.c,
        width: Tw * cam.c, height: Hw * cam.c, clipLeft: 0, clipBottom: cam.sy0 };
    }

    // One source of drawing dimensions for rendering and ground-plane checks.
    function stackDrawingAt(t,cam=cameraAt(t)){
      const c=cam.c,sy0=cam.sy0,eOut=pullbackEase(t),objectZoom=1+(finaleScale-1)*eOut;
      const count = stackCount(t);
      const baseWidth = Math.max(tw * c, stripMin * eOut) * objectZoom;
      const Ls = baseWidth / aSm;
      // Keep the stack readable independently of the scenery camera. Space the
      // larger sprites from the visible tip, easing back to the full-height layout.
      const readable = fast && R >= 100;
      // Applied straight away (it only grows as the camera zooms out), so the objects settle at their
      // readable size without first shrinking and then growing back.
      const boosted = (ls) => ls + Math.max(0, Math.min(30, ls * 3) - ls);
      let pitch = readable ? boosted(Ls) : Ls;
      if (readable && eOut > 0) {
        // On the way back out, go straight from the stack's size to the final size, never dipping in between.
        const c0 = cameraAt(tHoldEnd).c, cZ = cameraAt(tEnd).c;
        const from = boosted(tw * c0 / aSm), to = Math.max(tw * cZ, stripMin) * finaleScale / aSm;
        pitch = Math.max(Ls, Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * eOut));
      }
      const stackBase = sy0 + count * (pitch - Ls);
      const stackWidth = pitch * aSm;
      return {count,baseWidth,Ls,pitch,stackBase,stackWidth};
    }
    const groundSettle=(()=>{
      if(!bigObjectOnly || !fast || R<100)return null;
      let lo=tHoldEnd,hi=tEnd;
      if(cameraAt(hi).sy0>stageH)return null;
      for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(cameraAt(mid).sy0>stageH)lo=mid;else hi=mid;}
      const finish=hi,start=Math.max(tHoldEnd,finish-.55/PLAYBACK_TIME_SCALE);
      const drawing=stackDrawingAt(start),offset=drawing.stackBase-cameraAt(start).sy0;
      // Reindex identical copies by whole pitches. Their visible positions do not jump.
      // Then settle the remaining fraction of one pitch while the foot is still off-screen.
      const phase=((offset/drawing.pitch)%1+1)%1;
      return {start,finish,phase};
    })();
    function stackBaseAt(t,cam,drawing){
      if(!groundSettle || t<groundSettle.start)return drawing.stackBase;
      const span=groundSettle.finish-groundSettle.start;
      const e=span>0?smootherCameraEase((t-groundSettle.start)/span):1;
      return cam.sy0+groundSettle.phase*drawing.pitch*(1-e);
    }

    // ---- Canvas ----
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    container.style.height = stageH + 'px';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(stageH * dpr);
    tally.style.left = G + 'px';
    tally.style.top = (floorY + 10) + 'px';
    const hasGuess = Number.isFinite(guess) && guess > 0;
    tally.style.maxWidth = hasGuess ? 'calc(50% - 20px)' : '';
    guessEl.hidden = !hasGuess;
    guessEl.style.right = G + 'px';
    guessEl.style.top = (floorY + 10) + 'px';
    guessEl.style.color = earthyFloor ? '#fff7e5' : theme.ink;
    guessLabel.style.color = earthyFloor ? '#fff7e5' : theme.muted;
    guessNumber.textContent = hasGuess
      ? guess.toLocaleString('en-US', { maximumFractionDigits: 20 })
      : '';
    nEl.style.color = theme.ink;
    uEl.style.color = earthyFloor ? '#fff7e5' : theme.muted;
    // The count and "Your guess" sit over the scene, so a big dark animal (the orca's tail) or the stack can pass behind them.
    // A soft halo in the opposite tone keeps both readable on any background.
    const tallyHalo = earthyFloor
      ? '0 0 3px rgba(24,14,4,.9), 0 0 6px rgba(24,14,4,.6), 0 1px 2px rgba(24,14,4,.8)'
      : '0 0 3px rgba(255,248,232,.98), 0 0 6px rgba(255,248,232,.85), 0 1px 1px rgba(255,248,232,.95)';
    tally.style.textShadow = guessEl.style.textShadow = tallyHalo;
    uEl.textContent = unit.plural;
    nEl.textContent = '0';

    let shown = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Animated object size comparison');
    function shadow(x, y, width, height, alpha = .28) {
      ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(2, width / 2), Math.max(1, height));
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, `rgba(52,42,32,${alpha})`); shade.addColorStop(.55, `rgba(52,42,32,${alpha * .75})`); shade.addColorStop(1, 'rgba(52,42,32,0)');
      ctx.fillStyle = shade; ctx.beginPath(); ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawLanded(sprite, x, bottom, width, height, style, age) {
      const pose = landingPose(style, age, reduceMotion);
      ctx.save(); ctx.translate(x + width / 2, bottom - height * pose.lift); ctx.rotate(pose.rock);
      ctx.drawImage(sprite, -width * (1 + pose.squash / 2) / 2, -height * (1 - pose.squash), width * (1 + pose.squash / 2), height * (1 - pose.squash));
      ctx.restore();
    }

    function dust(x, y, age, width, objectMm, stacked = false, surface = landingSurfaceFor(scenery)) {
      drawLandingEffect(ctx, {surface, x, y, age, width, objectMm, stacked, reduced: reduceMotion});
    }

    // Draws the picture of time t (in seconds). dt is how long since the last frame, used only to
    // let the count under the floor catch up smoothly; leave it out to jump straight to the right count.
    function render(t, dt) {
      t = clamp(t / PLAYBACK_TIME_SCALE, 0, tEnd);
      if (dt != null) dt /= PLAYBACK_TIME_SCALE;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, stageH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const cam = cameraAt(t);
      const c = cam.c;
      const groundScale = groundScaleFor(c, cEnd);
      const sy0 = cam.sy0;
      const eOut = pullbackEase(t);
      const objectZoom = 1 + (finaleScale - 1) * eOut;
      const sx0 = W / 2 + (cam.sx0 - W / 2) * objectZoom;
      const skyY = skyShift(sy0 - floorY);
      const climbPx = Math.max(0, skyShift(cameraAt(tHoldEnd).sy0 - floorY)); // how far the scene scrolls, so indoor walls end at the top
      // A stack too thin to see is drawn wider, but only as the final zoom out settles.
      const drawing=stackDrawingAt(t,cam);
      const {count,baseWidth,Ls,pitch,stackWidth}=drawing;
      const stackBase=stackBaseAt(t,cam,drawing);

      // Background: sky, clouds that drift down gently as the camera climbs, and the ground.
      const sky = ctx.createLinearGradient(0, 0, 0, stageH);
      skyColors.forEach((color, i) => sky.addColorStop(i / (skyColors.length - 1), color));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, stageH);
      drawSceneryLayers(ctx, kit, { width: W, height: stageH, floorY, shiftY: skyY,
        shiftX: cam.sx0 - colCenterX, dark, time: sceneryClock ?? t, reduced: reduceMotion, groundScale, anchorX: colCenterX, pass: 'background', climbPx });
      const span = stageH + 160;
      const cloudScale = clamp(Math.pow(c, 0.12), 0.7, 1);
      if (kit.config.clouds && cloudImg.complete && cloudImg.naturalWidth) {
        ctx.globalAlpha = isNight(kit.config, dark) ? cloudAlpha * .28 : cloudAlpha;
        for (const cl of CLOUDS) {
          const raw = cl.y * stageH + skyY * 0.18;
          const cy = ((raw % span) + span) % span - 80;
          const cx = cl.x * W + (cam.sx0 - colCenterX) * 0.1;
          const cw = 78 * cl.s * cloudScale;
          const ch = cw * cloudImg.naturalHeight / cloudImg.naturalWidth;
          ctx.drawImage(cloudImg, cx - cw / 2, cy - ch / 2, cw, ch);
        }
        ctx.globalAlpha = 1;
      }
      drawSceneryLayers(ctx, kit, { width: W, height: stageH, floorY, shiftY: skyY,
        shiftX: cam.sx0 - colCenterX, dark, time: sceneryClock ?? t, reduced: reduceMotion, groundScale, anchorX: colCenterX, pass: 'foreground', climbPx,
        behindFloor: { floorY: sy0, shiftY: sy0 - floorY, shiftX: colCenterX - cam.sx0, anchorX: colCenterX } });
      const sceneryFloorY = sy0;
      if (!kit.config.avenue && !kit.config.rooftop && !kit.config.coast && !kit.config.square && !kit.config.town && !kit.config.fittedFloor && !kit.config.floorBehind && sceneryFloorY < stageH) {
        const gy = Math.max(0, sceneryFloorY);
        ctx.fillStyle = groundCol;
        ctx.fillRect(0, gy, W, stageH - gy);
      }
      // Grass along the ground, behind everything that stands on it.
      if (!kit.config.avenue && !kit.config.rooftop && !kit.config.coast && !kit.config.square && !kit.config.town && !kit.config.floor && grassImg.complete && grassImg.naturalWidth) {
        const grassW = GRASS_W * groundScale;
        const gh = grassW * grassImg.naturalHeight / grassImg.naturalWidth;
        const gTop = sy0 - gh * GRASS_DIRT - 6 * groundScale;
        if (gTop < stageH && gTop + gh > 0) {
          const phase = colCenterX - cam.sx0 + colCenterX * (1 - groundScale);
          const x0 = ((phase % grassW) + grassW) % grassW - grassW;
          for (let gx = x0; gx < W; gx += grassW) ctx.drawImage(grassImg, gx, gTop, grassW + 1, gh);
        }
      }
      if (kit.config.floor && !kit.config.floorBehind) drawSceneryFloor(ctx, kit, FLOOR_DATA[kit.config.floor], {
        width: W, height: stageH, floorY: sceneryFloorY, shiftY: sy0 - floorY, shiftX: colCenterX - cam.sx0, groundScale, anchorX: colCenterX, dark, time: sceneryClock ?? t, reduced: reduceMotion,
      });

      // Separate the stack from busy scenery with a feathered local tint.
      // Draw this behind both objects and the guide, so it cannot change their colors.
      if (busyStackBackground && count > 0) {
        const visibleTop = Math.max(0, stackBase - count * pitch);
        const visibleBottom = Math.min(stageH, stackBase);
        if (visibleBottom > visibleTop) {
          const radius = clamp(stackWidth * .65 + 28, 36, 100);
          const middle = (visibleTop + visibleBottom) / 2;
          ctx.save();
          ctx.translate(sx0, middle);
          ctx.scale(radius, Math.max(radius, (visibleBottom - visibleTop) * .65 + 25));
          const tint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          tint.addColorStop(0, 'rgba(25,26,45,.32)');
          tint.addColorStop(.52, 'rgba(25,26,45,.23)');
          tint.addColorStop(1, 'rgba(25,26,45,0)');
          ctx.globalAlpha = Math.min(1, count);
          ctx.fillStyle = tint;
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        }
      }

      // The dashed line at the big object's height.
      const topLineY = sy0 - Hw * c * objectZoom;
      ctx.strokeStyle = guide;
      if (topLineY > -4 && topLineY < stageH + 4) {
        ctx.globalAlpha = clamp((t - tLeanStart) / (tLeanEnd - tLeanStart + 0.3), 0, 1);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(G, topLineY);
        ctx.lineTo(W - G, topLineY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // The big object.
      const frame = targetFrame(t, { ...cam, sx0, c: c * objectZoom });
      const bw = frame.width;
      const bh = frame.height;
      const bx = frame.x;
      const by = frame.y;
      const targetAge = t - tLeanEnd;
      if (bigLean && t < tLeanEnd) {
        // Lying down it walks, drives or glides in from the right, then rears up to stand.
        // The view starts zoomed out so the lying object fits, and settles as it stands.
        const L = bh;
        const T = bw;
        const cw = bigLean === 'cw';
        const pvx = cw ? bx : bx + bw;
        const pvy = by + bh;
        const u = clamp((t - BIG_WALK) / BIG_LEAN, 0, 1);
        const zl = Math.min(1, (W - 2 * G) / L);
        const p0 = cw ? W - G : G;
        const ang = (Math.PI / 2) * smooth(u);
        // Zoom in as it rises, but never so far that part of it leaves the screen.
        const fitMax = (W - 8) / (L * Math.cos(ang) + T * Math.sin(ang));
        const sc = Math.min(zl + (1 - zl) * smooth(u), fitMax);
        // The view slides over as it rises, kept so the whole object stays on screen.
        const want = p0 + (pvx - p0) * smooth(u);
        const reachLie = sc * L * Math.cos(ang);
        const reachUp = sc * T * Math.sin(ang);
        const px = cw
          ? Math.min(W - 4 - reachUp, Math.max(reachLie + 4, want))
          : Math.min(W - 4 - reachLie, Math.max(reachUp + 4, want));
        const restLeft = cw ? p0 - sc * L : p0;
        const d0 = (W - restLeft) / zl + 2;
        const wu = clamp(t / BIG_WALK, 0, 1);
        const ep = poseOf('big', bigKind, wu, { thick: T, dist: d0, dir: -1 });
        const d = d0 * (1 - ep.p);
        const lift = ep.lift;
        const footprint = sc * (L * Math.cos(ang) + T * Math.sin(ang));
        const shadowX = px + sc * d + (cw ? -1 : 1) * sc * (L * Math.cos(ang) - T * Math.sin(ang)) / 2;
        shadow(shadowX, pvy + 2, footprint * .8, clamp(T * sc * .06, 3, 9), .30);
        ctx.save();
        ctx.translate(px, pvy);
        ctx.scale(sc, sc);
        ctx.translate(-pvx, -pvy);
        ctx.translate(pvx + d, pvy - lift);
        ctx.rotate((cw ? 1 : -1) * ang + ep.rot);
        ctx.scale(ep.sx, ep.sy);
        ctx.drawImage(bigLying, cw ? -L : 0, -T, L, T);
        ctx.restore();
      } else {
        // Objects that already stand upright just hop in from the right.
        const hu = bigLean ? 1 : clamp(t / BIG_S, 0, 1);
        const ep = bigLean ? null : poseOf('big', bigKind, hu, { thick: bw, dist: 0, dir: -1 });
        const slide = ep ? (1 - ep.p) * (W - bigX + 30) : 0;
        const hop = ep ? ep.lift : 0;
        shadow(bx + slide + bw / 2, sy0 + 2, bw * .95, clamp(bw * .07, 3, 10), .36 / (1 + hop / 12));
        if (bx + slide < W && bx + bw > 0 && by < stageH && by + bh > 0) {
          // A really big object that has just stood up rocks a little on its feet, then settles.
          const swayA = bigSway && bigLean && targetAge > 0 && targetAge < 1.3 && !reduceMotion
            ? (bigLean === 'cw' ? -1 : 1) * 0.045 * clamp((bh - 120) / 260, 0, 1) * Math.exp(-3.2 * targetAge) * Math.sin(2 * Math.PI * 1.8 * targetAge) : 0;
          if (swayA) { ctx.save(); ctx.translate(bx + bw / 2, sy0); ctx.rotate(swayA); ctx.translate(-(bx + bw / 2), -sy0); }
          if (ep && (ep.rot || ep.sx !== 1 || ep.sy !== 1)) {
            const pcx = bx + slide + bw / 2, pcy = sy0 - hop - (spins(bigKind) ? bh / 2 : 0);
            ctx.save();
            ctx.translate(pcx, pcy); ctx.rotate(ep.rot); ctx.scale(ep.sx, ep.sy); ctx.translate(-pcx, -pcy);
            drawLanded(bigSprite, bx + slide, sy0 - hop, bw, bh, bigLanding, targetAge);
            ctx.restore();
          } else drawLanded(bigSprite, bx + slide, sy0 - hop, bw, bh, bigLanding, targetAge);
          if (swayA) ctx.restore();
        }
      }
      if (bigKind !== 'fly') dust(bx + bw / 2, sy0, t - tLeanEnd, bw, target.mm, false, bigKind === 'sail' ? 'water' : landingSurfaceFor(scenery));
      if (count >= 1) shadow(sx0, sy0 + 2, Math.max(8, baseWidth * 1.1), clamp(baseWidth * .09, 2, 6), .30);

      // Anything of the stack above the big object's height line is cut off.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Math.max(0, topLineY), W, stageH);
      ctx.clip();
      // The stack: whole objects, then the growing or cut-off one on top.
      const full = Math.floor(count + 1e-9);
      const frac = count - full;
      const iStart = Math.max(0, Math.floor((stackBase - stageH) / pitch) - 1);
      const iEnd = Math.min(full - 1, Math.ceil(stackBase / pitch));
      // A tall stack of many small things settles once it is finished: the foot stays planted and the stack bends,
      // the top swinging furthest and a little behind the middle (like a whip), dying out in about two swings.
      // Each piece is shifted sideways along that curve and tilted to follow it; the cut line above stays put.
      const sAge = t - tB1;
      const stackTall = Math.min(full, Math.ceil(stackBase / pitch)) * pitch;
      const bendOn = stackSway && !reduceMotion && R >= 6 && sAge > 0 && sAge < STACK_BEND_S && stackTall > 30;
      const bendAmp = bendOn ? clamp(stackWidth * 0.8, 2.5, 11) * Math.min(1, stackTall / 120) : 0;
      // Sideways shift (px) at height h above the foot; positive is to the right.
      const bendAt = (h) => {
        const u = clamp(h / stackTall, 0, 1);
        return bendAmp * Math.pow(u, 1.7) * Math.exp(-STACK_BEND_DAMP * sAge) * Math.sin(STACK_BEND_W * sAge - STACK_BEND_LAG * u);
      };
      const bendTilt = (h) => Math.atan2(bendAt(h + pitch * .5) - bendAt(h - pitch * .5), pitch);   // the slope of the curve there
      ctx.save();
      for (let i = iStart; i <= iEnd; i++) {
        if (i < nHop && t < starts[i] + durs[i]) continue;   // still hopping in
        const bottom = stackBase - i * pitch;
        if (bendAmp) {
          const h = (i + .5) * pitch, dx = bendAt(h), a = bendTilt(h), cy = bottom - pitch / 2;
          ctx.save(); ctx.translate(sx0 + dx, cy); ctx.rotate(a); ctx.translate(-sx0, -cy);
          drawLanded(smallSprite, sx0 - stackWidth / 2, bottom, stackWidth, pitch + .5, smallLanding, i < nHop ? t - starts[i] - durs[i] : 100);
          ctx.restore();
        } else {
          drawLanded(smallSprite, sx0 - stackWidth / 2, bottom, stackWidth, pitch + .5, smallLanding, i < nHop ? t - starts[i] - durs[i] : 100);
        }
      }
      if (frac > 1e-6) {
        const bottom = stackBase - full * pitch;
        const hv = frac * pitch;
        if (bottom > 0 && bottom - hv < stageH) {
          const dx = bendAmp ? bendAt(full * pitch + hv / 2) : 0;
          ctx.drawImage(smallSprite, 0, smallSprite.height * (1 - frac), smallSprite.width, smallSprite.height * frac,
            sx0 - stackWidth / 2 + dx, bottom - hv, stackWidth, hv);
        }
      }
      ctx.restore();
      ctx.restore();

      const wcol = baseWidth;
      // Objects hopping in.
      const dHop = sx0 + wcol / 2 + 24;
      const landed = landedAt(t);
      // The first object settles with a small effect that suits the floor; the second and third landings get a
      // burst picked for the object. Later ones (and the stream) get none, so a long stack never slows down.
      if (!reduceMotion) {
        const fxSc = clamp(Math.max(wcol, Ls) / 66, 0.9, 1.2);
        const floorKind = landingSurfaceFor(scenery);
        for (let i = 0; i < Math.min(nHop, 3); i++) {
          const age = t - starts[i] - durs[i];
          if (!(age > 0 && age < 0.9)) continue;
          if (i === 0) drawSettleEffect(ctx, { surface: floorKind === 'dust' ? 'hard' : floorKind, x: sx0, y: sy0 - 2, age, sc: fxSc * 1.4 });
          else drawStackEffect(ctx, { kind: landingEffectFor(unit, smKind), x: sx0, y: sy0 - i * Ls - 3, age, sc: fxSc });
        }
      }
      for (let i = landed; i < nHop && starts[i] <= t; i++) {
        if (t >= starts[i] + durs[i]) continue;
        if (i === 0 && smLean) {
          const local = t - starts[0];
          const cw = smLean === 'cw';
          const pvx = cw ? sx0 - wcol / 2 : sx0 + wcol / 2;
          const wu = clamp(local / SM_WALK, 0, 1);
          const u = clamp((local - SM_WALK) / SM_LEAN, 0, 1);
          const d0 = -(cw ? pvx : pvx + Ls) - 2;
          const ep = poseOf('small', smKind, wu, { thick: wcol, dist: Math.abs(d0), dir: 1 });
          const d = d0 * (1 - ep.p);
          const lift = ep.lift;
          // One that lies to the right of its pivot would sprawl over the big object: slide it
          // left just enough to stay clear (never off the stage), easing back as it stands.
          let off = 0;
          if (!cw) {
            const reach = Ls * Math.cos((Math.PI / 2) * smooth(u));
            off = Math.max(4 - pvx, Math.min(0, bx - 4 - (pvx + reach)));
          }
          // The shadow follows the footprint: under the whole lying body on the way in, then easing across to the
          // column as it swings upright (no jump when the turn starts).
          {
            const a = (Math.PI / 2) * smooth(u), ext = Ls * Math.cos(a), th = wcol * Math.sin(a);
            const cx = pvx + d + off + (cw ? (th - ext) / 2 : (ext - th) / 2);
            shadow(cx, sy0 + 2, (ext + th) * (1 + 0.2 * smooth(u)), clamp(wcol * .09, 2, 6), .30 / (1 + lift / 12));
          }
          ctx.save();
          ctx.translate(pvx + d + off, sy0 - lift);
          ctx.rotate((cw ? 1 : -1) * (Math.PI / 2) * smooth(u) + ep.rot);
          ctx.scale(ep.sx, ep.sy);
          ctx.drawImage(smLying, cw ? -Ls : 0, -wcol, Ls, wcol);
          ctx.restore();
          continue;
        }
        const h = hopAt((t - starts[i]) / durs[i]);
        // An upright first arrival still honors its selected walking/flying style.
        // Later copies keep the established stacking hops and landing times.
        let ep = null;
        if (i === 0 && !smLean && smKind !== 'slide') {
          ep = poseOf('small', smKind, clamp((t - starts[i]) / durs[i], 0, 1), { thick: wcol, dist: dHop, dir: 1 });
          h.y = -ep.lift;
          if (!['walk', 'drive', 'fly', 'sail'].includes(smKind)) { h.x = 1 - ep.p; h.sx = ep.sx; h.sy = ep.sy; }
        }
        let bottom = stackBase - i * pitch;   // the same spot and size it will have on the stack
        let px = sx0 - dHop * h.x, shadowY = bottom + 1, shadowLift = Math.abs(h.y);
        // While the ground is on screen the second to fourth objects come in along it in their own style,
        // wait beside the stack, then jump up to their place on it.
        // One that turns to stand (smLean) comes in right side up, then turns smoothly through the whole hop.
        let turnDraw = null;
        // Later hops fly in at stack height and turn as they come, finishing as they land.
        if (i >= GROUND_N || (i >= 1 && !(sy0 < stageH - 4)) ) {
          if (flatHops && i >= GROUND_N) { h.y *= Math.max(0.3, 1 - 0.05 * (i - GROUND_N + 1)); shadowLift = Math.abs(h.y); }
          if (rotateInJump && smLean && smLying && !reduceMotion) {
            const u = smooth(clamp(1 - h.x, 0, 1));
            turnDraw = { u, half: wcol / 2 + (Ls / 2 - wcol / 2) * u };
          }
        }
        if (i >= 1 && i < GROUND_N && sy0 < stageH - 4 && !reduceMotion) {
          const f = clamp((t - starts[i]) / durs[i], 0, 1), fa = approachOf(i) / durs[i];
          const lieTurn = rotateInJump && smLean && smLying;
          const standX = lieTurn ? Ls / 2 + wcol / 2 + 6 : wcol * 0.95;
          shadowY = sy0 + 1;
          if (f < fa) {
            ep = entryPose(smKind, f / fa, { thick: wcol, dist: dHop, dir: 1 });
            px = sx0 - standX - (Math.max(dHop, standX + 20) - standX) * (1 - ep.p);
            bottom = sy0; h.y = -ep.lift; h.sx = ep.sx; h.sy = ep.sy;
            if (lieTurn) turnDraw = { u: 0, half: wcol / 2 };
          } else {
            ep = null;
            const fj = (f - fa) / (1 - fa);
            // A short crouch (squash down) before the leap, then a little stretch as it takes off.
            const CR = crouchJump ? 0.2 : 0;
            const f2 = CR ? clamp((fj - CR) / (1 - CR), 0, 1) : fj;
            const rise = i * Ls, arc = Math.max(Ls * 0.55, 14);
            px = sx0 - standX * (1 - f2 * f2 * (3 - 2 * f2));
            bottom = sy0; h.y = -rise * smooth(f2) - arc * Math.sin(Math.PI * f2);
            h.sx = 1; h.sy = 1;
            if (CR && fj < CR) { const q = smooth(fj / CR); h.sy = 1 - 0.16 * q; h.sx = 1 + 0.08 * q; }
            else if (CR && f2 < 0.15) { const q = 1 - f2 / 0.15; h.sy = 1 + 0.07 * q; h.sx = 1 - 0.035 * q; }
            if (lieTurn) turnDraw = { u: smooth(f2), half: wcol / 2 + (Ls / 2 - wcol / 2) * smooth(f2) };
          }
          shadowLift = Math.abs(h.y);
        }
        shadow(px, shadowY, (turnDraw ? Ls + (wcol - Ls) * turnDraw.u : wcol) * .85, clamp(wcol * .07, 2, 5), .24 / (1 + shadowLift / 10));
        if (turnDraw) {
          // Drawn about its middle: the lying picture turns a quarter turn the way it will stand.
          ctx.save();
          ctx.translate(px, bottom + h.y - turnDraw.half * h.sy);
          if (ep && ep.rot) ctx.rotate(ep.rot);
          ctx.rotate((smLean === 'cw' ? 1 : -1) * (Math.PI / 2) * turnDraw.u);
          ctx.scale(h.sx, h.sy);
          ctx.drawImage(smLying, -Ls / 2, -wcol / 2, Ls, wcol);
          ctx.restore();
          continue;
        }
        ctx.save();
        ctx.translate(px, bottom + h.y);
        if (ep && ep.rot) { const cy = spins(smKind) ? -Ls / 2 : 0; ctx.translate(0, cy); ctx.rotate(ep.rot); ctx.translate(0, -cy); }
        ctx.scale(h.sx, h.sy);
        const hw = Math.max(wcol, stackWidth), hh = Math.max(Ls, pitch);
        ctx.drawImage(smallSprite, -hw / 2, -hh, hw, hh);
        ctx.restore();
      }

      const description = t >= tEnd ? `${formatTally(R, R)} ${unit.plural} match ${target.name}.` : 'Animated object size comparison';
      if (canvas.getAttribute('aria-label') !== description) canvas.setAttribute('aria-label', description);
      // The running count under the floor.
      if (t >= tB0 || !(dt > 0 && dt < 0.25)) {
        shown = count;
      } else {
        shown += (count - shown) * (1 - Math.exp(-dt / 0.08));
        if (Math.abs(count - shown) < 0.02) shown = count;
      }
      nEl.textContent = formatTally(shown, R);
      nEl.style.color = t >= tEnd ? (earthyFloor ? '#fff2a9' : theme.warm) : (earthyFloor ? '#fff7e5' : theme.ink);
    }

    return {
      unit, target, R, fast, stageH, width: W, scenery,
      entryMeasure,
      getFraming(seconds) { const t = clamp(seconds / PLAYBACK_TIME_SCALE, 0, tEnd), cam = cameraAt(t);
        const zoom = 1 + (finaleScale - 1) * pullbackEase(t);
        const stackX = W / 2 + (cam.sx0 - W / 2) * zoom;
        return { ...targetFrame(t, { ...cam, sx0: stackX, c: cam.c * zoom }), stackX, floorY: cam.sy0, skyY: skyShift(cam.sy0 - floorY), groundScale: groundScaleFor(cam.c, cEnd) }; },
      getStackLayout(seconds){const t=clamp(seconds/PLAYBACK_TIME_SCALE,0,tEnd),cam=cameraAt(t),drawing=stackDrawingAt(t,cam);
        return {baseY:stackBaseAt(t,cam,drawing),groundY:cam.sy0,pitch:drawing.pitch,
          settlesBefore:groundSettle?groundSettle.finish*PLAYBACK_TIME_SCALE:null};},
      cameraMotion: bigObjectOnly ? 'big-object-only' : cameraLed ? 'camera-led' : 'current',
      cameraPhases: cameraLed ? { moveInStart: tZ0*PLAYBACK_TIME_SCALE, moveInEnd: tZ1*PLAYBACK_TIME_SCALE,
        firstArrival: starts[0]*PLAYBACK_TIME_SCALE, firstLanding: (starts[0]+durs[0])*PLAYBACK_TIME_SCALE,
        pullbackStart: tHoldEnd*PLAYBACK_TIME_SCALE } : bigObjectOnly ? {
          moveInStart:tZ0*PLAYBACK_TIME_SCALE,moveInEnd:tZ1*PLAYBACK_TIME_SCALE,
          moveBigStart:moveBigStart*PLAYBACK_TIME_SCALE,pullbackStart:tHoldEnd*PLAYBACK_TIME_SCALE } : undefined,
      duration: tEnd * PLAYBACK_TIME_SCALE,
      cues: cues.map(cue => ({ ...cue, t: cue.t * PLAYBACK_TIME_SCALE })),
      render,
      renderEnd() { render(tEnd * PLAYBACK_TIME_SCALE); },
      getShown: () => shown,
    };
  }

  // ---- Compare mode (Which Is Bigger): no stacking ----
  // The object the player picked drops in from the top and stands on the ground, close up. Then the
  // camera zooms out while the other object hops in from the left (if it is the smaller one) or from
  // the right (if it is the bigger one), so the final picture is always small on the left, big on the right.
  // The same scene protocol as prepare(): the result plays with start().
  const CMP_DROP = 0.7;      // seconds for the picked object to fall in
  const CMP_HOLD = 0.45;     // pause on it before the camera moves
  const CMP_ZOOM = 2.2;      // seconds for the zoom out
  const CMP_END = 0.5;       // pause on the finished picture
  const CMP_MIN_VIS = 10;    // the smaller object is never drawn thinner than this in the final view
  async function prepareCompare(firstIn, secondIn, sizing = {}) {
    guessEl.hidden = true;
    const big = firstIn.mm >= secondIn.mm ? firstIn : secondIn;
    const [kit] = await Promise.all([loadScenery(big, sceneryBase + 'scenery/'), loadPicture(firstIn), loadPicture(secondIn), originalSceneryReady]);
    return buildCompareScene(firstIn, secondIn, sizing.hMax || H_MAX, sizing.minStageH || 0, kit);
  }

  function buildCompareScene(first, second, hMax, minStageH, kit) {
    const entryMeasure = {};   // the size and distance the second object's walk-in was last drawn with (the page times its arrival sound to it)
    const poseOf = (who, kind, u, o) => { entryMeasure[who] = { thick: o.thick, dist: o.dist }; return entryPose(kind, u, o); };
    const firstIsBig = first.mm >= second.mm;
    const big = firstIsBig ? first : second, small = firstIsBig ? second : first;
    const r = Math.min(1, small.mm / big.mm);
    const aBig = aspectFor(big, !flipFacing), aSm = aspectFor(small, flipFacing);
    const bigSprite = spriteFor(big, !flipFacing), smallSprite = spriteFor(small, flipFacing);
    const bigLanding = landingStyleFor(big), smallLanding = landingStyleFor(small);
    const bigKind = motionFor(big, !flipFacing, firstIsBig ? false : leanFor(big, !flipFacing)),
      smKind = motionFor(small, flipFacing, firstIsBig ? leanFor(small, flipFacing) : false);
    const dark = !!theme.dark, scenery = kit.id;
    const night = isNight(kit.config, dark), earthyFloor = scenery === 'forest' || scenery === 'farm' || night || !!kit.config.lightTally;
    const skyColors = night ? (kit.config.nightSky || kit.config.sky) : (!dark && kit.config.sky) ? kit.config.sky : [theme.skyTop, theme.skyBottom];
    const groundCol = night ? '#51576b' : kit.config.floor && !dark ? FLOOR_DATA[kit.config.floor].color : theme.ground;
    const { cloudAlpha } = theme;
    const W = container.clientWidth || 360;

    // Final picture: small on the left, big on the right, side by side, centred. The big one is a
    // little shorter than the close-up so the zoom out is visible.
    // The smaller one is never drawn thinner than the stack animation's thin-stack strip (9-18 px wide), so a
    // grain of rice beside a tower stays a visible speck instead of vanishing. It stays clearly under the big one.
    const minWide = clamp(STRIP_LEN * aSm, STRIP_W_MIN, STRIP_W);
    const smallH = (Hb) => Math.min(Hb * 0.9, Math.max(CMP_MIN_VIS, minWide / aSm, Hb * r));
    // Picked the bigger one: no zoom, the camera just slides left to make room, so it can stand a bit taller.
    // Picked the smaller one: the camera zooms out to take in the bigger one arriving from the right.
    const hCap = firstIsBig ? hMax * 0.92 : hMax * 0.8;
    let H = hCap;
    for (let k = 0; k < 3; k++) {
      const hS = smallH(H);
      H = Math.min(hCap, (W - 2 * G - GAP) / (aBig + aSm * (hS / H)));
    }
    const hS = smallH(H);
    const wB = H * aBig, wS = hS * aSm;
    const pairW = wS + GAP + wB;
    const xS0 = (W - pairW) / 2, xB0 = xS0 + wS + GAP;
    const fin = {
      big: { w: wB, h: H, cx: xB0 + wB / 2 },
      small: { w: wS, h: hS, cx: xS0 + wS / 2 },
    };
    const F = firstIsBig ? fin.big : fin.small, S = firstIsBig ? fin.small : fin.big;
    const fSprite = firstIsBig ? bigSprite : smallSprite, sSprite = firstIsBig ? smallSprite : bigSprite;
    const fLanding = firstIsBig ? bigLanding : smallLanding, sLanding = firstIsBig ? smallLanding : bigLanding;
    const sKind = firstIsBig ? smKind : bigKind;
    // An arriving object saved as lying down comes in on its side (walking, flying or rolling as saved), then swings up to stand.
    const sLean = firstIsBig ? leanFor(small, flipFacing) : leanFor(big, !flipFacing);
    const sLying = sLean ? lyingSprite(firstIsBig ? small : big, firstIsBig ? flipFacing : !flipFacing, sLean) : null;
    const fObj = first, sObj = second;
    const secondOnRight = !firstIsBig;   // the bigger one always arrives from the right

    // Close-up: the picked object fills the stage; s0 is how much bigger than its final size it is drawn.
    const closeH = Math.min(hMax, (W - 2 * G) / (F.w / F.h));   // the picked object fills the stage, even when it is the small one
    const closeW = closeH * (F.w / F.h);
    const s0 = firstIsBig ? 1 : Math.max(1, Math.min(closeH / F.h, (W - 2 * G) / F.w));
    void closeW;

    const padTop = PAD_TOP + Math.max(0, (minStageH || 0) - (PAD_TOP + hMax + PAD_BOTTOM));
    const stageH = padTop + hMax + PAD_BOTTOM;
    const floorY = padTop + hMax;

    const tDrop = CMP_DROP, tZ0 = CMP_DROP + CMP_HOLD, tZ1 = tZ0 + CMP_ZOOM;
    const tE0 = tZ0 + 0.1, tE1 = tZ1 - 0.1;    // the second object's hop lasts through the zoom
    const tEnd = tZ1 + CMP_END;

    const cues = [
      { t: 0.05, name: 'swipe', vol: 0.5, rate: 1 },
      { t: tDrop, name: 'tap', vol: 0.6, rate: 0.8 },
      { t: tZ0, name: 'swipe', vol: 0.35, rate: 1.25 },
      ...(sKind !== 'slide' ? [{ t: tE0, name: 'entry', vol: 0.4, rate: 1, kind: sKind, who: 'second', mm: second.mm, dur: (sLean ? 0.68 : 1) * (tE1 - tE0) * PLAYBACK_TIME_SCALE }] : []),
      { t: tE1, name: 'tap', vol: 0.5, rate: 1 },
      { t: tEnd, name: 'reveal', vol: 0.5, rate: 1 },
    ];

    // Camera: s is how much bigger than the final view things are drawn; cx is the point (in final-view
    // pixels) at the middle of the screen.
    const cameraAt = (t) => {
      const u = smooth(clamp((t - tZ0) / CMP_ZOOM, 0, 1));
      return { s: Math.exp(Math.log(s0) * (1 - u)), cx: F.cx + (W / 2 - F.cx) * u, u };
    };
    const screenX = (worldCx, cam) => W / 2 + (worldCx - cam.cx) * cam.s;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    container.style.height = stageH + 'px';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(stageH * dpr);
    nEl.textContent = ''; uEl.textContent = '';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Animated size comparison of ' + first.name + ' and ' + second.name);

    function shadow(x, y, width, height, alpha = .28) {
      ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(2, width / 2), Math.max(1, height));
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, `rgba(52,42,32,${alpha})`); shade.addColorStop(.55, `rgba(52,42,32,${alpha * .75})`); shade.addColorStop(1, 'rgba(52,42,32,0)');
      ctx.fillStyle = shade; ctx.beginPath(); ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawLanded(sprite, x, bottom, width, height, style, age) {
      const pose = landingPose(style, age, reduceMotion);
      ctx.save(); ctx.translate(x + width / 2, bottom - height * pose.lift); ctx.rotate(pose.rock);
      ctx.drawImage(sprite, -width * (1 + pose.squash / 2) / 2, -height * (1 - pose.squash), width * (1 + pose.squash / 2), height * (1 - pose.squash));
      ctx.restore();
    }
    function dust(x, y, age, width, objectMm) {
      drawLandingEffect(ctx, {surface: landingSurfaceFor(scenery), x, y, age, width, objectMm, reduced: reduceMotion});
    }

    function render(t) {
      t = clamp(t / PLAYBACK_TIME_SCALE, 0, tEnd);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, stageH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const cam = cameraAt(t);
      const groundScale = groundScaleFor(cam.s, 1);

      // Background: sky, clouds, scenery and the ground, drawn like the stacking view.
      const sky = ctx.createLinearGradient(0, 0, 0, stageH);
      skyColors.forEach((color, i) => sky.addColorStop(i / (skyColors.length - 1), color));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, stageH);
      const pan = (cam.cx - W / 2) * cam.s;
      drawSceneryLayers(ctx, kit, { width: W, height: stageH, floorY, shiftY: 0, shiftX: -pan * 0.3,
        dark, time: sceneryClock ?? t, reduced: reduceMotion, groundScale, anchorX: W / 2, pass: 'background' });
      if (kit.config.clouds && cloudImg.complete && cloudImg.naturalWidth) {
        ctx.globalAlpha = isNight(kit.config, dark) ? cloudAlpha * .28 : cloudAlpha;
        const span = stageH + 160;
        for (const cl of CLOUDS) {
          const cy = ((cl.y * stageH % span) + span) % span - 80;
          const cw = 78 * cl.s * clamp(Math.pow(cam.s, 0.12), 0.7, 1);
          const ch = cw * cloudImg.naturalHeight / cloudImg.naturalWidth;
          ctx.drawImage(cloudImg, cl.x * W - pan * 0.05 - cw / 2, cy - ch / 2, cw, ch);
        }
        ctx.globalAlpha = 1;
      }
      drawSceneryLayers(ctx, kit, { width: W, height: stageH, floorY, shiftY: 0, shiftX: -pan * 0.3,
        dark, time: sceneryClock ?? t, reduced: reduceMotion, groundScale, anchorX: W / 2, pass: 'foreground',
        behindFloor: { floorY, shiftX: pan, anchorX: W / 2 } });
      if (!kit.config.avenue && !kit.config.rooftop && !kit.config.coast && !kit.config.square && !kit.config.town && !kit.config.fittedFloor && !kit.config.floorBehind) {
        ctx.fillStyle = groundCol;
        ctx.fillRect(0, floorY, W, stageH - floorY);
      }
      if (!kit.config.avenue && !kit.config.rooftop && !kit.config.coast && !kit.config.square && !kit.config.town && !kit.config.floor && grassImg.complete && grassImg.naturalWidth) {
        const grassW = GRASS_W * groundScale;
        const gh = grassW * grassImg.naturalHeight / grassImg.naturalWidth;
        const gTop = floorY - gh * GRASS_DIRT - 6 * groundScale;
        const phase = -pan;
        const x0 = ((phase % grassW) + grassW) % grassW - grassW;
        for (let gx = x0; gx < W; gx += grassW) ctx.drawImage(grassImg, gx, gTop, grassW + 1, gh);
      }
      if (kit.config.floor && !kit.config.floorBehind) drawSceneryFloor(ctx, kit, FLOOR_DATA[kit.config.floor], {
        width: W, height: stageH, floorY, shiftX: pan, groundScale, anchorX: W / 2, dark, time: sceneryClock ?? t, reduced: reduceMotion,
      });

      // The second object (behind the first in draw order only when it is the bigger one, so it never hides the pick).
      const drawSecond = () => {
        if (t < tE0) return;
        const f = clamp((t - tE0) / (tE1 - tE0), 0, 1);
        const w = S.w * cam.s, h = S.h * cam.s;
        const finalSx = screenX(S.cx, cam);
        const sx0 = screenX(S.cx, cameraAt(tE0));
        const dist = Math.max(40, secondOnRight ? (W - sx0) + w / 2 + 24 : sx0 + w / 2 + 24);
        if (sLean && f < 1) {
          // Lying down: travel in, then rotate a quarter turn about the foot on the floor (same moves as the stack).
          const L = h, T = w, cw = sLean === 'cw', dir = secondOnRight ? 1 : -1;
          const pvx0 = cw ? finalSx - w / 2 : finalSx + w / 2;
          const wu = clamp(f / 0.68, 0, 1), u = clamp((f - 0.68) / 0.32, 0, 1), ang = (Math.PI / 2) * smooth(u);
          const reach = L * Math.cos(ang);
          // Keep it from sprawling over the picked object (or off the stage) while it rises.
          const pickedL = screenX(F.cx, cam) - F.w * cam.s / 2, pickedR = screenX(F.cx, cam) + F.w * cam.s / 2;
          let off = 0;
          if (secondOnRight) off = cw ? Math.max(0, pickedR + 4 - (pvx0 - reach)) : Math.min(0, W - 4 - (pvx0 + reach));
          else off = cw ? Math.max(0, 4 - (pvx0 - reach)) : Math.min(0, pickedL - 4 - (pvx0 + reach));
          const ep = poseOf('second', sKind, wu, { thick: T, dist, dir: -dir });
          const d = dir * (dist + L) * (1 - ep.p);
          const lift = ep.lift;
          const pvx = pvx0 + off + d;
          const sCx = pvx + (cw ? -1 : 1) * (L / 2) * Math.cos(ang) + (cw ? 1 : -1) * (T / 2) * Math.sin(ang);
          shadow(sCx, floorY + 1, L * Math.cos(ang) * .85 + T * Math.sin(ang), clamp(T * .07, 2, 8), .26 / (1 + lift / 10));
          ctx.save();
          ctx.translate(pvx, floorY - lift);
          ctx.rotate((cw ? 1 : -1) * ang + ep.rot);
          ctx.scale(ep.sx, ep.sy);
          ctx.drawImage(sLying, cw ? -L : 0, -T, L, T);
          ctx.restore();
          return;
        }
        const hop = hopAt(f);
        let lift = -hop.y, rot = 0, hsx = hop.sx, hsy = hop.sy, hx = hop.x;
        if (sKind !== 'slide') {
          const ep = poseOf('second', sKind, f, { thick: w, dist, dir: secondOnRight ? -1 : 1 });
          lift = ep.lift; rot = ep.rot; hsx = ep.sx; hsy = ep.sy;
          if (!['walk', 'drive', 'fly', 'sail'].includes(sKind)) hx = 1 - ep.p;
        }
        const offset = (secondOnRight ? 1 : -1) * dist * hx;
        const cxNow = finalSx + offset;
        if (f < 1) {
          shadow(cxNow, floorY + 1, w * .85, clamp(w * .07, 2, 8), .26 / (1 + Math.abs(lift) / 10));
          ctx.save();
          ctx.translate(cxNow, floorY - lift);
          if (rot) { const cy = spins(sKind) ? -h / 2 : 0; ctx.translate(0, cy); ctx.rotate(rot); ctx.translate(0, -cy); }
          ctx.scale(hsx, hsy);
          ctx.drawImage(sSprite, -w / 2, -h, w, h);
          ctx.restore();
        } else {
          shadow(finalSx, floorY + 1, w * .95, clamp(w * .07, 3, 10), .3);
          drawLanded(sSprite, finalSx - w / 2, floorY, w, h, sLanding, t - tE1);
          dust(finalSx, floorY, t - tE1, w, sObj.mm);
        }
      };
      // The picked object: falls from above, then stands.
      const drawFirst = () => {
        const w = F.w * cam.s, h = F.h * cam.s;
        const sx = screenX(F.cx, cam);
        if (t < tDrop) {
          const p = t / tDrop;
          const fall = (1 - p * p) * (floorY + h + 20);
          shadow(sx, floorY + 1, w * (.4 + .55 * p), clamp(w * .07, 3, 10), .12 + .24 * p);
          ctx.drawImage(fSprite, sx - w / 2, floorY - h - fall, w, h);
        } else {
          shadow(sx, floorY + 1, w * .95, clamp(w * .07, 3, 10), .36);
          drawLanded(fSprite, sx - w / 2, floorY, w, h, fLanding, t - tDrop);
          dust(sx, floorY, t - tDrop, w, fObj.mm);
        }
      };
      drawFirst();
      drawSecond();

      const description = t >= tEnd ? `${big.name} is bigger than ${small.name}.` : 'Animated size comparison';
      if (canvas.getAttribute('aria-label') !== description) canvas.setAttribute('aria-label', description);
    }

    return {
      first, second, big, small, ratio: 1 / r, stageH, width: W, scenery, entryMeasure,
      ends: { small: {...fin.small, y:floorY-hS, sprite:smallSprite}, big: {...fin.big, y:floorY-H, sprite:bigSprite}, width:W, height:stageH },
      duration: tEnd * PLAYBACK_TIME_SCALE,
      cues: cues.map(cue => ({ ...cue, t: cue.t * PLAYBACK_TIME_SCALE })),
      impactAt: tDrop * PLAYBACK_TIME_SCALE,   // the moment the picked object slams down
      render,
      renderEnd() { render(tEnd * PLAYBACK_TIME_SCALE); },
      getShown: () => 0,
    };
  }

  // Plays a prepared scene against a clock. startAt is when it began, on the clock that `now`
  // reads (performance.now() by default), so a player who arrives late starts partway through.
  function start(scene, opts = {}) {
    stop();
    const my = ++runId;
    const now = opts.now || (() => performance.now());
    const startAt = opts.startAt != null ? opts.startAt : now();
    const done = () => { if (!destroyed && my === runId && opts.onDone) opts.onDone(); };
    if (reduceMotion) {
      scene.render(scene.duration);
      done();
      return;
    }
    let last = now();
    const clock0 = last;
    const cues = scene.cues || [];
    let cueAt = 0, doneCalled = false;
    function frame() {
      if (destroyed || my !== runId) return;
      const clockNow = now();
      const t = Math.min(scene.duration, (clockNow - startAt) / 1000);
      const dt = Math.max(0, (clockNow - last) / 1000);
      last = clockNow;
      sceneryClock = (clockNow - clock0) / 1000;
      scene.render(t, dt);
      if (opts.onFrame) opts.onFrame(t, scene.getShown());
      // Sound cues: each fires once as the clock passes it. Ones that are already well behind
      // (a late joiner, a throttled tab) are skipped rather than played in a burst.
      while (cueAt < cues.length && cues[cueAt].t <= t) {
        const c = cues[cueAt++];
        const m = c.who && scene.entryMeasure && scene.entryMeasure[c.who];
        if (opts.onCue && t - c.t < 0.3) opts.onCue(m ? { ...c, thick: m.thick, dist: m.dist, late: t - c.t } : c);
      }
      if (t < scene.duration) raf = requestAnimationFrame(frame);
      else {
        if (!doneCalled) { doneCalled = true; done(); }
        // Hold on the final picture, but keep the scenery moving.
        if (!destroyed && my === runId && canvas.isConnected) raf = requestAnimationFrame(frame);
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    runId++;
    sceneryClock = null;
    cancelAnimationFrame(raf);
  }

  function destroy() {
    destroyed = true;
    stop();
    canvas.remove();
    tally.remove();
    guessEl.remove();
  }

  // Loads the pictures ahead of time (no stage needed), so the animation can start the moment it is wanted.
  function preload(a, b) { return Promise.all([loadPicture(a), loadPicture(b)]); }

  return { prepare, prepareCompare, preload, start, stop, destroy, canvas };
}
