const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const bad=[];
const root = path.join(__dirname,'..');
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/t.html') { r.setHeader('content-type', 'text/html'); return r.end(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/anim/high-low-reveal.css"><body style="margin:0;background:#cde"><ul id=l style="list-style:none;margin:0;padding:8px"></ul><script type=module>
import {mountHighLowReveal} from '/anim/high-low-reveal.mjs';
const cases=JSON.parse(decodeURIComponent(location.hash.slice(1)));
window.run=async(c)=>{document.getElementById('l').innerHTML='';
 const data={currentQuestion:{answer:c.answer,prompt:'Q'},hlLast:{high:c.hi,low:c.lo,limit:2.5,passed:c.passed},revealIndex:3,players:{a:{name:'A'},b:{name:'B'}},hlRoles:{a:'high',b:'low'},revealOrder:[{role:'high',playerId:'a',name:'A'},{role:'low',playerId:'b',name:'B'}],settings:{}};
 const m=mountHighLowReveal(document.getElementById('l'),data,{});document.getElementById('l').appendChild(m.root);
 for(let i=0;i<200&&m.busy;i++)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,600));
 const R=s=>m.root.querySelector(s).getBoundingClientRect(),g=R('.cw-green'),hi=R('.cw-high'),lo=R('.cw-low');
 const cy=e=>{const r=R(e);return Math.round(r.top+r.height/2)},st=R('.oc-stage'),tr=R('.cw-track');return {stage:[st.top|0,st.height|0],track:[tr.top|0,tr.bottom|0],bird:cy('.oc-bird'),shark:cy('.oc-shark'),green:[g.top|0,(g.bottom)|0],high:(hi.top+hi.height/2)|0,low:(lo.top+lo.height/2)|0,over:{top:Math.round(hi.top+hi.height/2-g.top),bottom:Math.round(g.bottom-(lo.top+lo.height/2))}};};
</script>`); } const f = path.join(root, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.mjs') || f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.webp') ? 'image/webp' : f.endsWith('.png') ? 'image/png' : 'application/octet-stream'); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 393, height: 852 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:' + srv.address().port + '/t.html#%5B%5D'); await p.waitForTimeout(500);
  for (const sc of [1,.8,1.15]) { await p.evaluate((sc)=>{const l=document.getElementById('l');l.style.transformOrigin='top left';l.style.transform='scale('+sc+')';},sc); 
  for (const c of [{answer:4.55,hi:10,lo:4.1,passed:true},{answer:1,hi:2.15,lo:1.3,passed:true},{answer:1,hi:2.5,lo:1,passed:true},{answer:100,hi:150,lo:70,passed:true},{answer:3,hi:4,lo:2.5,passed:true}]) {
    const r = await p.evaluate((c) => window.run(c), c); const ok=r.high>=r.green[0]-0.5&&r.low<=r.green[1]+0.5&&Math.abs(r.high-r.bird)<=2&&Math.abs(r.low-r.shark)<=2;
    if(!ok){bad.push('scale '+sc+' '+JSON.stringify(c)+' '+JSON.stringify(r));} } }
  await b.close(); srv.close(); if(bad.length){console.error('High/Low green bar must cover both pick lines and the pick lines must sit on the animals:\n'+bad.join('\n'));process.exit(1);} console.log('high-low green bar covers the picks at every scale');
});
