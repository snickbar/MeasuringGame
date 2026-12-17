import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {currentSettings,validateSettings,validatePicks} from '../anim/object-review-model.mjs';
import {measurementQuestionPrompt} from '../anim/object-review-prompts.mjs';
import {liveBatch2Id} from '../anim/object-batch2-ids.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../anim/object-review-data.json',import.meta.url)));
const objects=new Map(data.objects.map(o=>[o.id,o]));assert(objects.size>=902,"catalog keeps every reviewed object");
const approved=JSON.parse(fs.readFileSync(new URL('../art-source/object-batch2-2026-11-06/approved-choices.json',import.meta.url)));
for(const row of approved.objects){
 const o=objects.get(liveBatch2Id(row.id));assert(o,row.id);
 // The November swap (Dec 10) moved the wild turkey into the Thanksgiving pack.
 if(o.id==='wild-turkey')assert.equal(o.pack,'thanksgiving');else assert.equal(o.group,'Standard');

}
const monthlyArt=JSON.parse(fs.readFileSync(new URL('../art-source/monthly-expansion-55/requested-prompts.json',import.meta.url)));
assert.equal(data.objects.filter(o=>o.monthlyExpansion).length,55);
for(const row of monthlyArt)assert.equal(objects.get(row.file.slice(6,-5)).monthlyExpansion,true);
// Review exports follow the current saved game choices, including later edits.
const orient=JSON.parse(fs.readFileSync(new URL('../anim/orient-data.js',import.meta.url),'utf8').match(/ORIENT = (\{[^\n]*\});/)[1]);
const engine=fs.readFileSync(new URL('../anim/stack-anim.js',import.meta.url),'utf8');
const motion=vm.runInNewContext('('+engine.match(/const MOTION = (\{[\s\S]*?\n\});/)[1]+')');
const latestChoices={};
for(const file of ['object-choices-2026-11-28.json','object-choices-2026-12-02.json']){
 const choices=JSON.parse(fs.readFileSync(new URL('./'+file,import.meta.url),'utf8'));
 for(const [id,choice] of Object.entries(choices.drafts))latestChoices[id]={...latestChoices[id],...choice};
}
// Later picks (later-choices.json) supersede these uploads.
const later=JSON.parse(fs.readFileSync(new URL('../art-source/object-review/later-choices.json',import.meta.url),'utf8'));
const laterPose=new Set(Object.values(later.poses).flat()),laterEntrance=new Set(Object.values(later.entrances).flat());
for(const id of laterPose)if(latestChoices[id])delete latestChoices[id].orient;
for(const id of laterEntrance)if(latestChoices[id])delete latestChoices[id].motion;
for(const [id,choice] of Object.entries(latestChoices)){
 assert(objects.has(id),'Uploaded choice has a live object '+id);
 if(choice.orient)assert.deepEqual(orient[id],choice.orient,'Uploaded orientation '+id);
 if(choice.motion)assert.equal(motion[id],choice.motion==='auto'?undefined:choice.motion,'Uploaded entrance '+id);
}
const fallback=vm.runInNewContext('('+engine.match(/const ORIENT_DEFAULT = ([^;]+);/)[1]+')');
for(const o of data.objects){
 assert.equal(JSON.stringify(o.orientation),JSON.stringify(orient[o.id]||fallback),'Current saved pose '+o.id);
 for(const side of ['Small','Big'])assert.equal(o['motion'+side],typeof motion[o.id]==='string'?motion[o.id]:motion[o.id]?.[side.toLowerCase()]||'slide','Current entrance '+o.id);

  validateSettings(currentSettings(o),data.types);
  assert(fs.existsSync(new URL('../'+o.image,import.meta.url)),o.id);
  assert.equal(measurementQuestionPrompt(objects.get('penny'),o),o.questionAsBig,o.id);
  assert.equal(measurementQuestionPrompt(o,objects.get('eiffel-tower')),o.questionAsSmall,o.id);
}
const payload={type:'size-em-up-object-picks',version:1,objects:data.objects.map(o=>({id:o.id,settings:currentSettings(o)}))};
assert.deepEqual(validatePicks(payload,data),{});
payload.objects[0].settings.orientation.flip=!payload.objects[0].settings.orientation.flip;
assert.equal(Object.keys(validatePicks(payload,data)).length,1);
assert.throws(()=>validatePicks({...payload,reviewedIds:'ant'},data));
assert.throws(()=>validatePicks({...payload,reviewedIds:['ant','ant']},data));
assert.throws(()=>validatePicks({...payload,reviewedIds:['missing']},data));
assert.equal(Object.keys(validatePicks({...payload,reviewedIds:['ant']},data)).length,1);
for(const corrupt of [p=>p.objects.push(p.objects[0]),p=>p.objects[0].id='missing',p=>p.objects[0].settings.mm=0,p=>p.objects[0].settings.measurement.dimension='area',p=>p.objects[0].settings.orientation.rot=13,p=>p.objects[0].settings.orientation.flip='false',p=>p.objects[0].settings.motionBig='teleport',p=>p.objects[0].settings.measurement.qualifier='x'.repeat(201)]){
  const copy=structuredClone(payload);corrupt(copy);assert.throws(()=>validatePicks(copy,data));
}
console.log(`PASS: all ${objects.size} current settings and exact game prompts; full export round-trip; invalid/duplicate IDs, values, dimensions, rotations and motions rejected.`);
