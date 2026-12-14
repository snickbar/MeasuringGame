// Objects page popup: tapping the object's picture (or the Measuring picture) shows it filling most of the screen; Back returns to the popup.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__zoomTest={ready:()=>!!myProfile.stats?.gamesPlayed,open:id=>{modeTutorialUI.close();openItemPopup(id)}};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const state=`(()=>{const v=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?{t:r.top,b:r.bottom,l:r.left,r:r.right,w:r.width,h:r.height}:null};
 return {card:v('#item-popup .object-details-card'),zoom:v('.od-zoom'),img:v('.od-zoom-art img'),back:v('.od-back'),pic:v('.od-pic'),popups:document.querySelectorAll('#item-popup').length,vw:innerWidth,vh:innerHeight,focus:document.activeElement?.className||''}})()`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:740,widths:[320,390,430],out:'output/object-zoom',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.__zoomTest?.ready()');i++)await wait(20);
 await wait(250);await evaluate("document.querySelectorAll('.ach-toast,.toast,#install-banner,.mt-ov,.menu-tour').forEach(e=>e.remove());__zoomTest.open('banana')");await wait(200);
 let s=await evaluate(state);assert(s.card&&s.pic&&!s.zoom,'popup open with a tappable picture');
 await screenshot('popup-'+width+'.png');
 await evaluate("document.querySelector('.od-pic').click()");await wait(300);
 s=await evaluate(state);assert(!s.card&&s.zoom&&s.back,'the picture view replaces the popup');
 assert(s.zoom.h>=s.vh*.85&&s.zoom.w>=Math.min(s.vw-36,560)-2,'the picture view fills most of the screen');
 assert(s.img.h>=s.vh*.6,'the picture itself is big ('+Math.round(s.img.h)+' of '+s.vh+')');
 assert(s.zoom.r<=s.vw&&s.zoom.b<=s.vh,'nothing runs off screen');
 await screenshot('zoom-'+width+'.png');
 await evaluate("document.querySelector('.od-back').click()");await wait(100);
 s=await evaluate(state);assert(s.card&&!s.zoom&&s.popups===1,'Back returns to the same popup');
 await evaluate("document.querySelector('[data-od-tab=measure]').click()");await wait(150);
 await evaluate("document.querySelector('.od-measure-art').click()");await wait(150);
 s=await evaluate(state);assert(s.zoom&&!s.card,'the Measuring picture opens it too');
 await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");await wait(100);
 s=await evaluate(state);assert(s.card&&!s.zoom&&s.popups===1,'Escape goes back instead of closing');
 await evaluate("document.querySelector('.od-pic').click()");await wait(100);
 await evaluate("document.querySelector('.od-zoom-art').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await wait(100);
 assert((await evaluate(state)).zoom,'touching the picture area never leaves the big view');
 await evaluate("document.getElementById('item-popup').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await wait(100);
 s=await evaluate(state);assert(s.card&&!s.zoom,'a tap outside the card goes back');
 // Pictures with empty edges are fitted so the object itself fills the box; then pinch, twist, drag and double-tap.
 const fill=`(()=>{const a=document.querySelector('.od-zoom-art').getBoundingClientRect(),g=window.__odContent;return g})()`;
 for(const id of ['alligator','elephant','angel-falls']){
  await evaluate("document.querySelector('.od-x')?.click()");await wait(80);await evaluate("__zoomTest.open('"+id+"')");await wait(150);
  await evaluate("document.querySelector('.od-pic').click()");await wait(500);
  const f=await evaluate(`(()=>{const a=document.querySelector('.od-zoom-art').getBoundingClientRect(),img=document.querySelector('.od-zoom-art img'),st=document.querySelector('.od-zoom').gestures.state();
   const c=document.createElement('canvas'),W=img.naturalWidth,H=img.naturalHeight,k=Math.min(1,256/Math.max(W,H));c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;
   let x0=c.width,x1=-1,y0=c.height,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>24){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
   const disp=Math.min(a.width/W,a.height/H)*st.base;return {base:st.base,fw:(x1-x0+1)/c.width*W*disp/a.width,fh:(y1-y0+1)/c.height*H*disp/a.height}})()`);
  assert(Math.max(f.fw,f.fh)>=0.88&&f.fw<=1.01&&f.fh<=1.01,id+' fills the box without being cut ('+JSON.stringify(f)+')');
  if(width===390)await screenshot('fit-'+id+'.png');
 }
 const pinch=(from,to,turn=0)=>evaluate(`(async()=>{const a=document.querySelector('.od-zoom-art'),r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const ev=(t,id,x,y)=>a.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,isPrimary:id===1}));
  const at=(d,ang,t)=>{ev(t,1,cx-Math.cos(ang)*d,cy-Math.sin(ang)*d);ev(t,2,cx+Math.cos(ang)*d,cy+Math.sin(ang)*d)};
  at(${from},0,'pointerdown');for(let i=1;i<=8;i++){at(${from}+(${to}-${from})*i/8,${turn}*i/8,'pointermove');await new Promise(r=>setTimeout(r,16))}
  ev('pointerup',1,0,0);ev('pointerup',2,0,0);return document.querySelector('.od-zoom').gestures.state()})()`);
 let g=await pinch(40,100);assert(g.s>2.2&&g.s<2.8,'pinching out zooms in ('+g.s+')');
 g=await pinch(100,25);assert(g.s<1,'pinching in zooms out below the fitted size ('+g.s+')');
 g=await pinch(60,60,0.6);assert(Math.abs(g.r)>30,'twisting turns the picture ('+g.r+')');
 await screenshot('gesture-'+width+'.png');
 g=await evaluate(`(async()=>{const a=document.querySelector('.od-zoom-art'),r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;const ev=t=>a.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x,clientY:y,bubbles:true}));
  ev('pointerdown');ev('pointerup');await new Promise(r=>setTimeout(r,80));ev('pointerdown');ev('pointerup');await new Promise(r=>setTimeout(r,300));return document.querySelector('.od-zoom').gestures.state()})()`);
 assert(g.s===1&&g.r===0&&g.x===0&&g.y===0,'double-tap resets');
 assert(await evaluate("document.querySelector('.od-zoom-hint').classList.contains('used')"),'the hint fades after the first gesture');
 await evaluate("document.querySelector('.od-back').click()");await wait(100);
 await evaluate("document.querySelector('.od-x').click()");await wait(100);
 assert.equal((await evaluate(state)).popups,0,'the X still closes the popup');
 console.log({pass:true,width});
}}).catch(e=>{console.error(e);process.exitCode=1});
