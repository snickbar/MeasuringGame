const fs=require('fs'),assert=require('node:assert/strict');
const {runFixture}=require('../../scripts/browser-fixture.cjs');
let html=fs.readFileSync(__dirname+'/preview.html','utf8').replace('<html lang="en">','<html lang="en"><base href="/art-source/flair-pack-v1-2026-12-03/">');
runFixture({html,widths:[390,960],height:1000,out:'output/flair-art-v1',check:async({evaluate,screenshot,width})=>{
 for(let n=0;n<100&&!await evaluate('document.images.length===35');n++)await new Promise(r=>setTimeout(r,50));
 assert.equal(await evaluate('(async()=>{await Promise.all([...document.images].map(i=>i.decode()));return document.images.length})()'),35);
 assert(await evaluate('[...document.images].every(i=>i.naturalWidth===1024&&i.naturalHeight===1024)'),'all 35 exports are exactly 1024px');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'gallery fits phone and desktop');
 await screenshot('flairs-'+width+'.png');
 await evaluate('document.body.className="dark";[...document.querySelectorAll("h2")].find(e=>e.textContent.includes("Disco Ball")).scrollIntoView()');
 await screenshot('lights-'+width+'.png');
 console.log('Flair pack: 35 images decoded, correct sizes, preview and glow backgrounds passed at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1;});
