// Guard: the name filter never blocks a bot name or a normal name, still blocks the usual bad ones, and names that arrive in a
// room are screened once when the room data comes in (a modified app could send any name).
const fs = require('fs'), vm = require('vm'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); let failed = 0;
const check = (ok, m) => { if (ok) console.log('ok  ', m); else { failed++; console.error('FAIL', m); } };
const code = s.slice(s.indexOf('const AV_NAMEHINT'), s.indexOf('function botNameFor')) + s.slice(s.indexOf('const _rot ='), s.indexOf('const safeDisplayName')) + ';globalThis.out={AV_NAMEHINT,BOT_FIRST,checkName}';
const sb = {}; vm.runInNewContext(code, sb); const { AV_NAMEHINT, BOT_FIRST, checkName } = sb.out;
const blocked = []; let n = 0;
for (const hint of Object.values(AV_NAMEHINT)) { const just = hint[0] === '='; const letter = (just ? hint[1] : hint[0]).toLowerCase(); for (const f of BOT_FIRST[letter] || []) { n++; if (checkName(just ? f : f + ' ' + hint)) blocked.push(f + ' ' + hint); } }
for (const arr of Object.values(BOT_FIRST)) for (const f of arr) { n++; if (checkName(f)) blocked.push(f); }
check(blocked.length === 0, `none of ${n} bot names is blocked` + (blocked.length ? ': ' + blocked.slice(0, 8).join(', ') : ''));
check(['Shit', 'sh1t', 'Ass', 'Hell', 'name@mail.com', '5551234567'].every((t) => checkName(t)), 'bad words and contact info are blocked (including 1337 spelling)');
check(['Class', 'Hello', 'Scunthorpe', 'Assassin', 'Hellen', 'Cumin', 'Raccoon', 'Dan the Man'].every((t) => !checkName(t)), 'ordinary names such as Class, Scunthorpe and Raccoon are not blocked');
check(/pl\.name = roomSafeName\(pl\.name\)/.test(s), 'names in a room are screened when the room data arrives');
if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
console.log('Name screen checks passed');
