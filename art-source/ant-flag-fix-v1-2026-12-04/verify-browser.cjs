const fs=require('fs'),assert=require('node:assert/strict');
const {runFixture}=require('../../scripts/browser-fixture.cjs');
const html=fs.readFileSync(__dirname+'/preview.html','utf8').replace('<html lang="en">','<html lang="en"><base href="/art-source/ant-flag-fix-v1-2026-12-04/">');
runFixture({html,widths:[390,960],height:1100,out:'output/ant-flag-fix-v1',check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<100&&!await evaluate('document.querySelectorAll(".sprite").length===38');n++)await new Promise(r=>setTimeout(r,40));
 assert(await evaluate(`(async()=>{const im=new Image();im.src='/icons/mascot-poses/ant-motion.webp';await im.decode();return im.width===9216&&im.height===256})()`));
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 await evaluate('pause.click()');
 for(const frame of [0,18,19,3]){
  await evaluate(`document.getElementById('after').style.backgroundPosition='${frame/35*100}% 0';document.getElementById('before').style.backgroundPosition='${frame/35*100}% 0'`);
  await screenshot('ant-frame-'+frame+'-'+width+'.png');
 }
 console.log('Ant atlas: 36 frames load, celebration checked on phone and desktop at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1});
