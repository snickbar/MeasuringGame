const assert=require('node:assert/strict');const{runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff3de;font:15px system-ui}#all{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}figure{margin:0;min-width:0}.sprite{display:block;width:100%;aspect-ratio:1}</style><h3>High Stakes pig v13</h3><div id="all"></div><script type="module">
import{createFamiliarIdle}from'/anim/familiar-pose-idle.mjs';const rows=[],handles=[];
for(const frame of [0,1,2,5,25]){const fig=document.createElement('figure'),el=document.createElement('span');el.className='sprite';fig.append(el,document.createTextNode('Pose '+frame));all.append(fig);rows.push(el);handles.push(createFamiliarIdle(el,'pig',frame,'review-'+frame,'/icons/mascot-poses/pig-motion-v4.webp'));}
const pixels=canvas=>{const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0);return ctx.getImageData(0,0,256,256).data;};
window.audit={ready:()=>document.querySelectorAll('canvas.mp-pose-idle').length===5,set:t=>handles.forEach(h=>h.paint(t)),snapshot:()=>rows.map(el=>{const p=pixels(el.querySelector('canvas')),r=el.getBoundingClientRect();let edge=0;for(let i=0;i<256;i++)for(const k of [i*4,(255*256+i)*4,i*256*4,(i*256+255)*4])if(p[k+3]>32)edge++;return{feet:[...p.slice(216*256*4)],head:[...p.slice(40*256*4,180*256*4)],edge,width:r.width,left:r.left,right:r.right};}),destroy:()=>handles.forEach(h=>h.destroy())};
</script>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));runFixture({html,widths:[360,390,412],height:780,out:'output/pig-idles-v13',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('window.audit?.ready()');i++)await wait(30);assert(await evaluate('audit.ready()'));
 await evaluate('audit.set(0)');const a=await evaluate('audit.snapshot()');
 for(const time of [900,1700,2900,4300,6100,7900]){await evaluate('audit.set('+time+')');const b=await evaluate('audit.snapshot()');for(let i=0;i<5;i++){assert.deepEqual(a[i].feet,b[i].feet,'Feet retain identical pixels');assert.equal(a[i].width,b[i].width);assert.equal(b[i].edge,0,'No cut-off hat, ear, tail or hoof');assert(b[i].left>=0&&b[i].right<=width+1);if(time===4300)assert.notDeepEqual(a[i].head,b[i].head,'Every settled pose keeps moving');}}
 await screenshot('poses-'+width+'.png');await evaluate('audit.destroy()');assert.equal(await evaluate('document.querySelectorAll("canvas.mp-pose-idle").length'),0);
 console.log('Pig v13 '+width+'px: all five living poses, pixel-identical feet, fixed layout, unclipped features, and clean teardown passed.');
}}).catch(e=>{console.error(e);process.exitCode=1});
