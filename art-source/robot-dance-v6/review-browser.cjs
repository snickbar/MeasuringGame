const fs=require('fs');const {runFixture}=require('../../scripts/browser-fixture.cjs');
runFixture({html:fs.readFileSync(__dirname+'/review.html','utf8'),widths:[390],height:844,out:'output/robot-dance-v6',check:async({evaluate,screenshot})=>{
 for(let i=0;i<100&&!await evaluate("document.querySelectorAll('.qr-robot').length===2");i++)await new Promise(r=>setTimeout(r,30));
 await evaluate("document.querySelector('[data-action=win]').click()");await new Promise(r=>setTimeout(r,2900));
 const poses=await evaluate("[...document.querySelectorAll('.qr-robot')].map(el=>({reaction:el.dataset.reaction,frame:Number(el.querySelector('.qr-sprite').dataset.pose)}))");
 if(poses.some(p=>p.reaction!=='win-dance'||p.frame<32||p.frame>=56))throw Error('Preview not playing live dance '+JSON.stringify(poses));
 await screenshot('robot-dance-v6-review-390.png');console.log('Review plays actual controller at enlarged and phone size: '+JSON.stringify(poses));
}}).catch(e=>{console.error(e);process.exitCode=1});
