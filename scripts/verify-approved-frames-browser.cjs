const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const avatar='avatars/'+fs.readdirSync('avatars').find(f=>f.endsWith('.webp'));
const html=`<!doctype html><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:12px;font:16px system-ui;background:#fff8ec}.dbg-body{max-width:100%}.frame-preview-controls{font-size:14px}select{min-width:0}</style><main></main><script type="module">import{buildPlayerFramePreview}from './anim/player-frames.mjs';document.querySelector('main').append(buildPlayerFramePreview(()=>({name:'Player',avatar:${JSON.stringify(avatar)}})));window.ready=true;</script>`;
runFixture({html,widths:[320,390,430],height:1000,out:'output/approved-frames-v1',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert.equal(await evaluate("document.querySelector('[data-frame]').options.length"),25);await evaluate("Promise.all([...document.querySelectorAll('.frame-preview-card img')].map(im=>im.decode())).then(()=>true)");
 for(const id of [21,22,23,17,10]){
  const prior=await evaluate("document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art')");
  await evaluate(`{const s=document.querySelector('[data-frame]');s.value='${id}';s.dispatchEvent(new Event('change'));}true`);
  let art='';for(let i=0;i<150;i++){art=await evaluate("document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art')");if(art.startsWith('url("data:')&&art!==prior)break;await new Promise(r=>setTimeout(r,20));}assert(art.startsWith('url("data:')&&art!==prior,'new frame tinted and drawn '+id);
  const result=await evaluate(`(async()=>{const im=new Image();im.src=document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art').slice(5,-2);await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);return{alpha:ctx.getImageData(80,96,1,1).data[3],cards:[...document.querySelectorAll('.frame-preview-card')].map(el=>{const r=el.getBoundingClientRect(),a=getComputedStyle(el,'::after');return{width:r.width,left:r.left,right:r.right,art:a.borderImageSource,edge:parseFloat(a.borderTopWidth)}})}})()`);
  assert.equal(result.alpha,0,'empty transparent center '+id);for(const card of result.cards){assert(card.width>60&&card.left>=0&&card.right<=width);assert(card.art.includes('data:image'));assert(card.edge>0);}
  await screenshot('frame-'+id+'-'+width+'.png');
 }
 const prior=await evaluate("document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art')");await evaluate("document.querySelector('[data-color]').value='#397eb6';document.querySelector('[data-color]').dispatchEvent(new Event('input'));true");
 for(let i=0;i<100&&await evaluate("document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art')")==prior;i++)await new Promise(r=>setTimeout(r,20));assert.notEqual(await evaluate("document.querySelector('.frame-preview-card').style.getPropertyValue('--frame-art')"),prior,'player color changes retain the frame art');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 console.log('PASS all five approved frames in lobby, compact and final previews; transparency, nine-slice and recoloring',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
