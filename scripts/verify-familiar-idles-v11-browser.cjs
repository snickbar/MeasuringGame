const assert=require('node:assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/anim/mascot-poses.css"><style>body{margin:0;background:#fff3de;font:15px system-ui}#all{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}figure{margin:0;min-width:0;text-align:center}.sprite{width:100%;height:auto;aspect-ratio:1}</style><h3>Gentle mascot idles v11</h3><div id="all"></div><script type="module">
import{createFamiliarIdle}from'/anim/familiar-pose-idle.mjs';
const rows=[],handles=[];
for(const[id,frames]of [['rooster',[8,9,10]],['cats',[9,10,11]],['dogs',[9,10,11]]])for(const frame of frames){const fig=document.createElement('figure'),el=document.createElement('span');el.className='mp-sprite sprite';el.dataset.mascotStill='false';fig.append(el,document.createTextNode(id+' '+frame));all.append(fig);rows.push({id,frame,el});handles.push(createFamiliarIdle(el,id,frame,'review-'+id+frame,'/icons/mascot-poses/'+id+'-motion.webp'));}
const pixels=canvas=>{const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0);return ctx.getImageData(0,0,256,256).data;};
window.audit={ready:()=>document.querySelectorAll('canvas.mp-pose-idle').length===9,set:t=>handles.forEach(h=>h.paint(t)),snapshot:()=>rows.map(({id,frame,el})=>{const c=el.querySelector('canvas'),p=pixels(c);return{id,frame,feet:[...p.slice(208*256*4)],head:[...p.slice(50*256*4,180*256*4)],feather:id==='rooster'&&frame===9?[...p.slice(192*256*4,208*256*4)]:[],width:el.getBoundingClientRect().width,animation:getComputedStyle(el).animationName};}),banks:async()=>{
for(const[id,frames]of [['rooster',[8,9,10]],['cats',[9,10,11]],['dogs',[9,10,11]]]){const a=new Image(),b=new Image();a.src='/icons/mascot-poses/'+id+'-motion.webp';b.src='/icons/mascot-poses/'+id+'-idle-eyes-v11.webp';await Promise.all([a.decode(),b.decode()]);if(b.width!==768||b.height!==256)throw Error('Wrong bank size');const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');for(let i=0;i<3;i++){ctx.clearRect(0,0,256,256);ctx.drawImage(a,frames[i]*256,0,256,256,0,0,256,256);const x=ctx.getImageData(0,195,256,61).data;ctx.clearRect(0,0,256,256);ctx.drawImage(b,i*256,0,256,256,0,0,256,256);const y=ctx.getImageData(0,195,256,61).data;if(x.some((v,j)=>x[j-j%4+3]>240&&Math.abs(v-y[j])>2))throw Error('Body changed: '+id+i);}}return true;},destroy:()=>handles.forEach(h=>h.destroy())};
audit.fallback=async()=>{
 const original=HTMLCanvasElement.prototype.getContext;let handle,el;
 try{
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args);};
  el=document.createElement('span');el.style.cssText='display:block;width:120px;height:120px';document.body.append(el);handle=createFamiliarIdle(el,'rooster',8,'fallback','/icons/mascot-poses/rooster-motion.webp');
  for(let i=0;i<100&&!el.querySelector('canvas');i++)await new Promise(r=>setTimeout(r,20));
  handle.paint(0);const a=pixels(el.querySelector('canvas'));handle.paint(4300);const b=pixels(el.querySelector('canvas'));
  return{moving:a.slice(0,180*256*4).some((v,i)=>v!==b[i]),feet:a.slice(208*256*4).every((v,i)=>v===b[208*256*4+i])};
 }finally{HTMLCanvasElement.prototype.getContext=original;handle?.destroy();el?.remove();}
};
</script>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:780,out:'output/mascot-idles-v11',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('window.audit?.ready()');i++)await wait(30);
 assert(await evaluate('audit.ready()'),'All nine idle canvases load');assert(await evaluate('audit.banks()'));
 await evaluate('audit.set(0)');const baseline=await evaluate('audit.snapshot()');
 for(const t of [900,1700,2700,4300,5700,7800]){await evaluate('audit.set('+t+')');const next=await evaluate('audit.snapshot()');for(let i=0;i<9;i++){assert.deepEqual(next[i].feet,baseline[i].feet,'Planted pixels remain identical');assert.deepEqual(next[i].feather,baseline[i].feather,'Feather cannot lift back up');assert.equal(next[i].width,baseline[i].width,'No fitting or resizing');assert.equal(next[i].animation,'none','No whole-body rocking over local idles');if(t===4300)assert.notDeepEqual(next[i].head,baseline[i].head,'Each settled head remains animated');}}
 await screenshot('idles-'+width+'.png');await evaluate('audit.destroy()');assert.equal(await evaluate('document.querySelectorAll("canvas.mp-pose-idle").length'),0,'Clean teardown');
 if(width===390)assert.deepEqual(await evaluate('audit.fallback()'),{moving:true,feet:true},'Devices without WebGL also get a stable local idle');
 console.log('V11 '+width+'px: nine animated poses, blink banks preserve bodies, head motion continues, feet/dimensions fixed, clean teardown.');
}}).catch(e=>{console.error(e);process.exitCode=1});
