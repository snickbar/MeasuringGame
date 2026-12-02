const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const data=JSON.parse(fs.readFileSync('anim/object-review-data.json')).objects;
const audit=JSON.parse(fs.readFileSync('art-source/object-description-audit-2026-12-02/audit.json'));
const reviewed=audit.objects.filter(o=>o.status!=='reviewed-kept').map(o=>o.id);
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>body{margin:0;background:#eff5f7;font:16px Fredoka,system-ui}.pair{display:flex;gap:8px;padding:8px}.pair>div,.pair>figure{position:relative;flex:1;min-width:0;margin:0;height:170px;border:1px solid #acb6bd;border-radius:12px;background:white;display:flex;flex-direction:column;align-items:center}.pair img{width:100%;height:135px;object-fit:contain}.pair span,.pair figcaption{font-size:14px;text-align:center}.pair .measurement-guide{z-index:1}</style><main></main><script type="module">
import {installMeasurementGuides} from './anim/measurement-guides.mjs';import {openMeasurePopup} from './anim/measure-popup.mjs';
window.objects=${JSON.stringify(data)};window.reviewed=${JSON.stringify(reviewed)};
for(const kind of ['dc-pic','wb-card','qp','bl']){const group=document.createElement('section');if(kind==='bl')group.className='bl-objects';for(let i=0;i<reviewed.length;i+=2){const row=document.createElement('div');row.className='pair';for(const id of reviewed.slice(i,i+2)){const o=objects.find(o=>o.id===id),card=document.createElement(kind==='bl'?'figure':'div');if(kind!=='bl')card.className=kind;card.dataset.object=id;card.innerHTML='<img alt="" src="'+o.image+'"><'+(kind==='bl'?'figcaption':'span')+'>'+o.name+'</'+(kind==='bl'?'figcaption':'span')+'>';row.append(card)}group.append(row)}document.querySelector('main').append(group)}
installMeasurementGuides({objects});window.show=id=>{window.popup?.close();window.popup=openMeasurePopup({ids:[id],getObject:key=>objects.find(o=>o.id===key)})};window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:740,out:'output/object-audit/browser',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<250&&!await evaluate('window.ready&&[...document.images].every(i=>i.complete&&i.naturalWidth)&&document.querySelectorAll(".measurement-guide").length===reviewed.length*4');i++)await new Promise(r=>setTimeout(r,20));
 assert(await evaluate('document.querySelectorAll(".measurement-guide").length===reviewed.length*4'),'every refreshed item has guides in all four question-card templates');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'question cards fit phone width');
 const decoded=await evaluate(`(async()=>{const result=[];for(const id of ${JSON.stringify(audit.objects.filter(o=>o.status==='redrawn').map(o=>o.id))}){const im=new Image();im.src='items/'+id+'.webp';await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const p=g.getImageData(0,0,c.width,c.height).data;let pixels=0;for(let k=3;k<p.length;k+=4)if(p[k]>220)pixels++;result.push({id,corners:[p[3],p[(c.width-1)*4+3],p[(c.width*(c.height-1))*4+3],p[p.length-1]],pixels})}return result})()`);
 for(const im of decoded){assert(im.corners.every(v=>v===0),'clean transparent corners '+im.id);assert(im.pixels>1000,'solid visible artwork '+im.id);}
 for(const id of width===390?reviewed:['bald-eagle','calculator-watch','wooden-block','roller-skate','mona-lisa-painting']){
  await evaluate('show('+JSON.stringify(id)+');true');
  for(let i=0;i<100&&!await evaluate('!!document.querySelector("#measure-popup .mp-arrow")');i++)await new Promise(r=>setTimeout(r,10));
  assert(await evaluate('!!document.querySelector("#measure-popup .mp-arrow")'),'measurement popup arrow '+id);
  const r=await evaluate('document.querySelector("#measure-popup .mp-card").getBoundingClientRect().toJSON()');assert(r.left>=0&&r.right<=width+1&&r.top>=0&&r.bottom<=740,id+' popup fits');
  if(id==='bald-eagle'){assert.equal(await evaluate('document.querySelector(".mp-type").textContent'),'wingspan');assert(await evaluate('(()=>{const r=document.querySelector(".mp-arrow").getBoundingClientRect();return r.width>r.height*3})()'),'eagle wingtip guide is horizontal');}
  if(width===390&&['bald-eagle','coil-spring-toy','wooden-block','roller-skate','mona-lisa-painting','dreamcatcher'].includes(id))await screenshot('measurement-'+id+'.png');
 }
 await evaluate('popup.close();true');
 console.log('PASS current reviewed cutouts, all 25 corrected entries across four card templates, transparent corners, coherent popup arrows and phone fit',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
