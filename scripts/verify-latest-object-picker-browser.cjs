const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const spec=JSON.parse(fs.readFileSync('scripts/object-art-2026-11-28.json','utf8')),objects=JSON.parse(fs.readFileSync('anim/object-review-data.json','utf8')).objects;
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
 const ids=await evaluate("[...document.querySelector('select[aria-label=Object]').options].map(o=>o.value)");assert.deepEqual(ids,spec.objects.map(o=>o.id));
 assert.equal(await evaluate("document.querySelector('select[aria-label=Show]').value"),'latest');
 assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),spec.objects[0].id,'old selection cannot hide the new batch');
 assert(await evaluate("[...document.querySelector('select[aria-label=Object]').options].every(o=>o.textContent.includes('NEW ART')||o.textContent.startsWith('●'))"));
 assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('object-picker-drafts-v1'))"),{ant:{orient:{rot:90,flip:true,leanL:'none',leanR:'none',mirR:true}},'lucy-the-elephant':{orient:{rot:90,flip:false,leanL:'none',leanR:'none',mirR:false}}});
 await evaluate("window.choose=(label,value)=>{const s=document.querySelector('select[aria-label=\"'+label+'\"]');s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}))};true");
 await evaluate("choose('Show','all')");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').options.length"),objects.length);
 assert.deepEqual(await evaluate("[...document.querySelector('select[aria-label=Object]').options].slice(0,99).map(o=>o.value)"),ids);
 await evaluate("choose('Show','latest');{const s=document.querySelector('input[type=search]');s.value='Lucy';s.dispatchEvent(new Event('input',{bubbles:true}));}true");
 assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').options.length"),1);
 assert.equal(await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='90°').classList.contains('dbg-on')"),true,'saved phone draft remains active');
 await evaluate("{const s=document.querySelector('input[type=search]');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}));choose('Object','floor-lamp');}true");
 await screenshot('latest-99-'+width+'.png');
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='◀ Prev').click();true");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),ids.at(-1),'Prev wraps within the batch');
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Next ▶').click();true");assert.equal(await evaluate("document.querySelector('select[aria-label=Object]').value"),ids[0]);
 if(width===390){
  const decoded=await evaluate(`(async()=>{let n=0;for(const id of ${JSON.stringify(ids)}){const im=new Image();im.src='items/'+id+'.webp';await im.decode();if(im.naturalWidth<100||im.naturalHeight<100)throw Error('Invalid image '+id);n++}return n})()`);assert.equal(decoded,99);
  for(const [id,partner]of [['golden-film-award-statuette','floor-lamp'],['floor-lamp','green-shade-desk-lamp'],['lucy-the-elephant','floor-lamp'],['dart','floor-lamp'],['meat-kabob','floor-lamp'],['cheese-cracker','floor-lamp'],['earthworm','floor-lamp']]){
   await evaluate(`choose('Object','${id}');choose('Test against','${partner}');[...document.querySelectorAll('button')].find(b=>b.textContent==='▶ Watch it enter').click();true`);
   let note='';for(let i=0;i<300;i++){note=await evaluate("[...document.querySelectorAll('p')].map(p=>p.textContent).find(t=>t.includes('stacked.')||t.startsWith(\"That didn't play:\"))||''");if(note)break;await new Promise(r=>setTimeout(r,20));}assert(note.includes('stacked.'),id+': '+note);
  }
 }
 await evaluate("choose('Show','changed');[...document.querySelectorAll('button')].find(b=>b.textContent==='Copy choices').click();true");
 for(let i=0;i<50&&!await evaluate('!!window.copied');i++)await new Promise(r=>setTimeout(r,20));assert.equal(Object.keys((await evaluate('JSON.parse(copied)')).drafts).length,2);
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'picker fits phone width');
 console.log('PASS latest 99 grouping, All objects, search, navigation, preserved drafts, export and previews',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
