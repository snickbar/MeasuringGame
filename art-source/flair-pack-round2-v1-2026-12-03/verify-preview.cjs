const fs=require('fs'),assert=require('node:assert/strict');
const {runFixture}=require('../../scripts/browser-fixture.cjs');
const folder='art-source/flair-pack-round2-v1-2026-12-03';
const html=fs.readFileSync(__dirname+'/preview.html','utf8').replace('<html lang="en">','<html lang="en"><base href="/'+folder+'/">');
runFixture({html,widths:[390,960],height:1100,out:'output/flair-art-round2-v1',check:async({evaluate,screenshot,width})=>{
 for(let i=0;i<100&&!await evaluate('document.images.length===11');i++)await new Promise(r=>setTimeout(r,50));
 await evaluate('document.getElementById("play").click()');
 assert.equal(await evaluate('(async()=>{await Promise.all([...document.images].map(i=>i.decode()));return document.images.length})()'),11);
 assert(await evaluate('[...document.images].every(i=>i.naturalWidth===1024&&i.naturalHeight===1024)'));
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 const geometry=await evaluate('JSON.stringify([...document.querySelectorAll("figure,.loop")].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}))');
 for(let n=1;n<=4;n++){
   await evaluate(`(async()=>{const im=document.getElementById('spin');im.src='icons/flair/disco-spin-${n}.webp';await im.decode()})()`);
   assert.equal(await evaluate('JSON.stringify([...document.querySelectorAll("figure,.loop")].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}))'),geometry,'frame swaps cannot move preview cards');
 }
 await screenshot('round2-'+width+'.png');
 await evaluate('document.querySelectorAll("h2")[1].scrollIntoView()');await screenshot('aliens-dragons-'+width+'.png');
 console.log('Round 2 flair preview: 10 assets decoded, 1024px, stable frame geometry and phone fit passed at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1;});
