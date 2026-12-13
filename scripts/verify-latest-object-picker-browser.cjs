const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const spec=JSON.parse(fs.readFileSync('art-source/object-description-audit-2026-12-02/manifest.json','utf8')),objects=JSON.parse(fs.readFileSync('anim/object-review-data.json','utf8')).objects;
const changedChoices=['mine-cart','cymbal-monkey',...JSON.parse(fs.readFileSync('art-source/object-review/choices-2026-12-02-report.json','utf8')).changes.map(o=>o.id)];
const latestIds=JSON.parse(fs.readFileSync('anim/latest-object-art.mjs','utf8').match(/LATEST_OBJECT_ART = ([\s\S]*);/)[1]).ids;
const savedOrientations=JSON.parse(fs.readFileSync('anim/orient-data.js','utf8').match(/export const ORIENT = (\{.*\});/)[1]);
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><style>body{margin:12px;font:16px system-ui;background:#fff8ec;color:#302516}.dbg-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.dbg-input{font:inherit;box-sizing:border-box;min-height:40px}.dbg-btn{padding:10px}.dbg-label{font-weight:bold}.dbg-note{font-size:14px}</style><main></main><script type="module">
import {buildObjectPicker} from './anim/object-picker.mjs';import * as real from './anim/stack-anim.js';
const objects=${JSON.stringify(objects)};
window.originalDrafts={ant:{orient:{rot:90,flip:true,leanL:'none',leanR:'none',mirR:true}},'lucy-the-elephant':{orient:{rot:90,flip:false,leanL:'none',leanR:'none',mirR:false}}};
localStorage.removeItem('object-picker-drafts-v1-sent');localStorage.setItem('object-picker-drafts-v1',JSON.stringify(originalDrafts));localStorage.setItem('object-picker-drafts-v1-last','eiffel-tower');
Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copied=text}}});
document.querySelector('main').append(buildObjectPicker({objects,loadAnim:async()=>real}));window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:1000,out:'output/latest-object-picker',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 const ids=await evaluate("[...document.querySelector('select[aria-label=Object]').options].map(o=>o.value)");assert.deepEqual(ids,latestIds);
 assert.equal(await evaluate("document.querySelector('select[aria-label=Show]').value"),'latest');
 assert((await evaluate("document.querySelector('select[aria-label=Show]').selectedOptions[0].textContent")).includes('December 2'),'latest-art label follows the active review batch');
 assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),latestIds[0],'old selection cannot hide the new batch');
 assert(await evaluate("[...document.querySelector('select[aria-label=Object]').options].every(o=>o.textContent.includes('NEW ART')||o.textContent.startsWith('●'))"));
 assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('object-picker-drafts-v1'))"),{ant:{orient:{rot:90,flip:true,leanL:'none',leanR:'none',mirR:true}},'lucy-the-elephant':{orient:{rot:90,flip:false,leanL:'none',leanR:'none',mirR:false}}});
 await evaluate("window.choose=(label,value)=>{const s=document.querySelector('select[aria-label=\"'+label+'\"]');s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}))};true");
 await evaluate("choose('Show','review')");
 const reviewIds=await evaluate("[...document.querySelector('select[aria-label=Object]').options].map(o=>o.value)");
 assert(!reviewIds.includes('black-widow-spider'),'An applied pose clears an unset object from the review filter');
 assert(reviewIds.includes('tanning-booth')&&reviewIds.includes('chicken-nugget')&&!reviewIds.includes('convenient-receipt'));
 assert.equal(reviewIds.length,objects.filter(o=>!savedOrientations[o.id]||['tanning-booth','scooter','stand-up-electric-scooter','chicken-nugget'].includes(o.id)).length);
 await evaluate("choose('Object','tanning-booth')");
 assert(await evaluate("[...document.querySelectorAll('.dbg-note')].some(el=>!el.hidden&&el.textContent.includes('arrives sideways'))"));
 for (let i=0;i<80&&!await evaluate("document.querySelector('.object-picker').textContent.includes('Small upright · Big upright')");i++) await new Promise(r=>setTimeout(r,25));
 assert(await evaluate("document.querySelector('.object-picker').textContent.includes('Small upright · Big upright')"));
 await evaluate("{const input=document.querySelector('input[type=search]');input.value='receipt';input.dispatchEvent(new Event('input',{bubbles:true}));}true");
 assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').options.length"),0);
 await evaluate("{const input=document.querySelector('input[type=search]');input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}true");
 await evaluate("choose('Show','all')");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').options.length"),objects.length);
 await evaluate("choose('Object','calico-munchkin-cat')");
 const arrowAxes=()=>evaluate("[...document.querySelectorAll('.picker-measuring-arrow')].map(e=>e.firstChild?e.dataset.axis:null)");
 await new Promise(r=>setTimeout(r,250));
 assert.deepEqual(await arrowAxes(),['vertical','vertical']);
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='90°').click()");
 for(let i=0;i<100&&(await arrowAxes())[1]!=='horizontal';i++)await new Promise(r=>setTimeout(r,25));
 assert.deepEqual(await arrowAxes(),['vertical','horizontal'],'Only the edited guide follows the 90 degree turn');
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Reset this object').click()");
 assert.deepEqual(await evaluate("[...document.querySelector('select[aria-label=Object]').options].slice(0,"+ids.length+").map(o=>o.value)"),ids);
 await evaluate("choose('Show','all');{const s=document.querySelector('input[type=search]');s.value='Lucy';s.dispatchEvent(new Event('input',{bubbles:true}));}true");
 assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').options.length"),1);
 assert.equal(await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='90°').classList.contains('dbg-on')"),true,'saved phone draft remains active');
 await evaluate("{const s=document.querySelector('input[type=search]');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}));choose('Show','latest');choose('Object','wooden-block');}true");
 await screenshot('latest-audit-'+width+'.png');
 await evaluate(`choose('Object',${JSON.stringify(latestIds[0])});true`);
 await screenshot('latest-new-object-'+width+'.png');
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='◀ Prev').click();true");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),ids.at(-1),'Prev wraps within the batch');
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Next ▶').click();true");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),ids[0]);
 if(width===390){
  const decoded=await evaluate(`(async()=>{let n=0;for(const id of ${JSON.stringify(ids)}){const im=new Image();im.src='items/'+id+'.webp';await im.decode();if(im.naturalWidth<100||im.naturalHeight<100)throw Error('Invalid image '+id);n++}return n})()`);assert.equal(decoded,ids.length);
  for(const id of changedChoices)for(const partner of ['grain-of-rice','eiffel-tower']){
   await evaluate(`choose('Object','${id}');choose('Test against','${partner}');[...document.querySelectorAll('button')].find(b=>b.textContent==='▶ Watch it enter').click();true`);
   let note='';for(let i=0;i<300;i++){note=await evaluate("[...document.querySelectorAll('p')].map(p=>p.textContent).find(t=>t.includes('stacked.')||t.startsWith(\"That didn't play:\"))||''");if(note)break;await new Promise(r=>setTimeout(r,20));}assert(note.includes('stacked.'),id+': '+note);
   const expected=objects.find(o=>o.id===id);assert(note.includes(expected.name+(partner==='grain-of-rice'?' (big)':' (small)')),id+' versus '+partner+': '+note);
   assert.equal(await evaluate("document.querySelector('select[aria-label=\"Small object lean\"]').value"),expected.orientation.leanL,'saved small pose '+id);
   assert.equal(await evaluate("document.querySelector('select[aria-label=\"Big object lean\"]').value"),expected.orientation.leanR,'saved big pose '+id);
  }
 }
 await evaluate("choose('Show','changed');[...document.querySelectorAll('button')].find(b=>b.textContent==='Copy choices').click();true");
 for(let i=0;i<50&&!await evaluate('!!window.copied');i++)await new Promise(r=>setTimeout(r,20));assert.equal(Object.keys((await evaluate('JSON.parse(copied)')).drafts).length,2);
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'picker fits phone width');
 console.log('PASS current refreshed-art grouping, All objects, search, navigation, preserved drafts, export and previews',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
