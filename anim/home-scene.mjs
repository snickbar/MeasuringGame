import {installKingdom} from './home-kingdom.mjs';
import {refinedHomeLayout} from './home-refinement-layout.mjs';
import {installPaintedBirds} from './home-painted-birds.mjs';
import {installHoliday} from './home-holiday.mjs';
import {installKitchen} from './home-kitchen.mjs';
// Living Home scenes: when a scene has its separate artwork (anim/home-art/) the flat Home picture is swapped for a stage
// built from a clean background plate, the two foreground subjects (which sway / breathe) and critters that wander across.
// Decode the complete scene offscreen and swap it in once. Never paint the differently composed flat picture first.
import { HOME_ART, HOME_ART_REF } from "./home-art-layout.mjs";
import { HOME_RIG } from "./home-art-rig.mjs";
import {makeHomeFlight,FRAMED_HOME_BIRDS,makeDetailedHomeDragon,DETAILED_HOME_DRAGON} from './home-flight.mjs';
import { decorateNewHomeBackground, makeHomeFairy } from './home-new-scenes.mjs';
import { HOME_MOTION, HOME_EXTRA_ART, homeRigMotion, decorateHomeProps, decorateHomeHero, decorateHomePart, installHomeInteractions } from "./home-motion.mjs";
import { decorateHomeIdle } from './home-idle.mjs';
import { KITCHEN_TOOL_CROPS } from './home-idle-art.mjs';
import { decorateHomeStories } from './home-stories.mjs';
import { installWatermelonPush } from './home-watermelon.mjs';
import { installBackyardBugs } from './home-backyard.mjs';
import { installTownHome } from './home-town.mjs';
import { installDogPark } from './home-dog-park.mjs';
import { installLaunchSite } from './home-launch-site.mjs';
import { installPlayroom } from './home-playroom.mjs';
import {installBeachOysters} from './home-beach-oysters.mjs';
import {installBeachVisitors} from './home-beach-visitors.mjs';
import { installGarden } from './home-garden.mjs';
import { installSafari } from './home-safari.mjs';
import { installReef } from './home-reef.mjs';
import { installPicnic } from './home-picnic.mjs';
import { installArctic } from './home-arctic.mjs';
import { installUnicorn } from './home-unicorn.mjs';
import { installWestern } from './home-western.mjs';
import { installSpace } from './home-space.mjs';
import { installLighthouse } from './home-lighthouse.mjs';
const BASE = "anim/home-art/";
const CUSTOM_HOME_SIZE = { width: 900, height: 1950 };
const CUSTOM_HOME = {
  "cat-room": () => import("./home-cat-room.mjs"),
  jungle: () => import("./home-jungle.mjs"),
  gadgets: () => import("./home-gadgets.mjs"),
  retro: () => import("./home-retro.mjs"),
  wild: () => import("./home-wild.mjs"),
  "birds-bugs": () => import("./home-birds-bugs.mjs"),
  bedroom: () => import("./home-bedroom.mjs"),
};
// Scenes switched on so far (reviewed one at a time) and how each one's layers and critters move.
// critters: row (% of picture height), size (visible width, % of picture width), secs per crossing, start delay, dir (1 = left to right,
// -1 = right to left), kind (glide / flutter) and faces (1 if the artwork looks right, -1 if it looks left) so it is mirrored to face where it flies.
const CONFIG = {
  'make-believe': {shadow:[[245,1156,280,22,.22],[515,1159,235,20,.22]],critters:[{row:43,size:11,secs:31,delay:5,dir:-1,kind:'flutter',faces:1,behind:true}]},
  'holiday-mix': {shadow:[[235,1157,320,24,.18],[505,1159,185,20,.18]],critters:[{row:0,size:12,secs:24,delay:7,dir:1,kind:'giftGhost',faces:-1,behind:true}]},
  corgi: { hero: "breathe", hero2: "sway", shadow: [[235, 1122, 270, 34, .3], [455, 1130, 150, 28, .3]], critters: [{ row: 36, size: 13, secs: 30, delay: 5, dir: 1, kind: "flutter", faces: 1 }, { row: 6, size: 7, secs: 22, delay: 9, dir: 1, kind: "fall", faces: 1 }] },
  games: { hero: "sway", hero2: "breathe", shadow: [[238, 1200, 150, 26, .28], [446, 1218, 130, 24, .3]], critters: [{ row: 31, size: 15, secs: 27, delay: 4, dir: 1, kind: "glide", faces: 1 }, { row: 69, size: 12, secs: 38, delay: 10, dir: -1, kind: "scuttle", faces: 1 }] },
  sunflower: { hero: "sway", hero2: "breathe",   shadow: [[200, 1222, 150, 30, .3], [458, 1236, 120, 24, .3]], critters: [{ row: 31, size: 12, secs: 28, delay: 5, dir: 1, kind: "glide", faces: -1 }, { row: 52, size: 14, secs: 36, delay: 14, dir: -1, kind: "flutter", faces: 1 }] },
  snacks: { hero: "sway", hero2: "breathe", shadow: [[245, 1168, 120, 22, .3], [492, 1178, 90, 20, .3]], critters: [{ row: 30, size: 14, secs: 28, delay: 4, dir: 1, kind: "flutter", faces: 1 }, { row: 71, size: 11, secs: 36, delay: 10, dir: -1, kind: "scuttle", faces: -1 }] },
  town: { hero: "sway", hero2: "breathe", shadow: [[232, 1040, 150, 24, .3], [470, 1040, 90, 18, .3]], critters: [{ row: 69, size: 12, secs: 36, delay: 6, dir: 1, kind: "scuttle", faces: 1, behind: false, wings: [{ cls: "hs-leg", wt: .3, deg: 16, delay: 0, pivot: [673, 886], poly: [[488, 883], [733, 883], [733, 1081], [488, 1081]] }, { cls: "hs-leg", wt: .3, deg: 16, delay: -.3, pivot: [898, 931], poly: [[823, 928], [1098, 928], [1098, 1081], [823, 1081]] }] }, { row: 40, size: 14, secs: 30, delay: 12, dir: -1, kind: "flutter", faces: 1 }] },
  house: { hero: "sway", hero2: "breathe", shadow: [[190, 1285, 330, 30, .28], [470, 1348, 150, 26, .3]], critters: [{ row: 58.5, size: 12, secs: 20, delay: 1, dir: -1, kind: "counter", faces: 1, behind: true }] },
  wheels: { hero: "sway", hero2: "breathe", shadow: [[258, 1198, 280, 30, .3], [455, 1210, 130, 24, .3]], critters: [{ row: 34, size: 16, secs: 60, delay: 4, dir: 1, kind: "glide", faces: 1, behind: true }, { row: 36, size: 14, secs: 34, delay: 14, dir: 1, kind: "swoop", faces: 1, behind: true }] },
  lighthouse: { hero: "sway", hero2: "breathe", shadow: [[190, 1120, 300, 34, .3], [442, 1122, 120, 22, .3]], critters: [{ row: 28, size: 14, secs: 34, delay: 4, dir: 1, kind: "glide", faces: 1, behind: true }, { row: 64, size: 12, secs: 50, delay: 12, dir: -1, kind: "glide", faces: 1, behind: true }] },
  underwater: { hero: "breathe", hero2: "sway", shadow: [[250, 1160, 330, 26, .25], [520, 1168, 150, 22, .25]], critters: [{ row: 30, size: 14, secs: 34, delay: 4, dir: 1, kind: "glide", faces: 1 }, { row: 64, size: 12, secs: 44, delay: 6, dir: -1, kind: "rise", faces: 1 }] },
  "toy-box": { hero: "sway", hero2: "breathe", shadow: [[272, 1176, 200, 26, .3], [518, 1174, 125, 24, .3]], critters: [{ row: 66, size: 12, secs: 44, delay: 4, dir: -1, kind: "teeter", faces: 1 }, { row: 74, size: 10, secs: 34, delay: 18, dir: -1, kind: "roll", faces: 1 }] },
  penguin: { hero: "breathe", hero2: "sway", shadow: [[210, 1158, 230, 26, .3], [462, 1166, 120, 22, .3]], critters: [{ row: 64, size: 19, secs: 14, delay: 3, dir: 1, kind: "slide", faces: -1, behind: false }] },
  // fxOn: forces an effect (keyed by its anim name) onto "hero" or the default second object, overriding the generated rig
  // data's own owner when it was tagged wrong (visible as the effect swaying/bouncing with the wrong character).
  // dropFx: anim names to skip rendering entirely (a generated effect that doesn't read well and isn't worth positioning).
  cactus: { hero: "sway", hero2: "breathe", shadow: [[230, 1176, 270, 30, .3], [444, 1196, 200, 28, .3]], fxOn: { pop: "hero2" }, critters: [{ row: 64, size: 12, secs: 34, delay: 4, dir: 1, kind: "roll", faces: 1 }, { row: 32, size: 14, secs: 34, delay: 12, dir: -1, kind: "glide", faces: 1 }, { row: 74, size: 14, secs: 30, delay: 9, dir: -1, kind: "scuttle", faces: 1 }] },
  giraffe: { hero: "sway", hero2: "breathe", shadow: [[514, 1276, 250, 30, .3], [150, 1274, 120, 22, .3]], critters: [{ row: 28, size: 13, secs: 34, delay: 4, dir: 1, kind: "flutter", faces: 1 }, { row: 52, size: 12, secs: 36, delay: 12, dir: -1, kind: "flutter", faces: 1 }] },
  dragon: { hero: "breathe", hero2: "sway", shadow: [[220, 1110, 330, 28, .3], [510, 1238, 170, 24, .3]], dropFx: ["glint"], critters: [{ row: 26, size: 13, secs: 34, delay: 4, dir: 1, kind: "flutter", faces: 1, behind: true }, { row: 29, size: 16, secs: 26, delay: 2, dir: -1, kind: "flutter", faces: 1, behind: true }] },
  space: { hero: "sway", hero2: "breathe", shadow: [[0, 0, 1, 1, 0]], fxOn: { flame: "hero2" }, critters: [{ row: 34, size: 13, secs: 40, delay: 4, dir: 1, kind: "glide", faces: -1, behind: true }, { row: 50, size: 12, secs: 50, delay: 12, dir: -1, kind: "glide", faces: 1 }] },
  // limbs: parts of the main sprite cut out (a polygon in sprite pixels, listed from its upper to its lower point on the right edge) and swung around a pivot, e.g. the waving arm.
  // shadow: soft ground shadow under the second object in picture units (the clean plate has none): centre x, centre y, width, height, strength.
  ants: { hero: "sway", hero2: "breathe", limbs: [{ poly: [[853, 158], [425, 158], [425, 256], [398, 256], [398, 300], [853, 300]], pivot: [398, 274], anim: "wave" }], shadow: [432, 1112, 470, 74, 0.34], critters: [{ row: 30, size: 13, secs: 26, delay: 4, dir: 1, kind: "glide", faces: 1, wings: [{ poly: [[360, 190], [500, 185], [620, 260], [720, 430], [760, 560], [630, 548], [450, 450], [370, 300]], pivot: [740, 555], deg: 13 }, { poly: [[318, 485], [350, 440], [415, 438], [460, 460], [530, 515], [630, 548], [580, 555], [500, 585], [450, 592], [390, 572], [330, 520]], pivot: [570, 565], deg: 16 }] }, { row: 54, size: 15, secs: 34, delay: 12, dir: -1, kind: "flutter", faces: 1 }] },
};
let actx = null;
const tapSounds = new Set();
const homeSfxUrl = (path) => new URL('../' + path, import.meta.url).href;   // (kept outside the voice code so the audio test can run that code on its own)
// Each home scene's tap has its own little character voice, made live with one oscillator (no sound files): [wave, loudness, seconds, pitch steps, loudness shape].
// A pitch step is [time, hertz] (a jump) or [time, hertz, 1] (a glide from the last pitch). A loudness shape is [time, level] points (levels are 0..1 of the loudness).
// Every pitch stays at 300 Hz or more so tiny phone speakers still play it. The second object in a scene (role 1) sounds a major third higher.
const PLUCK = (d) => [[0, .0001], [.012, 1], [d, .0001]];
const PULSES = (d, ...at) => [[0, .0001], ...at.flatMap((t) => [[t, .0001], [t + .012, 1], [t + .1, .25]]), [d, .0001]];
// A row of quick notes: [wave, loudness, pitches (Hz), seconds between notes, seconds each note lasts (at most the gap)]. Returns a voice.
const CHIRPS = (wave, level, pitches, gap, len) => [wave, level, pitches.length * gap, pitches.map((hz, i) => [i * gap, hz]),
  [[0, .0001], ...pitches.flatMap((_, i) => [[i * gap, .0001], [i * gap + .008, 1], [i * gap + len, .2]]), [pitches.length * gap, .0001]]];
// Wobbly tower of animals and a small high peep (shared by the Zoo and the Pond).
const WOBBLE = ["triangle", .18, .38, [[0, 500], [.06, 700, 1], [.12, 450, 1], [.18, 650, 1], [.24, 420, 1], [.32, 560, 1]], PLUCK(.38)];
const PEEP = ["sine", .12, .3, [[0, 1100], [.05, 1500, 1], [.1, 1100, 1], [.16, 1500], [.21, 1900, 1]], [[0, .0001], [.01, 1], [.09, .3], [.15, .0001], [.16, 1], [.3, .0001]]];
// Voices for the separate characters in the hand-built Home rooms, named "scene:character". A room's own voice below (no character) is used for any character
// that has none, and the room's main character (cat, monkey, elephant, frog) uses it.
// Voices that are too characterful for one oscillator are made as small sound files (art-source/home-sounds/make-home-sounds.py): ["file", loudness].
// Keyed "scene:role" like the voices below (a role is 0 for the main character, 1 for the prop, or a character name).
const FILE_VOICES = {
  "cat-room:luna": ["sfx/home/meow.mp3", .3], "corgi:0": ["sfx/home/bark.mp3", .4], "corgi:park-dog": ["sfx/home/bark.mp3", .4],
  "house:0": ["sfx/home/fizz.mp3", .38], "gadgets:saw": ["sfx/home/rev.mp3", .38], "dragon:1": ["sfx/home/coin.mp3", .3],
  "bedroom:fire": ["sfx/home/fire.mp3", .36], "space:0": ["sfx/home/gator.mp3", .26],
  "jungle:monkey": ["sfx/home/monkey.mp3", .34], "wild:elephant": ["sfx/home/elephant.mp3", .22], "birds-bugs:frog": ["sfx/home/frog.mp3", .34],
  "cat-room:parrot": ["sfx/home/parrot.mp3", .26], "cat-room:hamster": ["sfx/home/hamster.mp3", .36], "penguin:0": ["sfx/home/penguin.mp3", .2],
  "dragon:0": ["sfx/home/dragon.mp3", .22], "holiday-mix:0": ["sfx/home/bells.mp3", .4],
};
const homeFiles = new Map();
function playHomeFile([path, level]) {
  let master = homeFiles.get(path);
  if (!master) { master = new Audio(homeSfxUrl(path)); master.preload = "auto"; homeFiles.set(path, master); }
  const node = master.cloneNode(true); node.volume = Math.min(1, level);
  tapSounds.add(node);
  const done = () => tapSounds.delete(node);
  node.addEventListener("ended", done, { once: true }); node.addEventListener("error", done, { once: true });
  node.play().catch(done);
}
const VOICES = {
  "cat-room:fish": ["sine", .13, .3, [[0, 420], [.09, 950, 1], [.16, 520], [.22, 1100, 1]], PULSES(.3, 0, .16)],                                                      // bloop-bloop
  "jungle:sloth": ["triangle", .13, .65, [[0, 450], [.25, 380, 1], [.55, 320, 1]], [[0, .0001], [.15, 1], [.4, .8], [.65, .0001]]],                                     // a slow sleepy "mmm"
  "gadgets:bulbs": CHIRPS("sine", .12, [1000, 1300, 1700, 2200, 2800], .07, .06),                                                                                    // lights pinging up
  "gadgets:squirrel": CHIRPS("triangle", .12, [1800, 2300, 1900, 2400, 1800, 2300, 2000], .055, .045),                                                              // chitter-chitter
  "gadgets:vane": ["sawtooth", .12, .5, [[0, 420], [.15, 520, 1], [.3, 400, 1], [.45, 500, 1]], [[0, .0001], [.05, 1], [.25, .6], [.5, .0001]]],                    // a creaky spin
  "retro:boombox": ["triangle", .12, .46, [[0, 330], [.14, 392], [.28, 330], [.36, 440]], [[0, .0001], [.01, 1], [.12, .3], [.14, 1], [.26, .3], [.28, 1], [.34, .3], [.36, 1], [.46, .0001]]], // a bass groove
  "retro:joystick-left": ["square", .12, .14, [[0, 880], [.05, 660, 1]], [[0, .0001], [.004, 1], [.14, .0001]]],                                                      // bip
  "retro:joystick-right": ["square", .12, .14, [[0, 660], [.05, 990, 1]], [[0, .0001], [.004, 1], [.14, .0001]]],                                                     // boop
  "retro:phone": ["square", .05, .72, [...[1400, 1100, 1400, 1100, 1400, 1100].map((hz, i) => [i * .05, hz]), ...[1400, 1100, 1400, 1100, 1400, 1100].map((hz, i) => [.4 + i * .05, hz])],
    [[0, .0001], [.005, 1], [.29, 1], [.3, .0001], [.4, .0001], [.405, 1], [.69, 1], [.7, .0001], [.72, .0001]]],                                                       // brrring-brrring
  "retro:tv": ["sawtooth", .09, .36, [[0, 700], [.03, 2300], [.06, 450], [.09, 1800], [.12, 600], [.15, 2500], [.18, 380], [.21, 1500], [.24, 900], [.27, 2100], [.29, 1000]],
    [[0, .0001], [.01, 1], [.26, .8], [.27, .0001], [.28, .0001], [.285, 1], [.36, .0001]]],                                                                              // static, then a blip
  "wild:giraffe": ["triangle", .12, .55, [[0, 360], [.15, 420, 1], [.35, 380, 1], [.5, 330, 1]], [[0, .0001], [.06, 1], [.35, .8], [.55, .0001]]],                    // a gentle hum
  "wild:balloons": ["sine", .11, .24, [[0, 900], [.12, 1700, 1], [.14, 320], [.18, 320]], [[0, .0001], [.02, 1], [.12, .8], [.13, .0001], [.14, 1], [.18, .0001]]],   // a squeak and a pop
  "wild:stack": WOBBLE, "wild:top": PEEP,
  "birds-bugs:flamingo": ["triangle", .13, .4, [[0, 600], [.08, 900, 1], [.2, 820], [.3, 520, 1]], [[0, .0001], [.03, 1], [.25, .8], [.4, .0001]]],                    // a honk
  "birds-bugs:reeds": CHIRPS("triangle", .1, [440, 480, 430, 490, 440, 520, 600, 760], .04, .035),                                                                    // bugs buzzing off
  "birds-bugs:stack": WOBBLE, "birds-bugs:top": PEEP,
  "bedroom:clock": ["sine", .15, .62, [[0, 1047], [.17, 831]], [[0, .0001], [.01, 1], [.14, .3], [.17, 1], [.62, .0001]]],                                            // cuckoo
  "bedroom:lamp": ["triangle", .18, .4, [[0, 1500], [.025, 1500], [.03, 700], [.4, 700]], [[0, .0001], [.004, 1], [.02, .0001], [.03, .0001], [.035, .8], [.4, .0001]]], // click, then a soft ting
  ants: ["sine", .16, .22, [[0, 900], [.05, 1250, 1], [.12, 1100, 1]], PLUCK(.22)],                                // a tiny cheep
  sunflower: ["triangle", .15, .32, [[0, 523], [.12, 659]], [[0, .0001], [.012, 1], [.11, .35], [.13, 1], [.32, .0001]]], // two soft plinks
  games: ["sine", .16, .36, [[0, 380], [.05, 640, 1], [.1, 420, 1], [.15, 600, 1], [.2, 400, 1], [.28, 520, 1]], PLUCK(.36)], // a springy boing-oing
  house: ["sine", .15, .55, [[0, 1047]], [[0, .0001], [.008, 1], [.55, .0001]]],                                  // a kitchen bell
  snacks: ["sine", .14, .26, [[0, 700], [.06, 330, 1], [.13, 520], [.19, 330, 1]], PULSES(.26, 0, .13)],          // pop-pop
  town: ["triangle", .15, .65, [[0, 523], [.28, 530]], [[0, .0001], [.01, 1], [.3, .45], [.65, .0001]]],           // a church bell
  corgi: ["sine", .14, .22, [[0, 880], [.05, 1320, 1], [.14, 1100, 1]], PLUCK(.22)],                              // a soft plink (frisbee, butterfly, leaf)
  wheels: ["square", .06, .3, [[0, 440], [.17, 440]], [[0, .0001], [.01, 1], [.1, 1], [.11, .0001], [.17, .0001], [.18, 1], [.27, 1], [.3, .0001]]], // beep beep
  lighthouse: ["sawtooth", .09, .5, [[0, 330], [.3, 300, 1]], [[0, .0001], [.1, 1], [.34, 1], [.5, .0001]]],       // a foghorn
  underwater: ["sine", .13, .42, [[0, 400], [.1, 900, 1], [.14, 500], [.24, 1000, 1], [.28, 600], [.38, 1200, 1]], PULSES(.42, 0, .14, .28)], // bubbles
  "toy-box": ["triangle", .16, .38, [[0, 784], [.1, 988], [.2, 1175]], [[0, .0001], [.01, 1], [.09, .3], [.11, 1], [.19, .3], [.21, 1], [.38, .0001]]], // toy piano
  "penguin:1": ["sine", .14, .34, [[0, 2093], [.1, 2637]], [[0, .0001], [.006, 1], [.09, .35], [.11, .9], [.34, .0001]]],   // an icy ting
  cactus: ["sawtooth", .14, .42, [[0, 440], [.05, 330, 1], [.1, 420, 1], [.15, 340, 1], [.2, 410, 1], [.3, 330, 1]], [[0, .0001], [.008, 1], [.42, .0001]]], // a banjo twang
  giraffe: ["triangle", .13, .42, [[0, 330], [.08, 350, 1], [.16, 330, 1], [.24, 350, 1], [.4, 305, 1]], [[0, .0001], [.07, 1], [.3, .8], [.42, .0001]]], // a soft hoot
  dragon: ["sawtooth", .10, .46, [[0, 310], [.2, 330, 1], [.46, 300, 1]], [[0, .0001], [.03, 1], [.07, .35], [.11, 1], [.15, .35], [.19, 1], [.23, .35], [.27, 1], [.31, .35], [.35, .8], [.46, .0001]]], // a rumbling growl
  space: ["sine", .15, .46, [[0, 1400], [.18, 700, 1], [.24, 1000], [.42, 500, 1]], [[0, .0001], [.01, 1], [.2, .3], [.24, .45], [.46, .0001]]],   // a ping and its echo
  "make-believe": ["sine", .14, .42, [[0, 784], [.07, 988], [.14, 1319], [.21, 1568]], [[0, .0001], [.01, 1], [.07, .3], [.08, 1], [.14, .3], [.15, 1], [.21, .3], [.22, 1], [.42, .0001]]], // a sparkle
  "cat-room": ["triangle", .11, .46, [[0, 560], [.1, 900, 1], [.2, 840], [.32, 520, 1], [.44, 460, 1]], [[0, .0001], [.05, 1], [.2, .9], [.46, .0001]]], // a mee-ow
  jungle: ["triangle", .15, .5, [[0, 400], [.07, 580, 1], [.17, 410], [.24, 600, 1], [.36, 330, 1], [.48, 310, 1]], [[0, .0001], [.01, 1], [.09, .3], [.17, .0001], [.18, 1], [.26, .3], [.3, .0001], [.33, 1], [.5, .0001]]], // oo-oo-aah monkey
  retro: ["square", .05, .3, [[0, 659], [.06, 880], [.12, 1319], [.18, 988], [.24, 1319]], [[0, .0001], [.006, 1], [.17, .8], [.3, .0001]]],            // an arcade bleep-bloop-blip
  gadgets: ["sawtooth", .1, .5, [[0, 310], [.18, 950, 1], [.2, 1568], [.28, 1568]], [[0, .0001], [.03, 1], [.18, 1], [.2, .0001], [.205, 1], [.5, .0001]]], // a whir and a ding
  bedroom: ["sine", .11, .7, [[0, 880], [.16, 698], [.34, 587]], [[0, .0001], [.01, 1], [.15, .2], [.17, .9], [.33, .2], [.35, .8], [.7, .0001]]],     // three soft music-box plinks
  wild: ["sawtooth", .09, .6, [[0, 330], [.14, 640, 1], [.3, 620], [.34, 660], [.38, 620], [.42, 660], [.58, 420, 1]], [[0, .0001], [.08, 1], [.4, .9], [.6, .0001]]], // an elephant trumpet
  "birds-bugs": ["sawtooth", .12, .42, [[0, 330], [.09, 440, 1], [.22, 340], [.3, 450, 1]], [[0, .0001], [.01, 1], [.03, .3], [.05, 1], [.07, .3], [.09, 1], [.12, .0001], [.22, .0001], [.23, 1], [.25, .3], [.27, 1], [.29, .3], [.31, 1], [.42, .0001]]], // a ribbit-ribbit
  "holiday-mix": ["triangle", .13, .36, [[0, 1568], [.07, 2093], [.14, 1568], [.21, 2093]], [[0, .0001], [.008, 1], [.06, .3], [.078, 1], [.13, .3], [.148, 1], [.2, .3], [.218, 1], [.36, .0001]]], // jingle bells
};
function boing(scene, role) {
  try {
    if (localStorage.getItem("mg_vibrationEnabled") !== "false" && navigator.vibrate) navigator.vibrate(12);
    if (localStorage.getItem("mg_soundEnabled") === "false") return;
    const fileVoice = FILE_VOICES[scene + ":" + role];
    if (fileVoice) { playHomeFile(fileVoice); return; }
    const vol = .55;   // home taps are quiet: about 40% below the first version
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if(!actx||actx.state==='closed')actx=new AC();
    if (actx.state === "suspended"||actx.state==='interrupted') actx.resume().catch(()=>{});
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    const own = VOICES[scene + ":" + role], voice = own || VOICES[scene];
    if (voice) {
      const [wave, level, len, steps, shape] = voice, up = !own && role === 1 ? 1.26 : 1;
      o.type = wave;
      steps.forEach(([at, hz, glide], k) => { if (glide && k) o.frequency.exponentialRampToValueAtTime(hz * up, t + at); else o.frequency.setValueAtTime(hz * up, t + at); });
      shape.forEach(([at, lv], k) => { const v = Math.max(.0001, lv * level * vol); if (!k) g.gain.setValueAtTime(v, t + at); else g.gain.exponentialRampToValueAtTime(v, t + at); });
      o.connect(g); g.connect(actx.destination); tapSounds.add(o); o.onended = () => tapSounds.delete(o); o.start(t); o.stop(t + len + .03);
      return;
    }
    // Any scene without its own voice keeps the plain springy blip.
    const pitch = ({ gadgets: 450, bedroom: 400, wild: 330, 'birds-bugs': 520 })[scene] || 350;
    o.type = "sine"; o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * (role ? 1.3 : 1.7), t + .09); o.frequency.exponentialRampToValueAtTime(pitch * .9, t + .22);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * vol, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + .26);
    o.connect(g); g.connect(actx.destination); tapSounds.add(o); o.onended = () => tapSounds.delete(o); o.start(t); o.stop(t + .28);
  } catch (e) {}
}
export const homeSceneHasArt = (scene) => Object.hasOwn(CUSTOM_HOME, scene) || !!(CONFIG[scene] && HOME_ART[scene]);
function load(src) {
  return new Promise((yes, no) => { const img = new Image(); img.decoding = "async"; img.onload = async () => { try { await img.decode(); yes(img); } catch (e) { no(e); } }; img.onerror = no; img.src = src; });
}
let request = 0, pendingScene, resizeStage = () => {}, disposeScene = () => {};
function stopHomeSound() { for (const node of tapSounds) { try { if (node.stop) node.stop(); else node.pause(); } catch {} } tapSounds.clear(); }
document.addEventListener("visibilitychange", () => { if (document.hidden) stopHomeSound(); });
addEventListener("resize", () => resizeStage());
export async function installHomeScene() {
  const home = document.getElementById("home-screen"), scene = document.documentElement.dataset.homeScene || "ants";
  if (!home) return;
  if (pendingScene?.id === scene) return pendingScene.task;
  const ticket = ++request, current = () => ticket === request && (document.documentElement.dataset.homeScene || "ants") === scene;
  if (document.getElementById("home-art")?.dataset.scene === scene) {
    pendingScene = undefined;
    delete document.documentElement.dataset.homeLoading;
    return;
  }
  const task = (async () => {
    try { await buildHomeScene(home, scene, current); }
    catch (e) {
      console.warn("Could not build Home scene", scene, e);
      if (!current()) return;
      // A failed asset still gets a decoded fallback, rather than a permanently blank Home.
      const file = window.mgHomeFile?.(scene);
      if (file) { try { await load(file); } catch {} }
      if (!current()) return;
      disposeScene(); document.getElementById("home-art")?.remove(); home.classList.remove("has-art");
      resizeStage = () => {};
    } finally {
      if (ticket === request) pendingScene = undefined;
      if (current()) delete document.documentElement.dataset.homeLoading;
    }
  })();
  pendingScene = { id: scene, task };
  return task;
}
// Style uses the same artwork in an isolated tree. Never start live Home listeners,
// sounds, save changes or tap targets for this short-lived miniature.
export async function buildHomePreview(view, scene) {
  const shadow = view.attachShadow({mode:'open'});
  const styles = [...document.querySelectorAll('link[rel=stylesheet][href*="anim/home-"]')].map(link => {
    const copy = link.cloneNode();
    const ready = new Promise(resolve => { copy.onload = copy.onerror = resolve; });
    shadow.append(copy);
    return ready;
  });
  const current = () => view.isConnected;
  function mount(home, id, root, stage, ref) {
    const scale = Math.max(home.clientWidth/ref.width, home.clientHeight/ref.height);
    stage.style.width = ref.width * scale + 'px';
    stage.style.height = ref.height * scale + 'px';
    stage.style.setProperty('--sw', stage.style.width);
    stage.style.setProperty('--sh', stage.style.height);
    root.inert = true;
    shadow.append(root);
  }
  const [dispose] = await Promise.all([buildHomeScene(view, scene, current, mount), ...styles]);
  return dispose;
}
async function buildHomeScene(home, scene, current, mount = mountHomeStage) {
  if (Object.hasOwn(CUSTOM_HOME, scene)) {
    const { build } = await CUSTOM_HOME[scene]();
    const room = await build(home, load, current);
    if (room && home.isConnected && current()) {
      mount(home, scene, room.root, room.stage, room.size || CUSTOM_HOME_SIZE,
        () => room.start(role => boing(scene, role), stopHomeSound));
    }
    return;
  }
  if (!homeSceneHasArt(scene)) throw Error("No layered Home scene");
  const art = refinedHomeLayout(scene,HOME_ART[scene],{width:home.clientWidth||innerWidth,height:home.clientHeight||innerHeight}), motion = HOME_MOTION[scene], cfg = { ...CONFIG[scene], hero: motion.hero, hero2: motion.prop, dropFx: [] };
  // Extra character art (redrawn base without its moving parts, the moving parts themselves, expression patches). All or nothing.
  let rig = HOME_RIG[scene], rigImgs = null;
  if (rig && (cfg.rig === false || rig.W !== art.hero.sw || rig.H !== art.hero.sh)) rig = null;
  rig = homeRigMotion(scene, rig, art);
  const extraFiles = HOME_EXTRA_ART[scene] || [];
  // Optimized builds omit the old whole hero when a rig supplies its base.
  const refreshedPlate={ants:'plate-ants-v2.webp',town:'plate-town-v2.webp',corgi:'plate-corgi-v2.webp',wheels:'plate-launch-site-v2.webp','toy-box':'plate-playroom-v2.webp',penguin:'plate-penguin-v2.webp','holiday-mix':'plate-holiday-seasons-v2.webp'}[scene];
  const files = [scene==='house' ? null : refreshedPlate?{file:refreshedPlate}:art.plate, rig?.base ? null : art.hero, art.hero2, ...art.critters];
  const rigFiles = rig ? [rig.base, rig.hero2, ...rig.parts, ...rig.patches, ...(rig.fx || []).flatMap(f => f.frames), ...(rig.critFrames || []).flatMap(f => f.frames)].filter(Boolean) : [];
  const [extraImages, [loadedPlate, originalHero, originalHero2, ...crits], rigImages] = await Promise.all([
    Promise.all(extraFiles.map(file => load(BASE + file))),
    Promise.all(files.map(layer => layer ? load(BASE + layer.file) : null)),
    Promise.all(rigFiles.map(layer => load(BASE + "top/" + layer.file))).catch(() => null),
  ]);
  const extras = new Map(extraFiles.map((file, i) => [file, extraImages[i]]));
  if (rig && rigImages) rigImgs = new Map(rigFiles.map((layer, i) => [layer.file, rigImages[i]]));
  else rig = null;
  const plate = scene==='house' ? extras.get('idle/kitchen-clean.webp') : loadedPlate;
  if (!home.isConnected || !current()) return;
  let hero = originalHero, hero2 = originalHero2;
  if (rig && rig.base) hero = rigImgs.get(rig.base.file);
  if (!hero) hero = await load(BASE + art.hero.file); // If absent too, use the decoded flat fallback.
  if (!current()) return;
  if (rig && rig.hero2) hero2 = rigImgs.get(rig.hero2.file);
  const root = document.createElement("div"); root.id = "home-art"; root.dataset.scene = scene; root.setAttribute("aria-hidden", "true");
  const stage = document.createElement("div"); stage.className = "hs-stage"; root.appendChild(stage);
  let interactions,kingdom;
  plate.className = "hs-plate"; plate.alt = ""; stage.appendChild(plate);
  decorateNewHomeBackground(scene,stage,extras);
  if (cfg.shadow) {
    (Array.isArray(cfg.shadow[0]) ? cfg.shadow : [cfg.shadow]).forEach(([cx, cy, w, h, a]) => {
      const sh = document.createElement("div");
      sh.className = "hs-shadow"; sh.style.cssText = `left:${(cx - w / 2) / HOME_ART_REF.width * 100}%;top:${(cy - h / 2) / HOME_ART_REF.height * 100}%;width:${w / HOME_ART_REF.width * 100}%;height:${h / HOME_ART_REF.height * 100}%;--sa:${a}`;
      stage.appendChild(sh);
    });
  }
  // The second object sits behind the main subject (as in the original pictures). Its picture lives in a box that sways or breathes,
  // with an inner hop layer so a tap makes it bounce too, and any effects that belong to it ride along inside.
  const s2 = art.hero2, box2 = document.createElement("div"), hop2 = document.createElement("div");
  box2.className = "hs-layer hs-back" + (cfg.hero2 ? " hs-" + cfg.hero2 : "");
  box2.style.cssText = `left:${s2.x}%;top:${s2.y}%;width:${s2.w}%;aspect-ratio:${s2.sw}/${s2.sh};transform-origin:${s2.ox}% ${s2.oy}%`;
  hop2.className = "hs-hop"; hero2.className = "hs-part"; hero2.alt = ""; hop2.appendChild(hero2); box2.appendChild(hop2); stage.appendChild(box2);
  const propDetails = decorateHomeProps(scene, { hop: hop2, img: hero2, spec: s2, extras });
  const tapZone = (spec, role, tap) => {
    // Include the lower blocks/bowls and the flower just above the cactus tip.
    const W = spec.sw, H = spec.sh, hp = spec.w * (HOME_ART_REF.width / HOME_ART_REF.height) * (H / W), t = tap || [0, -.025, 1, 1.025], A = spec.ab || { x: 0, y: 0, width: W, height: H };
    const zone = document.createElement("div"); zone.className = "hs-tap";
    zone.style.cssText = `left:${spec.x + spec.w * (A.x + A.width * t[0]) / W}%;top:${spec.y + hp * (A.y + A.height * t[1]) / H}%;width:${spec.w * A.width * t[2] / W}%;height:${hp * A.height * t[3] / H}%`;
    stage.appendChild(zone);
    zone.dataset.subject = role ? "prop" : "hero";
    zone.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); interactions?.react(role); });
  };
  tapZone(propDetails.tapBounds ? {...s2,ab:propDetails.tapBounds} : s2, 1, cfg.tap2);
  {
    // The main subject is built from the whole sprite (minus the cut-out parts) plus a copy of each part that moves on its own.
    const spec = art.hero, W = spec.sw, H = spec.sh, bp = (rig && rig.base) || { x: 0, y: 0, w: W, h: H };
    const pct = (x, y) => `${(x - bp.x) / bp.w * 100}% ${(y - bp.y) / bp.h * 100}%`;
    const box = document.createElement("div");
    box.className = "hs-layer hs-front" + (cfg.hero ? " hs-" + cfg.hero : ""); box.style.cssText = `left:${spec.x}%;top:${spec.y}%;width:${spec.w}%;aspect-ratio:${W}/${H};transform-origin:${spec.ox}% ${spec.oy}%`;
    // The base picture has each moving part cut out as a notch from its right edge (parts must touch the right edge).
    const P = (x, y) => `${(x - bp.x) / bp.w * 100}% ${(y - bp.y) / bp.h * 100}%`, notch = ["0 0", `${100}% 0`];
    (cfg.limbs || []).forEach((l) => l.poly.forEach(([x, y]) => notch.push(P(x, y))));
    notch.push("100% 100%", "0 100%");
    const hop = document.createElement("div"); hop.className = "hs-hop"; box.appendChild(hop);
    hero.className = "hs-part"; hero.alt = "";
    const at = (img, q) => { img.style.left = q.x / W * 100 + "%"; img.style.top = q.y / H * 100 + "%"; img.style.width = q.w / W * 100 + "%"; img.style.height = q.h / H * 100 + "%"; };
    if (rig && rig.base) at(hero, rig.base);
    hero.style.clipPath = `polygon(${notch.join(", ")})`;
    hop.appendChild(hero);
    const heroDetails = decorateHomeHero(scene, { hop, img: hero, base: bp, W, H, extras });
    (cfg.limbs || []).forEach((l) => {
      const arm = hero.cloneNode(); arm.className = "hs-part hs-" + l.anim; arm.style.clipPath = `polygon(${l.poly.map(([x, y]) => P(x, y)).join(", ")})`;
      arm.style.transformOrigin = pct(l.pivot[0], l.pivot[1]); hop.appendChild(arm);
    });
    if (rig) {
      // Moving parts sit over the base (or behind it); each swings, wiggles or flaps about its own pivot.
      rig.parts.forEach((q) => {
        const img = rigImgs.get(q.file).cloneNode(); img.className = "hs-rig hs-" + q.anim; img.alt = ""; at(img, q);
        img.style.transformOrigin = q.ox + "% " + q.oy + "%";
        const part = decorateHomePart(scene, img, q, extras);
        const owner=heroDetails.flyer || hop;
        if (q.z === "back") owner.insertBefore(part, owner.firstChild); else owner.appendChild(part);
      });
      (rig.fx || []).filter((q) => !(cfg.dropFx && cfg.dropFx.includes(q.anim))).forEach((q) => {
        // Effect frames (flame, steam, sparkle...): a box holding every frame; the frames take turns, the box itself rises, pulses or glints.
        const w = document.createElement("div"), n = q.frames.length;
        w.className = "hs-rig hs-fx hs-fx-" + q.anim; w.style.cssText = `left:${q.x / W * 100}%;top:${q.y / H * 100}%;width:${q.w / W * 100}%;height:${q.h / H * 100}%;--fd:${q.dur}s;animation-delay:${q.delay}s`;
        q.frames.forEach((fr, i) => {
          const im = rigImgs.get(fr.file).cloneNode(); im.alt = ""; im.className = "hs-fxf";
          if (q.anim === "bloom") { im.style.animationName = "hsBloom" + i; im.style.animationDuration = q.dur + "s"; }
          else if (n > 1) { const speed = q.frameDur || q.dur; im.style.animationName = "hsFx" + n; im.style.animationDuration = speed + "s"; im.style.animationDelay = (i ? -((n - i) * speed / n) : 0) + "s"; }
          w.appendChild(im);
        });
        if (q.ref) { // placed in picture units on the stage (for effects that belong to the second object)
          // cfg.fxOn overrides the generated rig data's own q.on for an effect that was tagged the wrong owner
          // (the object it's drawn next to, not the one it should move/bounce with).
          const owner = (cfg.fxOn && cfg.fxOn[q.anim]) || q.on, onHero = owner === "hero";
          const sp = onHero ? spec : s2; // which object the effect belongs to (default: the second one)
          const bx = sp.x / 100 * HOME_ART_REF.width, by = sp.y / 100 * HOME_ART_REF.height, bw = sp.w / 100 * HOME_ART_REF.width, bh = bw * sp.sh / sp.sw;
          w.style.left = (q.x - bx) / bw * 100 + "%"; w.style.top = (q.y - by) / bh * 100 + "%"; w.style.width = q.w / bw * 100 + "%"; w.style.height = q.h / bh * 100 + "%";
          (onHero ? hop : q.followTop && propDetails.top ? propDetails.top : hop2).appendChild(w);
        } else if (q.stageBack) {
          const owner = document.createElement("div"); owner.className = "hs-effect-owner";
          owner.style.cssText = `left:${spec.x}%;top:${spec.y}%;width:${spec.w}%;aspect-ratio:${W}/${H}`;
          owner.appendChild(w); stage.insertBefore(owner, stage.querySelector(".hs-layer"));
        } else if (scene === "toy-box" && heroDetails.head) heroDetails.head.appendChild(w);
        else if (q.z === "back") hop.insertBefore(w, hop.firstChild); else hop.appendChild(w);
      });
      rig.patches.forEach((q) => { const img = rigImgs.get(q.file).cloneNode(); img.className = "hs-rig hs-patch hs-" + q.anim; img.alt = ""; at(img, q); (heroDetails.head || hop).appendChild(img); });
    }
    stage.appendChild(box);
    // Tap the character on top: a springy hop (squash, stretch, settle) with a tiny boing and a light buzz.
    tapZone(spec, 0, cfg.tap);
  }
  // Critters: the stored pictures, plus any extra creature that only exists as animation frames (rig.critFrames with c).
  const defs = art.critters.map((c, i) => ({ c, img: crits[i], i }));
  (rig && rig.critFrames || []).forEach((f) => { if (f.c) defs[f.i] = { c: { w: f.c.w, h: f.c.h, ab: { x: f.c.ab.x, y: f.c.ab.y, width: f.c.ab.width, height: f.c.ab.height } }, img: null, i: f.i }; });
  defs.forEach(({ c, img: img0, i }) => {
    const cc = { ...cfg.critters[i] }; if (!cfg.critters[i] || !c) return;
    if (scene === "underwater" && i === 1) cc.behind = true;
    if (scene === "space" || (scene === "town" && i === 1)) cc.behind = true;
    if (scene === "snacks" && i === 1) cc.behind = true;
    if (scene === "games" && i === 1) cc.wings = [
      { poly: [[315,700],[410,638],[485,650],[465,722],[382,815],[342,825]], pivot:[450,665], delay:0 },
      { poly: [[470,705],[570,650],[650,700],[583,825],[550,872],[500,850]], pivot:[600,690], delay:-.18 },
      { poly: [[870,740],[950,717],[975,760],[920,830],[850,855]], pivot:[945,735], delay:-.18 },
      { poly: [[1000,710],[1070,695],[1155,760],[1155,845],[1100,825]], pivot:[1035,720], delay:0 }
    ].map(w => ({ ...w, cls:"hs-leg", wt:.18, deg:9 }));
    const wrap = document.createElement("div"), fr = rig && (rig.critFrames || []).find((f) => f.i === i);
    let img = img0;
    if(scene==='dragon'&&i===1){c=DETAILED_HOME_DRAGON;img=makeDetailedHomeDragon(extras);}
    if(scene==='make-believe'){
      c={w:800,h:800,ab:{x:0,y:0,width:800,height:800}};
      img=makeHomeFairy(extras);
    }
    if(scene==='house'&&i===0){
      c={w:543,h:724,ab:{x:17,y:29,width:518,height:671}};
      img=document.createElement('div');img.className='hs-wingbox hs-mouse-walk';img.style.aspectRatio='543/724';
      for(let frame=0;frame<4;frame++){
        const cell=document.createElement('div');cell.className='hs-mouse-frame';cell.style.setProperty('--frame',frame);
        const sprite=extras.get('refined/mouse-cheese-walk.webp').cloneNode();sprite.alt='';sprite.style.left=frame*-100+'%';cell.appendChild(sprite);img.appendChild(cell);
      }
    }
    const birdFrames=FRAMED_HOME_BIRDS.has(scene+':'+i);
    if (fr) { // animated frames take the picture's place
      img = document.createElement("div"); img.className = "hs-wingbox"; img.style.aspectRatio = c.w + "/" + c.h;
      fr.frames.forEach((q, j) => {
        const im = rigImgs.get(q.file).cloneNode(); im.alt = ""; im.className = "hs-fxf";
        im.style.cssText = `left:${fr.cell.x}%;top:${fr.cell.y}%;width:${fr.cell.w}%;height:${fr.cell.h}%;animation-name:hsFx${fr.frames.length};animation-duration:${fr.dur}s;animation-delay:${j ? -((fr.frames.length - j) * fr.dur / fr.frames.length) : 0}s`;
        if(birdFrames){im.style.animationName='hsBirdFrame'+j;im.style.animationDuration='8.4s';im.style.animationDelay='0s';}
        img.appendChild(im);
      });
    }
    if (!img) return;
    wrap.className = "hs-crit hs-" + cc.kind + (cc.dir < 0 ? " hs-rtl" : "") + (fr ? " hs-framed" : "")+(birdFrames?' hs-bird-framed':'');
    // Size by the creature itself (the picture has transparent margins around it) and centre it on its visible part.
    const visible = c.ab.width / c.w, imgW = cc.size / visible;
    wrap.style.setProperty("--ct", cc.row + "%"); wrap.style.setProperty("--cw", imgW + "%");
    wrap.style.setProperty("--cs", cc.secs + "s"); wrap.style.setProperty("--cd", cc.delay + "s");
    wrap.style.setProperty("--cb", ((c.ab.y + c.ab.height) / c.h * 100) + "%"); wrap.style.setProperty("--cx", ((c.ab.x + c.ab.width / 2) / c.w * 100) + "%"); wrap.style.setProperty("--cy", ((c.ab.y + c.ab.height / 2) / c.h * 100) + "%");
    img.alt = ""; let body = img;
    if (cc.wings) {
      // Wings flutter: the base picture has the wings cut out (even-odd holes) and each wing is a clipped copy that flaps about its root.
      const W = c.w, H = c.h, P = (x, y) => `${x / W * 100}% ${y / H * 100}%`;
      body = document.createElement("div"); body.className = "hs-wingbox"; body.style.aspectRatio = W + "/" + H;
      const holes = cc.wings.map((w) => { const pts = w.poly.map(([x, y]) => P(x, y)); return pts.join(", ") + ", " + pts[0] + ", 0 0"; });
      img.className = "hs-part"; img.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${holes.join(", ")})`; body.appendChild(img);
      cc.wings.forEach((w, k) => {
        const wing = img.cloneNode(); wing.className = "hs-part " + (w.cls || "hs-wing"); if (w.wt) wing.style.setProperty("--wt", w.wt + "s"); wing.style.clipPath = `polygon(${w.poly.map(([x, y]) => P(x, y)).join(", ")})`;
        wing.style.transformOrigin = P(w.pivot[0], w.pivot[1]); wing.style.animationDelay = (w.delay != null ? w.delay : k * -0.05) + "s"; wing.style.setProperty("--wd", (w.deg || 14) + "deg"); body.appendChild(wing);
      });
    }
    if(!fr)body=makeHomeFlight(scene,i,img,c)||body;
    body.classList.add("hs-crit-img"); body.style.setProperty("--flip", (cc.kind === "glide" || cc.kind === "rise" || cc.kind === "swoop" ? 1 : cc.kind === "fall" ? cc.dir : -1) * (cc.faces || 1) > 0 ? 1 : -1); wrap.appendChild(body);
    // Ground and water critters walk behind the big objects (but in front of the background), flyers pass in front.
    const slide = scene === "penguin" && i === 0;
    const duneRoll=scene==='cactus'&&i===0;
    const giftGhost=scene==='holiday-mix';
    if (slide) { wrap.style.setProperty("--ct", "0%");wrap.dataset.directionPolicy='downhill-left'; }
    if(duneRoll||giftGhost)wrap.style.setProperty('--ct','0%');
    const route=document.createElement('div');route.className='hs-route'+(slide||duneRoll||giftGhost?'':' hs-bidirectional');
    route.dataset.critterIndex=String(i);
    route.dataset.directionPolicy=slide?'downhill-left':duneRoll?'terrain-return':giftGhost?'peek-both-sides':'alternating';route.style.cssText=`--cs:${cc.secs}s;--cd:${cc.delay}s`;
    route.appendChild(wrap);
    if(scene==='snacks'&&i===1){
      const following=wrap.cloneNode(true);following.classList.add('hs-following-ant');route.appendChild(following);route.dataset.copies='2';
    }
    const back = scene === "penguin" && i === 0 ? true : cc.behind != null ? cc.behind : cc.kind === "scuttle" || cc.kind === "roll" || cc.kind === "teeter", first = back && stage.querySelector(".hs-layer");
    if (first) stage.insertBefore(route, first); else stage.appendChild(route);
  });
  if(scene==='toy-box'){
    const route=document.createElement('div');route.className='hs-route hs-bidirectional';route.dataset.directionPolicy='alternating';route.style.cssText='--cs:18s;--cd:2s';
    const ball=document.createElement('div');ball.className='hs-bouncing-ball';
    const sprite=extras.get('../../items/beach-ball.webp').cloneNode();sprite.alt='';
    const height=document.createElement('div');height.className='hs-ball-height';height.appendChild(sprite);ball.appendChild(height);route.appendChild(ball);
    stage.insertBefore(route,stage.querySelector('.hs-layer'));
  }
  if (scene === "dragon") {
    // The castle is painted into the plate. A stationary, silhouette-clipped copy
    // restores its foreground depth without moving any background pixels.
    const castle = plate.cloneNode(); castle.className = "hs-plate hs-castle-occluder";
    const outline = [[0,1843],[0,950],[18,950],[70,795],[140,948],[155,948],[155,710],[250,496],[345,710],[320,710],[320,1020],[347,1020],[347,946],[408,802],[473,946],[473,1000],[510,1000],[510,1070],[565,1070],[565,1050],[615,1050],[615,1100],[680,1100],[742,1120],[742,1350],[853,1350],[853,1843]];
    castle.style.clipPath = `polygon(${outline.map(([x,y]) => `${x/853*100}% ${y/1843*100}%`).join(",")})`;
    stage.insertBefore(castle, stage.querySelector(".hs-layer"));
    // The large visible castle is part of the plate, but users still tap it.
    // Castle owns its lights and flags; coin/dragon hit areas stay above it.
    const castleTap=document.createElement('div');castleTap.className='hs-tap hs-castle-tap';castleTap.dataset.subject='castle';
    castleTap.style.cssText='inset:0;z-index:4;clip-path:'+castle.style.clipPath;
    castleTap.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();kingdom?.reactCastle();});stage.appendChild(castleTap);
  }
  decorateHomeIdle(root,scene,extras,KITCHEN_TOOL_CROPS);
  const disposeStories=decorateHomeStories(root,home,scene,extras,s=>boing(scene,s||0));
  if (mount !== mountHomeStage) {
    mount(home, scene, root, stage, HOME_ART_REF);
    return disposeStories;
  }
  mount(home, scene, root, stage, HOME_ART_REF, () => {
    // The painted birds already show in the picture; turning them into flying ones can wait until the phone is idle.
    const ric=window.requestIdleCallback&&window.cancelIdleCallback,startBirds=()=>{birdsWait=0;removeBirds=installPaintedBirds(root,scene,plate);};
    let removeBirds=()=>{},birdsWait=ric?requestIdleCallback(startBirds,{timeout:2000}):setTimeout(startBirds,300);
    const disposePaintedBirds=()=>{if(birdsWait)(ric?cancelIdleCallback:clearTimeout)(birdsWait);birdsWait=0;removeBirds();};
    const melonPush=scene==='ants'?installWatermelonPush(root,home,extras,()=>boing(scene,1)):null;
    const disposeBugs=scene==='ants'?installBackyardBugs(root,home,s=>boing(scene,s||0)):()=>{};
    const disposeTown=scene==='town'?installTownHome(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposePark=scene==='corgi'?installDogPark(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeLaunch=scene==='wheels'?installLaunchSite(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposePlayroom=scene==='toy-box'?installPlayroom(root,home,extras,s=>boing(scene,s||0)):()=>{};
    kingdom=scene==='dragon'?installKingdom(root,home,s=>boing(scene,s||0)):null;
    const disposeHoliday=scene==='holiday-mix'?installHoliday(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeKitchen=scene==='house'?installKitchen(root,home,role=>boing(scene,role)):()=>{};
    const disposeOysters=scene==='games'?installBeachOysters(root,home):()=>{};
    const disposeBeach=scene==='games'?installBeachVisitors(root,home,s=>boing(scene,s||0)):()=>{};
    const disposeGarden=scene==='sunflower'?installGarden(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeSafari=scene==='giraffe'?installSafari(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeReef=scene==='underwater'?installReef(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposePicnic=scene==='snacks'?installPicnic(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeArctic=scene==='penguin'?installArctic(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeUnicorn=scene==='make-believe'?installUnicorn(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const disposeWestern=scene==='cactus'?installWestern(root,home,s=>boing(scene,s||0)):()=>{};
    const disposeSpace=scene==='space'?installSpace(root,home,extras,s=>boing(scene,s||0)):()=>{};
    const lighthouse=scene==='lighthouse'?installLighthouse(root,home,role=>boing(scene,role)):null;
    interactions = installHomeInteractions(root, home, scene, boing, stopHomeSound, role=>(role===0&&kingdom?.reactDragon())||lighthouse?.react(role)||melonPush?.react(role));
    return () => { interactions.cleanup(); disposePaintedBirds(); kingdom?.cleanup(); disposeHoliday(); lighthouse?.cleanup(); melonPush?.cleanup(); disposeBugs(); disposeTown(); disposePark(); disposeLaunch(); disposePlayroom(); disposeKitchen(); disposeOysters(); disposeBeach(); disposeGarden(); disposeSafari(); disposeReef(); disposePicnic(); disposeArctic(); disposeUnicorn(); disposeWestern(); disposeSpace(); disposeStories(); };
  });
}
function mountHomeStage(home, scene, root, stage, ref, start) {
  const size = () => {
    const w = home.clientWidth || innerWidth, h = home.clientHeight || innerHeight;
    const s = Math.max(w / ref.width, h / ref.height); // cover, top, centred
    stage.style.width = ref.width * s + "px"; stage.style.height = ref.height * s + "px";
    stage.style.setProperty("--sw", stage.style.width);
    stage.style.setProperty("--sh", stage.style.height);
  };
  size(); resizeStage = size;
  disposeScene(); stopHomeSound();
  const previous = document.getElementById("home-art");
  if (previous) previous.replaceWith(root); else home.prepend(root);
  disposeScene = start();
  home.classList.add("has-art");
  home.dispatchEvent(new CustomEvent("home-scene-ready", { detail: { scene } }));
}
new MutationObserver(() => installHomeScene()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-home-scene"] });
const home = document.getElementById("home-screen");
if (home) new ResizeObserver(() => resizeStage()).observe(home);
installHomeScene();
