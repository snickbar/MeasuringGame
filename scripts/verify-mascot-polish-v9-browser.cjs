const assert=require('node:assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/anim/mascot-poses.css"><style>body{margin:0;background:#fff3de;font:16px system-ui;color:#402617}#clock{width:80px;height:80px}#body{width:120px;height:200px}canvas.rf-rabbit-canvas{width:100%;height:100%;display:block}.sample{width:110px;height:110px}#row{display:flex;flex-wrap:wrap}</style><h3>Mascot polish v9</h3><div id="row"><div id="clock"></div><div id="body"></div></div><script type="module">
import{createRabbit,createBodyRabbit}from'/anim/rapid-fire-rabbit.mjs';import{preloadRabbitRig,drawRabbit,rabbitRigPose}from'/anim/rapid-rabbit-rig.mjs';import{mascotMarkup,installMascotPoses}from'/anim/mascot-poses.mjs';import{preloadRefinedEyes}from'/anim/refined-mascot-art.mjs';
let reduced=false;const head=createRabbit(document.getElementById('clock'),{reduced:()=>reduced}),body=createBodyRabbit(document.getElementById('body'),{mode:'cheer',reduced:()=>reduced});head.idle();
for(const[id,mood,key]of [['bluffrefined','lose','sad'],['monthlyrefined','pleased','smile:toss'],['cats','win','cat'],['dogs','win','dog'],['rooster','win','bird']]){const el=document.createElement('div');el.className='sample';el.innerHTML=mascotMarkup(id,mood,{key,delay:-3000});row.append(el);}installMascotPoses({reducedMotion:()=>reduced});
window.audit={head,body,reduce:v=>reduced=v,ready:async()=>{await preloadRefinedEyes();await preloadRabbitRig();return true;},pixels:async()=>{
 const parts=await preloadRabbitRig(),c=document.createElement('canvas');c.width=240;c.height=350;const ctx=c.getContext('2d',{willReadFrequently:true});const rects=[[113,110,16,16],[111,282,18,16]],baseline=[];
 for(const[mode,t]of [['intro',0],['intro',.7],['cheer',.1],['cheer',.42],['cheer',.74],['cheer',1.2],['offer',1],['sad',3]]){
  const p=rabbitRigPose(mode,t);drawRabbit(ctx,parts,{...p,y:0});for(let j=0;j<rects.length;j++){const data=[...ctx.getImageData(...rects[j]).data];if(!baseline[j])baseline[j]=data;else if(data.some((v,k)=>v!==baseline[j][k]))throw Error('Head/body pixels resize in '+mode);}
  drawRabbit(ctx,parts,p);const data=ctx.getImageData(0,0,240,350).data;for(let y=0;y<350;y++)for(let x=0;x<240;x++)if((x===0||y===0||x===239||y===349)&&data[(y*240+x)*4+3]>128)throw Error('Clipped rabbit '+mode);
 }
 for(const[name,base,count,poses]of [['bluffrefined',11,3,[1,2,3]],['monthlyrefined',25,4,[1,3,6,7]]]){
  const old=new Image(),fresh=new Image();old.src='/icons/mascot-poses/'+name+'.webp';fresh.src='/icons/mascot-poses/'+name+'-eyes-v9.webp';await Promise.all([old.decode(),fresh.decode()]);if(fresh.width!==count*256||fresh.height!==256)throw Error('Wrong eye bank canvas');c.width=c.height=256;
  for(let i=0;i<count;i++){ctx.clearRect(0,0,256,256);ctx.drawImage(old,poses[i]*256,0,256,256,0,0,256,256);const a=ctx.getImageData(0,150,256,106).data;ctx.clearRect(0,0,256,256);ctx.drawImage(fresh,i*256,0,256,256,0,0,256,256);const b=ctx.getImageData(0,150,256,106).data;for(let k=0;k<a.length;k+=4)if(a[k+3]>240&&[0,1,2,3].some(j=>Math.abs(a[k+j]-b[k+j])>2))throw Error('Notebook/acorn/body changed in '+name+':'+i);}
 }
 return true;
}};</script>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/mascot-polish-v9',limitMs:90000,check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<150&&!await evaluate('!!window.audit');i++)await wait(30);await evaluate('audit.ready()');assert(await evaluate('audit.pixels()'));
 for(const state of ['worried','panic','surprise','cheer','wince','calm']){await evaluate('audit.head.set('+JSON.stringify(state)+')');await wait(240);assert.equal(await evaluate("document.querySelector('#clock canvas').dataset.face"),({calm:0,worried:2,panic:3,surprise:4,cheer:5,wince:6})[state]+'');}
 assert(await evaluate("!document.querySelector('[data-art-fallback]')"),'Actual generated rig loaded');
 await screenshot('v9-mascots-'+width+'.png');await evaluate('audit.reduce(true);audit.head.set("panic")');await wait(100);
 const before=await evaluate("document.querySelector('#clock canvas').toDataURL()");await wait(220);assert.equal(await evaluate("document.querySelector('#clock canvas').toDataURL()"),before,'Reduced motion remains still');
 await evaluate('audit.head.destroy();audit.body.destroy()');console.log('V9 '+width+'px: fixed rabbit head/body pixels, connected parts, unclipped jumps, prop-identical eye variants, face transitions and reduced motion passed');
}}).catch(e=>{console.error(e);process.exitCode=1});
