// The monthly flair layer is scaled and placed with inline styles. A style sheet that happens to use the same class name
// (it once clashed with the Mayhem card badge ".mm-flair", whose animation replaced the scale) breaks the circling in games.
import fs from 'node:fs';
const page = fs.readFileSync('index.html', 'utf8');
const m = /function mmFlairPlay[\s\S]*?host\.className = "([^"]+)"/.exec(page);
if (!m) { console.error('mmFlairPlay host class not found'); process.exit(1); }
const own = m[1].split(' ').filter((c) => c !== 'flair-layer');
const sheets = fs.readdirSync('anim').filter((f) => f.endsWith('.css')).map((f) => 'anim/' + f);
const css = sheets.map((f) => fs.readFileSync(f, 'utf8')).join('\n') + page.slice(0, page.indexOf('</style>'));
const clash = own.filter((c) => new RegExp('\\.' + c.replace(/-/g, '\\-') + '(?![\\w-])').test(css));
if (clash.length) { console.error('The monthly flair layer class is also styled elsewhere: ' + clash.join(', ')); process.exit(1); }
console.log('monthly flair layer class "' + own.join(' ') + '" is not styled anywhere else');
