// Bot personalities. Accuracy (Low / Medium / High) still says how GOOD a bot is; a personality says HOW it plays:
// which way it misses, how fast it answers and how much it gambles. Every avatar has one fixed personality, so a player
// learns over many games that "the gator always goes low". It is a secret on the avatar card until the player has
// played PERSONALITY_UNLOCK_ROUNDS rounds against that avatar.
export const PERSONALITY_UNLOCK_ROUNDS = 25;

// bias: multiplies the guess (below 1 guesses low, above 1 guesses high)
// spread: how far its guesses stray from the answer compared with the plain accuracy level (1 = the same)
// speed: multiplies how long it waits before answering (below 1 = quick, above 1 = slow)
// risk: 0..1, used by modes where a bot can gamble (double down, High Stakes bets, Bluff lies)
export const PERSONALITIES = {
  steady:      { label: "Steady",      bias: 1,    spread: 1,    speed: 1,    risk: 0.5, blurb: "No tricks. Plays it straight." },
  lowballer:   { label: "Lowballer",   bias: 0.8,  spread: 1,    speed: 1,    risk: 0.4, blurb: "Guesses on the low side." },
  overshooter: { label: "Overshooter", bias: 1.25, spread: 1,    speed: 1,    risk: 0.5, blurb: "Guesses on the high side." },
  speedster:   { label: "Speedster",   bias: 1,    spread: 1.25, speed: 0.3,  risk: 0.6, blurb: "Answers fast, a little sloppy." },
  overthinker: { label: "Overthinker", bias: 1,    spread: 0.7,  speed: 1.6,  risk: 0.2, blurb: "Waits until the last moment, sharper." },
  gambler:     { label: "Gambler",     bias: 1,    spread: 1.3,  speed: 0.9,  risk: 0.95, blurb: "Swings big and doubles down." },
  cautious:    { label: "Cautious",    bias: 1,    spread: 0.8,  speed: 1.2,  risk: 0.05, blurb: "Plays it safe." },
  wildcard:    { label: "Wildcard",    bias: 1,    spread: 1.1,  speed: 1,    risk: 0.7, blurb: "Different every round." },
  // These play differently, not just higher or lower. Their effect lives in shapeGuess (below), and none of them change the accuracy level.
  rounder:     { label: "Rounder",     bias: 1,    spread: 1,    speed: 1,    risk: 0.4, blurb: "Loves a nice round number." },
  streaky:     { label: "Streaky",     bias: 1,    spread: 1,    speed: 0.9,  risk: 0.6, blurb: "Hot and cold in streaks." },
  clutch:      { label: "Clutch",      bias: 1,    spread: 1,    speed: 1.1,  risk: 0.6, blurb: "Gets sharper as the game goes on." },
  copycat:     { label: "Copycat",     bias: 1,    spread: 1,    speed: 1.5,  risk: 0.3, blurb: "Peeks at what others guessed." },
  joker:       { label: "Joker",       bias: 1,    spread: 1,    speed: 0.8,  risk: 0.8, blurb: "Sometimes guesses something silly." },
};
export const PERSONALITY_IDS = Object.keys(PERSONALITIES);

// Every avatar's style, spread evenly (about 24 avatars per style) so no style is rare. Any avatar added later and not listed gets a stable one from its id.
export const PERSONALITY_BY_AVATAR = {
  av01: "overshooter", av02: "lowballer", av03: "overthinker", av04: "speedster",
  av05: "lowballer", av06: "lowballer", av07: "wildcard", av08: "lowballer",
  av09: "gambler", av10: "rounder", av11: "clutch", av12: "rounder",
  av13: "rounder", av14: "streaky", av15: "streaky", av16: "streaky",
  av17: "rounder", av18: "joker", av19: "clutch", av20: "wildcard",
  av21: "gambler", av22: "gambler", av24: "overshooter", av25: "cautious",
  av26: "wildcard", av27: "joker", av28: "streaky", av29: "overshooter",
  av31: "wildcard", av32: "cautious", av33: "gambler", av34: "overshooter",
  av35: "overshooter", av36: "gambler", av38: "streaky", av39: "rounder",
  av40: "steady", av41: "joker", av42: "steady", av43: "steady",
  av44: "overthinker", av45: "wildcard", av46: "overthinker", av47: "copycat",
  av48: "wildcard", av49: "joker", av50: "speedster", av51: "cautious",
  av52: "streaky", av53: "rounder", av54: "clutch", av55: "streaky",
  av57: "overthinker", av58: "lowballer", av59: "joker", av60: "clutch",
  av61: "clutch", av62: "streaky", av63: "wildcard", av64: "streaky",
  av65: "streaky", av67: "joker", av68: "copycat", av69: "overshooter",
  av70: "joker", av72: "copycat", av73: "copycat", av74: "wildcard",
  av75: "overthinker", av76: "copycat", av77: "copycat", av78: "streaky",
  av79: "overthinker", av80: "overthinker", av81: "wildcard", av83: "lowballer",
  av87: "lowballer", av88: "clutch", av89: "copycat", av90: "lowballer",
  av91: "rounder", av92: "wildcard", av93: "gambler", av94: "clutch",
  av95: "streaky", av96: "overshooter", av97: "steady", av98: "gambler",
  av99: "overshooter", av100: "overshooter", av101: "overthinker", av103: "cautious",
  av104: "speedster", av105: "cautious", av108: "rounder", av111: "cautious",
  av112: "overshooter", av114: "overthinker", av116: "joker", av117: "wildcard",
  av118: "cautious", av119: "lowballer", av120: "gambler", av121: "overshooter",
  av122: "clutch", av124: "wildcard", av125: "speedster", av126: "speedster",
  av128: "cautious", av129: "gambler", av130: "steady", av131: "overshooter",
  av132: "steady", av133: "wildcard", av141: "rounder", av142: "speedster",
  av143: "cautious", av144: "wildcard", av145: "joker", av146: "copycat",
  av148: "speedster", av149: "speedster", av150: "speedster", av151: "speedster",
  av152: "speedster", av153: "cautious", av154: "speedster", av155: "wildcard",
  av156: "steady", av157: "gambler", av158: "overshooter", av159: "gambler",
  av160: "lowballer", av161: "steady", av162: "steady", av163: "lowballer",
  av164: "steady", av165: "steady", av166: "cautious", av167: "overthinker",
  av168: "lowballer", av169: "cautious", av170: "rounder", av171: "speedster",
  av172: "cautious", av173: "joker", av174: "joker", av175: "rounder",
  av176: "overshooter", av177: "lowballer", av178: "steady", av179: "joker",
  av180: "speedster", av181: "overthinker", av182: "gambler", av183: "overshooter",
  av184: "speedster", av185: "steady", av186: "clutch", av187: "streaky",
  av189: "gambler", av190: "cautious", av191: "rounder", av192: "gambler",
  av193: "speedster", av194: "overshooter", av195: "gambler", av196: "wildcard",
  av197: "copycat", av198: "cautious", av199: "lowballer", av200: "rounder",
  av201: "rounder", av202: "rounder", av203: "clutch", av204: "rounder",
  av205: "streaky", av206: "steady", av207: "streaky", av208: "streaky",
  av209: "clutch", av210: "joker", av211: "steady", av212: "streaky",
  av213: "rounder", av214: "wildcard", av215: "overthinker", av216: "clutch",
  av217: "clutch", av218: "joker", av219: "rounder", av220: "clutch",
  av221: "copycat", av222: "cautious", av223: "lowballer", av224: "copycat",
  av225: "wildcard", av226: "overshooter", av227: "clutch", av228: "steady",
  av229: "speedster", av230: "copycat", av231: "clutch", av232: "overshooter",
  av233: "steady", av234: "copycat", av235: "overshooter", av236: "joker",
  av237: "copycat", av238: "lowballer", av239: "copycat", av240: "streaky",
  av241: "lowballer", av242: "steady", av243: "speedster", av244: "overshooter",
  av245: "gambler", av246: "overthinker", av247: "copycat", av248: "gambler",
  av249: "lowballer", av250: "wildcard", av251: "overthinker", av252: "joker",
  av253: "copycat", av254: "speedster", av255: "steady", av256: "lowballer",
  av257: "cautious", av258: "cautious", av259: "copycat", av260: "overthinker",
  av261: "wildcard", av262: "speedster", av263: "gambler", av264: "steady",
  av265: "speedster", av266: "joker", av268: "joker", av269: "gambler",
  av270: "gambler", av271: "overshooter", av272: "rounder", av273: "joker",
  av274: "joker", av275: "cautious", av276: "speedster", av277: "rounder",
  av278: "rounder", av279: "joker", av280: "streaky", av281: "copycat",
  av282: "copycat", av283: "wildcard", av284: "clutch", av285: "copycat",
  av286: "steady", av287: "steady", av288: "clutch", av289: "clutch",
  av290: "clutch", av291: "streaky", av292: "lowballer", av293: "copycat",
  av294: "copycat", av295: "overthinker", av296: "steady", av297: "overshooter",
  av298: "joker", av299: "steady", av300: "gambler", av301: "lowballer",
  av302: "streaky", av303: "overshooter", av304: "lowballer", av305: "joker",
  av306: "speedster", av307: "overthinker", av308: "clutch", av309: "cautious",
  av310: "overthinker", av311: "cautious", av312: "overthinker", av313: "gambler",
  av314: "lowballer", av315: "overthinker", av316: "cautious", av317: "lowballer",
  av318: "overthinker", av319: "overthinker", av320: "clutch", av321: "clutch",
  av322: "overthinker", av323: "streaky", av324: "overthinker", av325: "streaky",
  av326: "streaky", av327: "rounder", av328: "rounder", av329: "rounder",
  av330: "gambler", av331: "cautious", av332: "speedster", av333: "wildcard",
  av334: "wildcard", av335: "wildcard", av336: "gambler", av337: "overshooter",
  av338: "cautious",
};

function hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function personalityIdFor(avatarId) {
  const id = String(avatarId || "");
  return PERSONALITY_BY_AVATAR[id] || PERSONALITY_IDS[hash("p:" + id) % PERSONALITY_IDS.length];
}
export const personalityFor = (avatarId) => PERSONALITIES[personalityIdFor(avatarId)];

// Snaps a guess to a "nice" number: steps of 5 / 50 / .5 (half of its power of ten), so 37 becomes 35 and 133 becomes 150.
export function niceNumber(v) {
  if (!(v > 0)) return 0;
  const step = Math.pow(10, Math.floor(Math.log10(v))) / 2;
  return Math.round(Math.max(step, Math.round(v / step) * step) * 1e6) / 1e6;
}

// How strongly a personality bends a bot's guesses (1 = the full values in PERSONALITIES above). Kept well under 1 so a personality
// is a flavour and the accuracy level (Low / Medium / High) still decides how good a bot is: on High every personality lands near
// a Steady bot instead of an Overshooter averaging about 69% against Steady's 80%.
export const PERSONALITY_STRENGTH = 0.4;
const toned = (factor) => 1 + (factor - 1) * PERSONALITY_STRENGTH; // a spread-like factor pulled toward 1
const tonedBias = (bias) => Math.pow(bias, PERSONALITY_STRENGTH);  // a multiplier pulled toward 1
// The spread a personality really plays with (also used for Bluff voters' and Maker Mayhem guessers' noise).
export const effectiveSpread = (personality) => toned((personality || PERSONALITIES.steady).spread);

// The full guess for modes where a bot types a number. ratio is the plain accuracy level's guess divided by the answer.
// ctx (all optional): { round, totalRounds, seed (stable text for this bot), others: [numbers other players already guessed this round] }
export function shapeGuess(answer, ratio, personality, ctx = {}, rand = Math.random) {
  const p = personality || PERSONALITIES.steady;
  let spread = 1, r = ratio;
  if (p === PERSONALITIES.streaky) spread = hash(String(ctx.seed || "") + ":" + Math.floor((Number(ctx.round) || 0) / 3)) % 2 ? 0.6 : 1.5; // a few rounds hot, then a few cold
  if (p === PERSONALITIES.clutch) { const total = Number(ctx.totalRounds) > 0 ? Number(ctx.totalRounds) : 10, done = Math.min(1, (Number(ctx.round) || 1) / total); spread = 1.4 - 0.8 * done; }
  r = 1 + (r - 1) * toned(spread);
  if (p === PERSONALITIES.joker && rand() < 0.1) r *= tonedBias([0.1, 0.3, 3, 10][Math.floor(rand() * 4)]);
  r = Math.max(0, shapeRatio(r, p, rand));
  let guess = answer * r;
  if (p === PERSONALITIES.copycat) {
    const seen = (ctx.others || []).filter((v) => v > 0 && Number.isFinite(v));
    if (seen.length && guess > 0) { const crowd = Math.exp(seen.reduce((t, v) => t + Math.log(v), 0) / seen.length); guess = Math.exp(0.75 * Math.log(guess) + 0.25 * Math.log(crowd)); }
  }
  if (p === PERSONALITIES.rounder) guess = niceNumber(guess);
  return Math.max(0, guess);
}

// ratio = the plain accuracy level's guess divided by the answer. Returns the ratio after the personality.
export function shapeRatio(ratio, personality, rand = Math.random) {
  const p = personality || PERSONALITIES.steady;
  let r = 1 + (ratio - 1) * effectiveSpread(p);
  r *= tonedBias(p.bias);
  if (p === PERSONALITIES.wildcard) r *= toned(0.75 + rand() * 0.6); // 0.75 - 1.35 each round, toned
  return Math.max(0, r);
}

// How long to wait before answering: the plain wait scaled by speed, never past 85% of the round.
export function shapeDelay(baseMs, personality, timerMs) {
  const p = personality || PERSONALITIES.steady;
  return Math.max(250, Math.min(baseMs * p.speed, timerMs * 0.85));
}

// A bot's confidence (0..1) nudged by how much it likes a gamble: a Gambler bets bigger, a Cautious bot holds back.
export function shapeConfidence(confidence, personality) {
  const p = personality || PERSONALITIES.steady;
  return Math.max(0, Math.min(1, confidence + (p.risk - 0.5) * 0.3));
}

// A High/Low partner's miss size (how far past the answer it dares to go), scaled by the personality's spread.
export function shapeMiss(miss, personality) {
  const p = personality || PERSONALITIES.steady;
  return miss * effectiveSpread(p);
}

const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Second Chance: how likely a bot doubles down on its own card instead of tapping someone else's. Steady (risk 0.5)
// keeps the old flat 40%; Gambler (0.95) about 90%, Cautious (0.05) and Overthinker (0.2) almost never.
export function doubleDownChance(personality) {
  const p = personality || PERSONALITIES.steady;
  return clampNum(0.4 + (p.risk - 0.5) * 1.1, 0.05, 0.92);
}
// Bluff the Room maker: the accuracy level's truth chance, scaled by risk. A Gambler lies more, a Cautious bot tells the truth more.
export function bluffTruthChance(base, personality) {
  const p = personality || PERSONALITIES.steady;
  return clampNum(base * (1 + (0.5 - p.risk) * 1.2), 0.03, 0.85);
}
// Waits in Bluff the Room and Maker Mayhem: the plain wait scaled by speed, kept between minMs and maxMs so a bot never stalls a round.
export function botActionDelay(baseMs, personality, minMs, maxMs) {
  const p = personality || PERSONALITIES.steady;
  return Math.round(clampNum(baseMs * p.speed, minMs, maxMs));
}
