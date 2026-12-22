// Run with node scripts/verify-measurements.cjs. Evaluates only data and pure question helpers.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const arraySource = name => {
  const match = html.match(new RegExp('const ' + name + ' = (\\[[\\s\\S]*?\\n  \\]);'));
  assert(match, 'Missing ' + name);
  return `const ${name} = ${match[1]};`;
};
const measurementStart = html.indexOf('  const MEASUREMENT_GROUPS = {');
const measurementEnd = html.indexOf('\n', html.indexOf('  const OBJECT_BY_ID = ', measurementStart));
const helpersStart = html.indexOf('  function articleFor(obj)');
const helpersEnd = html.indexOf('  // Items with two pictures', helpersStart);
const dailyStart = html.indexOf('  function dailyQuestionFor(c)');
const dailyEnd = html.indexOf('\n  // ---- DOM refs', dailyStart);
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext([
  ...['OBJECTS','HOLIDAY_OBJECT_DEFS','FANTASY_OBJECT_DEFS'].map(arraySource),
  'const HOLIDAY_OBJECTS = HOLIDAY_OBJECT_DEFS.map(d => ({id:d[1],name:d[2],plural:d[3],mm:d[4]}));',
  'const FANTASY_OBJECTS = FANTASY_OBJECT_DEFS.map(d => ({id:d[0],name:d[1],plural:d[2],mm:d[3],properNoun:!!d[5]}));',
  html.slice(measurementStart, measurementEnd),
  html.slice(helpersStart, helpersEnd),
  html.slice(dailyStart, dailyEnd),
  'globalThis.api = {ALL_OBJECTS,OBJECT_BY_ID,MEASUREMENT_GROUPS,MEASUREMENT_DETAILS,MEASUREMENT_TYPES,measurementQuestionPrompt,dailyQuestionFor};',
].join('\n'), sandbox);
const {ALL_OBJECTS: all, OBJECT_BY_ID: objects, MEASUREMENT_GROUPS: groups, MEASUREMENT_DETAILS: details, MEASUREMENT_TYPES: types, measurementQuestionPrompt: prompt, dailyQuestionFor: question} = sandbox.api;
assert.equal(all.length, 746);
assert.equal(objects.size, 746);
for(const [id,mm,dimension]of [['cherry',25,'diameter'],['mouse',180,'length'],['spinning-top',100,'height'],['toy-jack',30,'width'],['seal',1500,'length'],['satellite',21000,'width'],['crab',300,'width'],['tumbleweed',600,'diameter'],['spaghetti-strainer',250,'diameter'],['soup-ladle',300,'length'],['piggy-bank',150,'length'],['cupcake',70,'height'],['sushi-piece',50,'length'],['red-spotted-mushroom',100,'height'],['fishbowl',250,'height'],['diving-helmet',450,'height'],['tape-measure',80,'width'],['paint-palette',300,'length'],['snowflake',20,'diameter'],['water-drop',5,'height'],['meteorite',250,'length'],['asteroid',490000,'diameter']]){
  assert.equal(objects.get(id).mm,mm,id);assert.equal(objects.get(id).measurement.dimension,dimension,id);
}
const ids = new Set();
for (const [dimension, members] of Object.entries(groups)) {
  assert(types[dimension]);
  for (const id of members) { assert(objects.has(id), 'Unknown measurement ID: '+id); assert(!ids.has(id), 'Duplicate dimension assignment: '+id); ids.add(id); }
}
// Batch 3 objects are kept in their own list, which this check does not load as playable objects.
const batch3 = new Set([...html.slice(html.indexOf('  const BATCH3_DEFS = ['), html.indexOf('  const BATCH3_IMAGE_IDS')).matchAll(/^\s*\["([\w-]+)"/gm)].map(m => m[1]));
assert(batch3.size > 100, 'Batch 3 list found');
for (const id of Object.keys(details)) assert(objects.has(id) || batch3.has(id), 'Unknown detail ID: '+id);
for (const [id, mm] of Object.entries({'t-rex':4600,'statue-of-liberty':93000,shuttlecock:85,'baseball-bat':840,necktie:500,mailbox:1400,earbuds:1200,'earbuds-case':60,'grand-canyon':1857000,rainbow:6000000,'soccer-goal':7320,'boeing-737':39500})) assert.equal(objects.get(id).mm, mm, id);
assert.equal(objects.get('t-rex').measurement.dimension,'height');
assert.equal(objects.get('countdown-sign').measurement.dimension,'width');
assert.equal(objects.get('countdown-sign').mm,300,'handheld signboard width, excluding its handle');
assert(!objects.get('rabbit').measurement.qualifier,'rabbit note was removed on request');
assert(!objects.get('pearl-necklace').measurement.qualifier,'pearl necklace note was removed on request');
assert.equal(objects.get('pearl-necklace').mm,450);
assert.equal(objects.get('egg-basket').name,'Easter egg carton','preserve the existing saved object ID');
assert.equal(objects.get('egg-basket').mm,160);
assert.equal(objects.get('heart').name,'heart-shaped lollipop');
assert.equal(objects.get('heart').mm,150);
assert.equal(objects.get('heart').measurement.dimension,'length');
assert(!objects.get('heart').measurement.qualifier,'heart note was removed on request');
assert.equal(objects.get('shipping-container').mm,12192,'40-foot shipping container');
assert.equal(question({unitId:'deer',targetId:'shipping-container'}).answer,12192/1800);
assert(prompt(objects.get('penny'),objects.get('t-rex')).endsWith('height of a T. rex?'));
assert.equal(objects.get('earbuds').name, 'wired earbuds');
assert.equal(objects.get('earbuds-case').name, 'wireless earbuds case');
assert.equal(objects.get('necktie').name, 'tied necktie');
assert.equal(objects.get('baseball-bat').name, 'adult baseball bat');
const example = question({unitId:'earbuds',targetId:'grand-canyon'});
assert.equal(example.prompt, 'How many wired earbuds long is the depth of the Grand Canyon?');
assert.equal(example.answer, 1857000 / 1200);
assert(prompt(objects.get('penny'),objects.get('soccer-goal')).includes('the width of a soccer goal?'));
assert(prompt(objects.get('penny'),objects.get('statue-of-liberty')).includes('the height of the Statue of Liberty (including the pedestal)'));
assert(prompt(objects.get('penny'),objects.get('earbuds')).includes('of wired earbuds'));
assert(prompt(objects.get('penny'),objects.get('rubiks-cube')).includes('edge length'));
assert(prompt(objects.get('penny'),objects.get('mailbox')).includes('including the above-ground post'));
// Things that read wrong with a plain "a": pairs, one-of-a-kind landmarks, and names said with a vowel sound.
for(const [id,end] of Object.entries({'driftwood':'of a piece of driftwood?','headphones':'of a pair of headphones?','scissors':'of a pair of scissors?','novelty-glasses':'of a pair of oversized novelty glasses?','great-wall-of-china':'of the Great Wall of China?','hollywood-sign':'of the Hollywood Sign?','parthenon':'of the Parthenon?','petronas-towers':'of the Petronas Towers?','petra-treasury':'of the Petra Treasury?','loch-ness-monster':'of the Loch Ness Monster?'}))
  assert(prompt(objects.get('penny'),objects.get(id)).endsWith(end),id);
assert(prompt(objects.get('penny'),{...objects.get('car'),id:'suv-test',name:'SUV'}).endsWith('of an SUV?'));
assert.equal(objects.get('hamburger').measurement.dimension,'height');
let pairs = 0;
for (let i=0;i<all.length;i++) {
  const a=all[i]; assert(Number.isFinite(a.mm)&&a.mm>0); assert(types[a.measurement.dimension],a.id);
  for(let j=i+1;j<all.length;j++) {
    const [unit,target]=a.mm<=all[j].mm?[a,all[j]]:[all[j],a];
    const q=question({unitId:unit.id,targetId:target.id});
    assert.equal(q.answer,target.mm/unit.mm);
    assert(!/undefined|NaN|\[object Object\]/.test(q.prompt),q.prompt);
    assert(q.prompt.endsWith('?'));
    assert(q.prompt.includes(`the ${types[target.measurement.dimension].noun} of `));
    pairs++;
  }
}
assert.equal((html.match(/prompt: measurementQuestionPrompt\(unit, target\)/g)||[]).length, 2);
assert(html.includes('return dailyQuestionFor({ unitId: p.u, targetId: p.t });'));
assert(html.includes('dailyQuestionFor({ unitId: p.u.id, targetId: p.t.id })'));
// Syntax-check all inline scripts without starting Firebase or loading the browser app.
for(const [i,m]of [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!m[1].includes('src=')).entries()) {
  const temp=path.join(require('os').tmpdir(),`measuringgame-measurement-syntax-${process.pid}-${i}.mjs`);
  try { fs.writeFileSync(temp,m[2]); require('child_process').execFileSync(process.execPath,['--check',temp]); }
  finally { if(fs.existsSync(temp))fs.unlinkSync(temp); }
}
console.log(`PASS: ${all.length} object definitions, ${pairs.toLocaleString()} pair prompts/ratios, requested corrections, preserved values, dimension coverage and inline script syntax.`);
console.log('Example: '+example.prompt);
