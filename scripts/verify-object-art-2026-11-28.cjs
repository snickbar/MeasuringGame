const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const source=fs.readFileSync('index.html','utf8'),spec=JSON.parse(fs.readFileSync('scripts/object-art-2026-11-28.json','utf8'));
const array=name=>source.match(new RegExp('  const '+name+' = (\\[[\\s\\S]*?\\n  \\]);'))[0];
const ctx=vm.createContext({});
vm.runInContext(array('OBJECTS')+'\n'+source.slice(source.indexOf('  const BATCH3_DEFS = ['),source.indexOf('  const RELATIVE_MIN_RATIO ='))+'\n'+array('FANTASY_OBJECT_DEFS')+'\nconst FANTASY_OBJECTS=FANTASY_OBJECT_DEFS.map(d=>({id:d[0]}));\n'+array('WORLDS')+'\n'+source.slice(source.indexOf('  const RETRO_EXISTING ='),source.indexOf('  const DAILY_TZ ='))+'\nglobalThis.result={objects:OBJECTS,defs:BATCH3_DEFS,worlds:WORLDS};',ctx);
const {objects,defs,worlds}=JSON.parse(JSON.stringify(ctx.result)),byId=new Map(objects.map(o=>[o.id,o]));
assert.equal(byId.size,objects.length,'No duplicate game objects');assert.equal(spec.objects.length,99);
const review=JSON.parse(fs.readFileSync('anim/object-review-data.json','utf8')).objects;
const orient=JSON.parse(fs.readFileSync('anim/orient-data.js','utf8').match(/ORIENT = (\{[^\n]*\});/)[1]);
const motions=vm.runInNewContext('('+fs.readFileSync('anim/stack-anim.js','utf8').match(/const MOTION = (\{[\s\S]*?\n\});/)[1]+')');
for(const expected of spec.objects){
 const o=byId.get(expected.id);assert(o,expected.id);assert.equal(o.name,expected.name);assert.equal(o.mm,expected.mm);assert.equal(o.plural,expected.plural);assert.equal(o.batchDimension,expected.dimension);assert.equal(!!o.properNoun,expected.properNoun);
 assert.equal(o.image,'items/'+expected.id+'.webp');assert(fs.existsSync(o.image),o.image);
 assert.equal(motions[o.id],expected.motion,'Declared entrance '+o.id);
 assert.deepEqual(orient[o.id],expected.orientation||{rot:0,flip:false,leanL:'none',leanR:'none',mirR:false},'Approved orientation '+o.id);
 assert.deepEqual(worlds.filter(w=>w.ids.includes(o.id)).map(w=>w.id).sort(),[...expected.worlds].sort(),'World assignments '+o.id);
 const exported=review.find(r=>r.id===o.id);assert(exported);assert.equal(exported.collection,'new-2026-11-28');assert.equal(exported.measurement.dimension,expected.dimension);assert.equal(exported.mm,expected.mm);
 if(expected.runtimeSha256)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(o.image)).digest('hex'),expected.runtimeSha256,'Correct approved picture '+o.id);
}
assert.equal(review.filter(o=>o.collection==='new-2026-11-28').length,99);
assert.equal(spec.objects.find(o=>o.number===53).source,'golden-film-award-statuette-v2.png');assert.equal(spec.objects.find(o=>o.number===89).source,'lucy-the-elephant-v2.png');
console.log('PASS 99 unique approved artwork assignments, measurements, entrances, approved poses, Worlds and latest-review collection.');
