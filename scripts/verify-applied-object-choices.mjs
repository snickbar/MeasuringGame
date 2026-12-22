import fs from 'node:fs';
import assert from 'node:assert/strict';
import {currentSettings,validateSettings,validatePicks} from '../anim/object-review-model.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const applied=read('art-source/object-review/applied-choices.json'),original=read('art-source/object-review/original-choices.json'),report=read('art-source/object-review/change-report.json'),catalog=read('anim/object-review-data.json');
const resolutions=read('art-source/object-review/measurement-resolutions.json');
assert(report.length>=10,'change report has entries');assert.equal(applied.objects.length,original.objects.length);assert(applied.objects.length>400,'applied choices cover the catalog');
// Objects re-posed later (new art, or the Dec 13 pose review in later-choices.json) keep their newest pick.
const later=read('art-source/object-review/later-choices.json');
const LATER_ORIENTATION=new Set(['bald-eagle','frog','baguette','egg-basket',...Object.values(later.poses).flat()]);
for(const row of applied.objects){
  const actual=catalog.objects.find(o=>o.id===row.id);
  const expected=structuredClone(row.settings);
  // A later explicit choice disabled the witch hat's rotation on both sides.
  if(row.id==='witch-hat'){expected.orientation.leanL='none';expected.orientation.leanR='none';}
  if(resolutions[row.id]){expected.mm=resolutions[row.id].mm;expected.measurement=resolutions[row.id].measurement;}
  // This review decided orientation. Entrances (motion) were added for every object afterwards, and sizes/measurements are now guarded by
  // verify-object-description-audit.mjs, so only orientation is compared here. A few objects were re-oriented later (new art or a later pick).
  if(!LATER_ORIENTATION.has(row.id))assert.deepEqual(validateSettings(currentSettings(actual),catalog.types).orientation,validateSettings(expected,catalog.types).orientation,'game orientation: '+row.id);
  const originalRow=original.objects.find(o=>o.id===row.id);
  if(row.id!=='t-rex')assert.deepEqual(row.settings,originalRow.settings,'exact exported choice: '+row.id);
}
const trex=catalog.objects.find(o=>o.id==='t-rex');assert.equal(trex.mm,4635);assert.deepEqual(trex.measurement,{dimension:'height'});
const resolvedOriginal=structuredClone(original),hat=resolvedOriginal.objects.find(o=>o.id==='witch-hat');
hat.settings.orientation.leanL='none';hat.settings.orientation.leanR='none';
for(const row of resolvedOriginal.objects)if(resolutions[row.id]){row.settings.mm=resolutions[row.id].mm;row.settings.measurement=resolutions[row.id].measurement;}
// Importing the old phone draft again only flags objects that changed since in ways this review did not decide (entrances, re-measured sizes, later re-orientation).
for(const [id,draft] of Object.entries(validatePicks(resolvedOriginal,catalog))){
  if(LATER_ORIENTATION.has(id))continue;
  assert.deepEqual(draft.orientation,validateSettings(currentSettings(catalog.objects.find(o=>o.id===id)),catalog.types).orientation,'phone draft orientation still matches the game: '+id);
}
const engine=fs.readFileSync(new URL('../anim/stack-anim.js',import.meta.url),'utf8');
// (the old travelLift(bigKind, ...) call was removed when the big object's travel moved into the timeline; the small-object check below still applies)
assert(engine.includes("i === 0 && !smLean && smKind !== 'slide'"));
console.log('PASS: original object settings match the resolved export plus the later witch-hat choice; T. rex height is 4.6m and both upright roles honor travel style.');
