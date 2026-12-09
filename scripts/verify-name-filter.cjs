// Guard: the name screen blocks the usual bad words even when they are spelled with spaces, symbols, repeated letters or look-alike
// letters from other alphabets, and still lets ordinary names through (Scunthorpe, Assassin, Shiitake, Peacock...). The blocked examples are
// stored ROT13 so this file is not a wall of slurs. Run: npm run test:name-filter
const fs = require('fs'), vm = require('vm'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const rot = (t) => t.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); });
const code = s.slice(s.indexOf('const _rot ='), s.indexOf('const safeDisplayName')) + ';globalThis.out = { checkName };';
const sb = {}; vm.runInNewContext(code, sb); const { checkName } = sb.out;
const BLOCKED = ["s h p x", "s.h.p.x", "s_h_p_x", "shhhpx", "ƒhpx", "sսpx", "sυpx", "ｆｕｃｋ", "cuhpx", "sipx", "a v t t r e", "a1tt3e", "aіttre", "fu1g", "f u v g", "fuvvg", "ohyyfuvg", "fuvgurnq", "fuvggl", "nffubyr", "qhzonff", "n$$ubyr", "o1gpu", "ovgpu", "onfgneq", "qvpx", "q1px", "qvpxurnq", "pbpx", "cravf", "intvan", "obbof", "gvgf", "frk", "frkl", "ahqr", "nany", "nahf", "znfgheongr", "xlf", "xvyylbhefrys", "fhvpvqr", "urvy", "fvrt urvy", "fjnfgvxn", "yvogneq", "fcnm", "juber", "ju0er", "ubr", "gubg", "fyhggl", "phzqhzc", "phzzvat", "chffl", "c h f f l", "ergneqrq", "encvfg", "e4cr", "phag", "p h a g", "xvxr", "x1xr", "puvax", "tbbx", "cnxv", "pbba", "cbea", "c0ea", "uragnv", "zvys", "unaqwbo", "evzwbo", "pyvg", "gjng", "jnax", "jnaxre", "cevpx", "obyybpxf", "nefr", "nefrubyr", "zbgureshpxre", "fgsh", "jgs", "spx", "shx", "shp", "spx h", "ovngpu", "fu!g", "n55", "sh px", "1488", "anmv", "a4mv", "wvunq", "tnl", "kkk", "zs", "nmm", "fuv g", "fu v g", "sh px", "s hp x", "av tt re"];
const ALLOWED = ["Ollie Owl", "Scunthorpe", "Raccoon", "Classic", "Assistant", "Bassist", "Shiitake", "Shih Tzu", "Cocktail", "Peacock", "Hancock", "Dickens", "Grape", "Therapist", "Assassin", "Massive", "Hello", "Shell", "Class", "Passion", "Compass", "Analyst", "Banana", "Cumberland", "Essex", "Sussex", "Middlesex", "Sextant", "Basement", "Skate", "Pass", "Glass", "Grass", "Brass", "Mass", "Bass", "Eva", "Enzo", "Titan", "Titanic", "Tiger", "Hitchcock", "Cucumber", "Cumin", "Seashell", "Canal", "Penguin", "Peanut", "Hoedown", "Homework", "Japan", "Japanese", "Jackal", "Jackpot", "Heidi", "Heinz", "Heiligenstadt", "Fukushima", "Mongoose", "Mongolia", "Cockatoo", "Rooster", "Prickly Pear", "Scrape", "Escape", "Ape", "Nudge", "Bitcoin", "Bitter", "Dumbo", "Dumbledore", "Hello Kitty", "Mr Bean", "Fish It", "Bass Hit", "Oh No", "Go Go", "Sam I Am", "Mr Ed", "Pa Pa", "Ho Ho Ho", "Ai", "A B C"];
const missed = BLOCKED.map(rot).filter((n) => !checkName(n));
const wrong = ALLOWED.filter((n) => checkName(n));
let failed = 0;
if (missed.length) { failed++; console.error('FAIL ' + missed.length + ' of ' + BLOCKED.length + ' blocked examples were let through (ROT13): ' + missed.map(rot).join(' | ')); } else console.log('ok   all ' + BLOCKED.length + ' blocked examples are blocked');
if (wrong.length) { failed++; console.error('FAIL innocent names blocked: ' + wrong.join(' | ')); } else console.log('ok   none of ' + ALLOWED.length + ' ordinary names is blocked');
if (failed) process.exit(1);
console.log('Name filter checks passed');
