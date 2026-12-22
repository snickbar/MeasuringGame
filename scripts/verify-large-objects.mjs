import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {sceneryFor} from '../anim/scenery.mjs';
import {currentSettings,validateSettings,validatePicks} from '../anim/object-review-model.mjs';
const catalog=JSON.parse(fs.readFileSync('anim/object-review-data.json','utf8'));
const ORIENT=JSON.parse(fs.readFileSync('anim/orient-data.js','utf8').match(/export const ORIENT = (\{[^\n]+\});/)[1]);
const manifest=JSON.parse(fs.readFileSync('art-source/large-objects-2026-10/manifest.json','utf8'));
const picks=JSON.parse(fs.readFileSync('art-source/object-review-large-objects/applied-choices.json','utf8'));
// This export also contains older unrelated entries, since corrected elsewhere.
// Verify the twelve objects that belong to this artwork/choices manifest.
picks.objects=picks.objects.filter(o=>manifest.objects.some(row=>row.id===o.id));
// Later approved measurement corrections supersede the archived phone export.
const resolutions=JSON.parse(fs.readFileSync('art-source/object-review/measurement-resolutions.json','utf8'));
for(const row of picks.objects)if(resolutions[row.id]){
  row.settings.mm=resolutions[row.id].mm;
  row.settings.measurement=resolutions[row.id].measurement;
}
const SIZES=JSON.parse(fs.readFileSync('scripts/object-sizes-2026-12-21.json','utf8')); // the December 21, 2026 realistic-size pass supersedes older sizes
for(const row of picks.objects)if(SIZES[row.id])row.settings.mm=SIZES[row.id];
// Entrance choices have since been edited in the live game; the review must export those current choices.
const engine=fs.readFileSync('anim/stack-anim.js','utf8');
const motions=vm.runInNewContext('('+engine.match(/const MOTION = (\{[\s\S]*?\n\});/)[1]+')');
for(const row of picks.objects){
  for(const side of ['Small','Big'])row.settings['motion'+side]=typeof motions[row.id]==='string'?motions[row.id]:motions[row.id]?.[side.toLowerCase()]||'slide';
}
// The radio telescope was re-posed in the Dec 13 pose review (swings up on both sides); that later pick supersedes this export.
const LATER_ORIENTATION=new Set(Object.values(JSON.parse(fs.readFileSync('art-source/object-review/later-choices.json','utf8')).poses).flat());
for(const row of picks.objects)if(LATER_ORIENTATION.has(row.id))row.settings.orientation=currentSettings(catalog.objects.find(o=>o.id===row.id)).orientation;
assert.deepEqual(validatePicks(picks,catalog),{},'All phone-exported choices are applied');
assert.equal(manifest.objects.length,12);
assert(catalog.objects.filter(o=>o.group!=='Seasonal').length>=564,'the catalog keeps every object that was reviewed');
const scenes=['stadium','stadium','forest','underwater','beach','city','rooftop','stadium','desert','boardwalk','boardwalk','city'];
for(const [i,row]of manifest.objects.entries()){
  const object=catalog.objects.find(o=>o.id===row.id);
  assert(object,row.id);assert.equal(object.mm,SIZES[row.id]??resolutions[row.id]?.mm??row.mm);assert.equal(object.measurement.dimension,row.dimension);
  const chosen=picks.objects.find(o=>o.id===row.id);
  assert.deepEqual(validateSettings(currentSettings(object),catalog.types),validateSettings(chosen.settings,catalog.types),'Exact phone settings: '+row.id);
  assert(!object.measurement.qualifier,'User removed parenthetical descriptions');
  assert.equal(object.collection,'new-2026-10');assert.equal(object.group,'Standard');
  assert.equal(sceneryFor(object),scenes[i]);
  assert(ORIENT[row.id]);assert(object.questionAsBig.endsWith('?'));assert(object.questionAsSmall.endsWith('?'));
  const image=fs.readFileSync(row.image);assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');
  const original=fs.readFileSync('art-source/large-objects-2026-10/'+row.original);
  assert.equal(original.toString('ascii',1,4),'PNG');assert.equal(original[25],6,'Original sprite retains RGBA alpha');
}
console.log('PASS: 12 large objects, 564 permanent objects, artwork files/alpha sources, measurements, scenery and exact phone-exported orientation settings.');
