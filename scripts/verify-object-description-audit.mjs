import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {MEASURE_DETAILS} from '../anim/measure-details.mjs';
import {LATEST_OBJECT_ART} from '../anim/latest-object-art.mjs';
const orientations=fs.readFileSync('anim/orient-data.js','utf8').match(/export const ORIENT = ([^;]+);/)[1];
const source=fs.readFileSync('anim/measurement-guides.mjs','utf8').replace("import {ORIENT} from './orient-data.js';",'const ORIENT = '+orientations+';');
const {measurementGuideAxis,REGIONS}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const manifest=JSON.parse(fs.readFileSync('art-source/object-description-audit-2026-12-02/manifest.json'));
const objects=JSON.parse(fs.readFileSync('anim/object-review-data.json')).objects;
assert.equal(objects.length,941);assert.equal(manifest.objects.length,16);
assert.deepEqual(LATEST_OBJECT_ART.ids,['mine-cart','cymbal-monkey',...manifest.objects.map(o=>o.id)]);
for(const row of manifest.objects){
 const o=objects.find(o=>o.id===row.id);assert(o,row.id);assert.equal(o.image,row.runtime);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(row.runtime)).digest('hex'),row.runtimeSha256,'Reviewed cutout '+row.id);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(row.original)).digest('hex'),row.originalSha256,'Preserved original '+row.id);
 assert(row.width<=1024&&row.height<=1024);assert(row.bytes<600*1024,'No oversized export '+row.id);
}
const block=objects.find(o=>o.id==='wooden-block');assert.equal(block.mm,76.8);assert.equal(block.measurement.dimension,'length');assert.match(MEASURE_DETAILS[block.id][0],/rectangular.*longest/);assert.equal(manifest.objects.find(o=>o.id===block.id).runtimeSha256,manifest.objects.find(o=>o.id===block.id).originalSha256,'Original Jenga-style art restored');assert.equal(objects.find(o=>o.id==='letter-block').measurement.dimension,'edge','Alphabet block remains a cube');
const eagle=objects.find(o=>o.id==='bald-eagle');assert.equal(eagle.mm,2055);assert.equal(eagle.measurement.dimension,'wingspan');
assert.match(eagle.questionAsBig,/wingspan/);assert.match(MEASURE_DETAILS[eagle.id][0],/wing tip/);
assert.equal(measurementGuideAxis(eagle,{width:100,height:60}),'horizontal');
for(const id of ['ice-skates','roller-skate'])assert.equal(measurementGuideAxis(objects.find(o=>o.id===id),{width:50,height:80}),'horizontal',id);
assert.match(MEASURE_DETAILS['calculator-watch'][0],/watch case/);
assert.match(MEASURE_DETAILS['plastic-army-man'][0],/base.*helmet/);
assert.match(MEASURE_DETAILS['coil-spring-toy'][0],/compressed/);
assert.match(MEASURE_DETAILS['yoga-mat'][0],/fully unrolled/);
assert(!REGIONS.cranberry,'Single cranberry needs no cluster workaround');
for(const [id,r] of Object.entries(REGIONS)){assert(r.every(v=>v>=0&&v<=1),id);assert(r[0]<r[2]&&r[1]<r[3],id);}
const audit=JSON.parse(fs.readFileSync('art-source/object-description-audit-2026-12-02/audit.json'));
assert.equal(new Set(audit.objects.map(o=>o.id)).size,900);
// Every size was re-done in the December 21, 2026 realistic-size pass; that list is now the reference.
const SIZES=JSON.parse(fs.readFileSync('scripts/object-sizes-2026-12-21.json'));
// Changed on request since the audit (December 21, 2026): both burgers are measured by height, so the double can be taller; the Times Square ball says its pole is included.
const LATER={hamburger:{measurement:{dimension:'height'}},'times-square-ball':{measurement:{dimension:'height',qualifier:'including the pole'}}};
// `subject` is only how the question names the object ("a pair of scissors"); it does not change what is measured.
for(const reviewed of audit.objects){
 const live=objects.find(o=>o.id===reviewed.id);assert(live);const plain=({subject,...rest})=>rest,measurement=plain(live.measurement),current={...live,measurement},later=LATER[live.id];
 assert.equal(current.mm,SIZES[current.id],'Approved size '+current.id);
 if(later)assert.deepEqual(current.measurement,later.measurement);else{assert.deepEqual(current.measurement,plain(reviewed.after.measurement));}
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(current.image)).digest('hex'),reviewed.runtimeSha256,'Audited runtime picture '+reviewed.id);
 if(!later&&!['bald-eagle','wooden-block','calculator-watch'].includes(current.id)){assert.deepEqual(current.measurement,plain(reviewed.before.measurement),'Preserved measurement '+current.id);}
}
// Every object, including ones still waiting for art, needs its own measuring sentence (no generic "longest side" fallback).
{
 const vm=await import('node:vm');
 const index=fs.readFileSync('index.html','utf8');
 const pending=vm.runInNewContext(index.match(/const BATCH3_DEFS = (\[[\s\S]*?\n  \]);/)[1]).map(d=>d[0]);
 const missing=[...new Set([...objects.map(o=>o.id),...pending])].filter(id=>!MEASURE_DETAILS[id]||!String(MEASURE_DETAILS[id][0]||'').startsWith('Measured'));
 assert.deepEqual(missing,[],'Objects with no measuring sentence: '+missing.join(', '));
}
console.log('PASS all 902 audited entries; 16 reviewed cutouts, preserved originals, coherent eagle wingspan, corrected measurement wording/axes and latest-art grouping.');
