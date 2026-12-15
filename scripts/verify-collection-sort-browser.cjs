// Style > Avatars: Owned/Locked are gone; Rarity and Level are sort toggles beside the Hide undiscovered switch. Favorites stay on top
// (following the sort) and also stay in their normal place below. Run on the real page with a seeded profile.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
const {authStub}=sandbox.parts;
// The stub's starting profile gets points and favorites for three starter avatars.
let dbStub=sandbox.parts.dbStub.replace("coins:5000,","coins:5000,favAvatars:{"+"__B__:true,__C__:true},avatarPoints:{__A__:20,__B__:6,__C__:90,__E__:20},botRounds:{__F__:3},");
// Three starter avatars with different points (levels 3, 1, 5) and two of them favorites.
const defaults=[...source.matchAll(/^\s+(av\d+): "default"/gm)].map(m=>m[1]);
assert(defaults.length>=4,'need default avatars');
const [A,B,C,D]=defaults;
// Two avatars you do not own but have played with (one earned avatar points, one only bot rounds): shown greyed. Every other locked one is a black silhouette.
const commons=[...source.matchAll(/^\s+(av\d+): "common"/gm)].map(m=>m[1]);const [E,F]=commons;assert(F,'need common avatars');
dbStub=dbStub.replaceAll('__A__',A).replaceAll('__B__',B).replaceAll('__C__',C).replaceAll('__E__',E).replaceAll('__F__',F);
const seeded=source;
const html=seeded.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const script=String.raw`(async()=>{
 const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
 try{localStorage.removeItem('mg_coll_sort');localStorage.removeItem('mg_coll_hide')}catch(e){}
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 $('toolbar-cosmetics-btn').click();
 for(let n=0;n<100&&!q('#collection-content .collection-tile');n++)await wait(50);
 await wait(400);
 const state=()=>({
  chips:qa('#collection-content .coll-chip').map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')),
  groups:qa('#collection-content .collection-tier-title').map(h=>h.textContent.replace(/\s+/g,' ').trim()),
  firstTitle:q('#collection-content .collection-tier-title').textContent.replace(/\s+/g,' ').trim(),
  tiles:qa('#collection-content .collection-tile').length,
  tags:qa('#collection-content .lv-tag').map(t=>t.textContent)
 });
 const srcs=group=>!qa('#collection-content .collection-tier-group')[group]?['MISSING'+group+':'+qa('#collection-content .collection-tier-title').map(h=>h.textContent.trim()).join('/')]:[...qa('#collection-content .collection-tier-group')[group].querySelectorAll('.collection-tile img.avatar-icon')].map(i=>(i.getAttribute('src')||i.getAttribute('data-src')||'').replace(/.*\/(av\d+)\..*/,'$1'));
 const out={};
 out.start=state();out.startFav=srcs(0);out.startOrder=qa('#collection-content .collection-tier-title').map(h=>h.textContent.trim().split(/\s/)[0]);
 q('[data-avatar-sort="rarity"]').click();await wait(200);
 out.flipped=qa('#collection-content .collection-tier-title').map(h=>h.textContent.replace(/\s+/g,' ').trim());out.flippedChip=state().chips;
 q('[data-avatar-sort="level"]').click();await wait(200);
 out.level=state();out.levelFav=srcs(0);out.levelAll=srcs(1).slice(0,5);
 q('[data-avatar-sort="level"]').click();await wait(200);
 out.levelAsc=srcs(1).slice(0,3);out.levelAscFav=srcs(0);
 q('[data-avatar-sort="newest"]').click();await wait(200);
 out.newest={title:state().groups[state().groups.length-1],ids:srcs(state().groups.length-1).slice(0,3),tiles:[...qa('#collection-content .collection-tier-group').at(-1).querySelectorAll('.collection-tile')].map(t=>({id:(t.querySelector('img.avatar-icon')?.getAttribute('src')||t.querySelector('img.avatar-icon')?.getAttribute('data-src')||'').replace(/.*\/(av\d+)\..*/,'$1'),locked:t.classList.contains('locked')}))};
 q('[data-avatar-sort="newest"]').click();await wait(200);out.oldestTitle=state().groups.at(-1);
 q('#collection-hide-switch').click();await wait(200);
 out.hidden=state().tiles;
 return JSON.stringify(out);
})()`;
runFixture({html,widths:[360],modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},out:'output/collection-sort',check:async({width,evaluate,screenshot})=>{
 await evaluate("new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})");
 await evaluate('new Promise(r=>setTimeout(r,800))');
 const looks=JSON.parse(await evaluate(`(async()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toolbar-cosmetics-btn').click();for(let n=0;n<100&&!document.querySelector('#collection-content .collection-tile');n++)await new Promise(r=>setTimeout(r,50));
  const t=[...document.querySelectorAll('#collection-content .collection-tile')],id=x=>(x.querySelector('img.avatar-icon')?.getAttribute('src')||'')+(x.querySelector('img.avatar-icon')?.dataset.recolor||''),pick=a=>t.filter(x=>x.innerHTML.includes('avatars/'+a+'.webp')||x.innerHTML.includes(a+'|'));
  const un=t.filter(x=>x.classList.contains('unseen'));
  return JSON.stringify({e:pick('${E}').map(x=>x.className),f:pick('${F}').map(x=>x.className),own:pick('${A}').map(x=>x.className),unseen:un.length,locked:t.filter(x=>x.classList.contains('locked')).length,
   unseenFilter:un[0]&&getComputedStyle(un[0].querySelector('img.avatar-icon')).filter,seenFilter:pick('${E}')[0]&&getComputedStyle(pick('${E}')[0]).filter})})()`));
 assert(looks.e.length&&looks.e.every(c=>/locked seen/.test(c)),'played-with avatar (AP) is greyed: '+JSON.stringify(looks.e));
 assert(looks.f.length&&looks.f.every(c=>/locked seen/.test(c)),'played-with avatar (bot rounds) is greyed: '+JSON.stringify(looks.f));
 assert(looks.own.every(c=>!/locked/.test(c)),'owned avatars are full color');
 assert(looks.unseen>0&&looks.unseen===looks.locked-2,'every other locked avatar is a silhouette ('+looks.unseen+' of '+looks.locked+')');
 assert(/brightness\(0\)/.test(looks.unseenFilter)&&/grayscale\(1\)/.test(looks.seenFilter),'silhouette is black, seen is grey: '+looks.unseenFilter+' / '+looks.seenFilter);
 await evaluate("document.querySelector('#collection-content .collection-tile.seen')?.scrollIntoView({block:'center'})");await evaluate('new Promise(r=>setTimeout(r,600))');
 // Sorting: Rarity groups go color, grey, black; Level sorts every avatar by its points (a grey one with more goes above a color one), ties color > grey > black.
 const order=JSON.parse(await evaluate(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const rank=x=>x.classList.contains('unseen')?2:x.classList.contains('seen')?1:0,idOf=x=>{const h=x.innerHTML,i=h.indexOf('avatars/av');if(i>=0)return h.slice(i+8,h.indexOf('.webp',i));const m=h.indexOf('data-recolor="');return m>=0?h.slice(m+14,h.indexOf('|',m)):''};
  const groupTiles=g=>[...document.querySelectorAll('#collection-content .collection-tier-group')].find(e=>e.querySelector('.collection-tier-title').textContent.includes(g));
  const common=[...groupTiles('Common').querySelectorAll('.collection-tile')].map(rank);
  document.querySelector('[data-avatar-sort="level"]').click();await wait(250);
  const all=[...[...document.querySelectorAll('#collection-content .collection-tier-group')].at(-1).querySelectorAll('.collection-tile')].map(x=>({id:idOf(x),r:rank(x),tag:x.querySelector('.lv-tag')?.textContent||''}));
  document.querySelector('[data-avatar-sort="rarity"]').click();await wait(250);
  return JSON.stringify({common,all})})()`));
 assert(order.common.every((r,i)=>i===0||order.common[i-1]<=r),'Common goes color, grey, black: '+order.common.join(''));
 {const at=id=>order.all.findIndex(t=>t.id===id),L=order.all;
  assert(at(C)<at(A)&&at(A)<at(E)&&at(E)<at(B),'level order: 90 AP, 20 AP owned, 20 AP grey, then 6 AP owned ('+[at(C),at(A),at(E),at(B)]+')');
  assert(/Lv/.test(L[at(E)].tag),'a grey avatar shows its level tag');
  const zero=L.slice(at(B)+1).map(t=>t.r);assert(zero.every((r,i)=>i===0||zero[i-1]<=r)&&at(F)>at(B)&&L[at(F)].r===1,'equal points: color, then grey, then black: '+zero.slice(0,60).join(''));}
 await screenshot('collection-looks-'+width+'.png');
 await evaluate("document.querySelector('#collection-content .collection-tile.unseen').click()");await evaluate('new Promise(r=>setTimeout(r,300))');
 const zoom=JSON.parse(await evaluate("JSON.stringify({name:document.querySelector('.avatar-zoom-name')?.textContent,cls:document.querySelector('.avatar-zoom-pic img')?.className})"));
 assert(zoom.name==='???'&&/zoom-unseen/.test(zoom.cls),'an unseen avatar card stays a silhouette with no name: '+JSON.stringify(zoom));
 await screenshot('collection-unseen-card-'+width+'.png');
 // Avatar points show the full total earned out of the total the next level needs (A has 20 AP: Level 2, Level 3 at 32).
 await evaluate("document.getElementById('avatar-zoom-overlay')?.remove();[...document.querySelectorAll('#collection-content .collection-tile')].find(t=>t.innerHTML.includes('avatars/"+A+".webp')||t.innerHTML.includes('"+A+"|')).click()");await evaluate('new Promise(r=>setTimeout(r,300))');
 const apText=await evaluate("document.querySelector('.avatar-zoom-ap small')?.textContent");
 assert.equal(apText,'20 / 32 AP to Level 3','AP shows totals, not points into the level');
 await evaluate("document.getElementById('avatar-zoom-overlay')?.remove();document.querySelector('[data-home-btn],#toolbar-home-btn')?.click()");await evaluate('new Promise(r=>setTimeout(r,400))');
 const out=JSON.parse(await evaluate(script));
 assert(out.start.chips.length===4&&/^Rarity.*\*$/.test(out.start.chips[0])&&out.start.chips.slice(1).join()==='Level,Newest,Most played','Rarity starts on: '+JSON.stringify(out.start.chips)); // Most played added as the 4th button December 9
 assert(!out.start.chips.some(c=>/Owned|Locked/.test(c)),'Owned and Locked chips are gone');
 assert(/Favorites/.test(out.start.groups[0]),'Favorites on top: '+JSON.stringify(out.start.groups));
 assert(/Default/.test(out.start.groups[1])&&/Ultra/.test(out.start.groups.at(-1)),'Rarity starts common to ultra-rare: '+JSON.stringify(out.start.groups));
 assert(out.startFav.length===2,'two favorites listed on top: '+JSON.stringify(out.startFav));
 assert(/Favorites/.test(out.flipped[0])&&/Ultra/.test(out.flipped[1])&&/Default/.test(out.flipped.at(-1)),'Tapping Rarity again flips it, favorites still on top: '+JSON.stringify(out.flipped));
 assert(/Favorites/.test(out.level.groups[0])&&/Highest level first/.test(out.level.groups[1])&&out.level.groups.length===2,'Level is one list, favorites on top: '+JSON.stringify(out.level.groups));
 assert(out.levelFav.length===2&&out.levelAll.length>=3,'favorites follow the sort');
 assert(out.levelFav[0]!==out.levelFav[1],'distinct favorites');
 assert(out.levelAll.slice(0,3).join()!==out.levelAscFav.join(),'level order differs from the favorites list');
 assert(out.level.tags.length>=3&&out.level.tags[0]==='Lv 5','highest level first, tagged: '+JSON.stringify(out.level.tags.slice(0,5)));
 assert(out.levelAsc.length===3&&out.levelAsc[0]!==out.levelAll[0],'second tap on Level flips to lowest first');
 const keys=[...source.slice(source.indexOf('const AVATAR_TIERS'),source.indexOf('};',source.indexOf('const AVATAR_TIERS'))).matchAll(/^\s+(av\d+): "/gm)].map(m=>m[1]);
 // Avatars you don't own go last in every sort, Newest included (decided December 10): owned ones first, newest added to oldest, then the locked ones.
{const t=out.newest.tiles,firstLocked=t.findIndex(x=>x.locked),owned=t.filter(x=>!x.locked).map(x=>keys.indexOf(x.id));
 assert(out.newest.title.startsWith('Newest first')&&owned.length>1&&(firstLocked<0||t.slice(firstLocked).every(x=>x.locked))&&owned.every((v,i)=>i===0||owned[i-1]>v),'Newest puts the last added owned avatars first, then the locked ones: '+JSON.stringify(out.newest.ids));}
 assert(out.oldestTitle.startsWith('Oldest first'),'second tap on Newest flips it: '+out.oldestTitle);
 assert(out.hidden>0&&out.hidden<out.level.tiles,'Hide undiscovered still hides locked avatars: '+out.hidden+' of '+out.level.tiles);
 // favorites appear on top AND in their normal place
 const dupes=out.levelAll.filter(x=>out.levelFav.includes(x));
 assert(dupes.length>=1,'favorites also stay in the normal list: '+JSON.stringify(out));
 await evaluate("document.querySelector('#collection-content [data-avatar-sort=\"level\"]').click();document.querySelector('#collection-hide-switch').click();new Promise(r=>setTimeout(r,300))");
 await screenshot('collection-sort-'+width);
 console.log({pass:true,width,chips:out.start.chips,rarity:out.start.groups,flipped:out.flipped,level:out.level.groups,tags:out.level.tags.slice(0,4)});
}});
