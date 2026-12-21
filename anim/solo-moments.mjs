// One-shot solo feedback. Persistent achievements live in the profile, never here.
import {motion, transient, gleam, ring, star, burst, box, mid, pose, reduced} from './moments.mjs';
import {scene, px, at, imageAt, shine, hit, ribbon} from './round-moments.mjs';

// The shield intercepts the flame at the raised arm, then returns its light to the hearts.
export function shieldSave(root){
 const $=s=>root.querySelector(s),panel=$('.sv-battle');
 const fx=scene(panel,3000);
 if(!fx||!$('#sv-shield')||!$('#sv-hearts'))return;
 const {L}=fx,b=box(panel),x=b.left+b.width*.327,y=b.top+b.height*.51;
 const size=Math.min(54,b.height*.38);
 const src='icons/survival-shield-full.webp',p=mid(box($('#sv-shield')));

 const plate=at(L,x,y,size);
 plate.style.filter='drop-shadow(0 4px 2px #03235180) drop-shadow(0 0 7px #8aeaff)';
 plate.animate([{transform:pose(p.x-x,p.y-y,.16,-24)},{transform:pose(4,-2,1.05,12),offset:.41},{transform:pose(0,0,1),offset:.59},{transform:pose(-3,0,.95,-7),offset:.72},{transform:pose(0,0,1),offset:1}],{duration:590,easing:'linear',fill:'both'});
 hit(panel,390);
 shine(L,x+22,y,65,'#ffeb72',250);
 burst(L,px(x+23),px(y),358,62,12,'#ff7225');
 ring(L,px(x+18),px(y),32,389,'#ffea9d');
 const cuts=['0 0,55% 0,47% 23%,62% 34%,47% 48%,21% 42%,29% 53%,0 65%','55% 0,100% 0,100% 60%,76% 53%,72% 62%,47% 48%,62% 34%,47% 23%','0 65%,29% 53%,21% 42%,47% 48%,53% 66%,38% 76%,55% 100%,0 100%','100% 60%,100% 100%,55% 100%,38% 76%,53% 66%,47% 48%,72% 62%,76% 53%'];
 cuts.forEach((cut,i)=>{
   const s=i%2?1:-1,t=i<2?-1:1,part=imageAt(plate,src,size/2,size/2,size);part.style.filter='none';
   part.firstChild.style.clipPath='polygon('+cut+')';
   transient(part,[{transform:pose(0,0),opacity:1,filter:'brightness(1)'},{filter:'brightness(1.6)',offset:.14},{transform:pose(s*2,t*2),opacity:1,filter:'brightness(1)',offset:.21},{transform:pose(s*5,t*3),offset:.39},{transform:pose(s*20,t*17-6,1,s*16),opacity:1,offset:.6},{transform:pose(s*48,39+t*34,.58,s*59),opacity:0}],930,943,'linear');
 });
 shine(L,x,y,88,'#e3ffff',1160);burst(L,px(x),px(y),1260,72,13,'#09baf0');ring(L,px(x),px(y),43,1300,'#81e9ff');
 const head=$('.sv-result-heading');
 const dot=star(L,px(x),px(y),20,'#13baff'),z=mid(box($('#sv-hearts')));
 transient(dot,[{opacity:0,transform:pose(0,0,.2)},{opacity:1,transform:pose(0,-12,1.26,60),offset:.31},{opacity:1,transform:pose(z.x-x+26,(z.y-y)*.6,.87,160),offset:.77},{transform:pose(z.x-x,z.y-y,.56,255),opacity:.95}],730,1231,'ease-in');
 burst(L,px(z.x),px(z.y),1930,47,9,'#24cdff');[...$('#sv-hearts').children].forEach((el,i)=>el.animate([{scale:1},{scale:1.4},{scale:1}],{duration:370,delay:1850+90*i}));
 if(head)gleam(head,1550,600);
 return fx.stop;
}


// Follow the actual balloon rather than estimating when its eased flight passes a marker.
export function starCatch(bar,markers,from,to,thresholds,earn){
 const balloon=bar.querySelector('.wl-balloon img');
 const pending=markers.filter((m,i)=>from<=thresholds[i] && thresholds[i]<to);
 if(!pending.length)return;
 const started=performance.now();
 function step(){
  if(!bar.isConnected||!bar.getClientRects().length||document.hidden||reduced())return;
  const x=mid(box(balloon)).x;
  while(pending.length && (x+.25>=mid(box(pending[0])).x || performance.now()-started>=1300)){
   const marker=pending.shift(),socket=marker.querySelector('.wl-progress-star');
   earn(marker);
   const fx=scene(socket,920);
   if(!fx)continue;
   const {L,act}=fx,p=mid(box(socket));
   const flyer=imageAt(L,'icons/flair/star.webp',p.x,p.y,26);
   const fly=(t)=>pose(-19*Math.sin(t*Math.PI*2),-43*Math.sin(Math.PI*t),1+.54*Math.sin(t*Math.PI),360*t);
   const frames=Array.from({length:25},(_,i)=>({transform:fly(i/24)}));
   act(socket,[{opacity:.15},{opacity:.15,offset:.86},{opacity:1}],520);
   transient(flyer,frames,520,0,'ease-in-out');
   for(let i=1;i<=5;i++){
    const t=i/6;
    const spark=star(L,px(p.x-19*Math.sin(t*Math.PI*2)),px(p.y-43*Math.sin(Math.PI*t)),10,'#ff9510');
    transient(spark,[{opacity:0,scale:.25},{opacity:1,rotate:'60deg'},{opacity:0,scale:.2,rotate:'125deg'}],290,100+i*58);
   }
   burst(L,px(p.x),px(p.y),506,32,7);
   ring(L,px(p.x),px(p.y),22,510);
  }
  if(pending.length)requestAnimationFrame(step);
 }
 requestAnimationFrame(step);
}

// Snapshot the two independent milestones before the career ledger saves this run.
export function worldMilestones(previous,total,stars,lastLevel,hasReward){
 return {
  home:lastLevel && hasReward && previous===0 && stars>0,
  perfect:total<15 && total+Math.max(0,stars-previous)===15
 };
}

export function worldHonorsHtml(honors){
 if(!honors?.home && !honors?.perfect)return '';
 return `<div class="solo-honors">
  ${honors.home?'<div class="solo-postcard"><img alt=""><strong>Home screen earned!</strong></div>':''}
  ${honors.perfect?`<div class="solo-mastery">
   <span><img class="solo-emblem" alt=""><img class="solo-crown" src="icons/reactions/crown.webp" alt=""></span>
   <strong>Perfect world!</strong>
   <div class="solo-stars" aria-label="15 of 15 stars">${'<img src="icons/flair/star.webp" alt="">'.repeat(15)}</div>
  </div>`:''}
 </div>`;
}

export function streakHtml(days,bonus){
 return `<div class="solo-streak" data-days="${days}">
  <img src="icons/reactions/fire.webp" class="solo-flame" alt="">
  <strong>${days}-day streak!</strong> +${bonus} coins
 </div>`;
}

// Show the starting pose during each staggered delay and the final art if interrupted.
function delayedEntrance(fx){
 return (...args)=>{
  const a=motion(...args);
  fx.signal.addEventListener('abort',()=>a.cancel(),{once:true});
 };
}

export function worldHonors(host,worldArt,postcard,perfect,animate){
 if(!host)return;
 if(postcard){
  const card=host.querySelector('.solo-postcard');
  card.querySelector('img').src=postcard;
  if(animate){
   const fx=scene(card,3400);
   if(fx){
    const {after}=fx,act=delayedEntrance(fx);
    act(card.querySelector('img'),[{filter:'brightness(2.6) grayscale(1)'},{filter:'sepia(.85) brightness(1.4)',offset:.34},{filter:'none'}],960,420);
    act(card.querySelector('strong'),[{opacity:0,scale:'.4 1'},{opacity:1,scale:'1.06 1',offset:.8},{scale:'1 1'}],400,1050);
    after(()=>gleam(card,0,590),1260);
   }
  }
 }
 if(!perfect)return;
 const card=host.querySelector('.solo-mastery');
 card.querySelector('.solo-emblem').src=worldArt;
 if(!animate)return;
 const offset=postcard?1460:550;
 const fx=scene(card,offset+2560);
 if(!fx)return;
 const {L,after}=fx,act=delayedEntrance(fx);
 card.querySelectorAll('.solo-stars img').forEach((s,i)=>{
  act(s,[{filter:'grayscale(1)',opacity:.28},{scale:1.45,rotate:'18deg',opacity:1,filter:'none',offset:.63},{scale:1,rotate:'0deg'}],260,offset+65*i);
 });
 const crown=card.querySelector('.solo-crown');
 act(crown,[{opacity:0,transform:pose(-8,-30,.4,-29)},{opacity:1,transform:pose(0,3,1.1,7),offset:.65},{transform:pose(0,0)}],445,offset+870);
 after(()=>{
  const c=mid(box(crown)),b=box(card);
  burst(L,px(c.x),px(c.y),0,44,12,'#ffa716');
  for(const side of [-1,1]){
   const x=b.left+b.width*(side<0?.38:.88),y=b.top+14;
   burst(L,px(x),px(y),side<0?90:260,51,14,side<0?'#fc635c':'#ffb310');
  }
  gleam(card,150,630);
 },offset+1160);
}

export function rapidMoment(root,recovered,lastSecond){
 const timer=root.querySelector('.rf-sec'),bar=root.querySelector('.rf-bar');
 const fx=scene(timer,1960);
 if(!fx)return;
 const {L,act,after}=fx;
 if(lastSecond){
  const p=mid(box(timer)),dest=mid(box(bar));
  act(timer,[0,12,-10,8,-4,0].map(a=>({rotate:a+'deg'})),320);
  ring(L,px(p.x),px(p.y),34,180);
  burst(L,px(p.x),px(p.y),225,48,12);
  ribbon(L,'Just in time!',dest.x,dest.y,220,862,'gold',Math.min(18,box(bar).width/7.5));
 }
 if(recovered){
  const label=root.querySelector('.rf-left'),origin=mid(box(root.querySelector('.rf-dots .rf-d:last-child')));
  const dot=at(L,origin.x,origin.y,17);
  dot.style.cssText+=';border-radius:50%;border:2px solid #95261d;background:radial-gradient(circle at 30% 20%,#ffb886,#f32e23 50%,#b82920)';
  transient(dot,[{transform:pose(0,0)},{transform:pose(18,-17,1.12,165),offset:.5},{transform:pose(23,0,.72,345)}],410,0,'linear');
  burst(L,px(origin.x+23),px(origin.y),395,26,8,'#f44829');
  act(label,[{color:'#197637',scale:1},{color:'#197637',scale:1.12,offset:.38},{color:'#197637',scale:1}],860,415);
  after(()=>gleam(label,0,540),490);
  const p=mid(box(root.querySelector('.rf-rab')));
  const drop=at(L,p.x+19,p.y-1,9,12);
  drop.style.cssText+=';background:linear-gradient(130deg,white,#51dffc);border:1.6px solid #227fb7;border-radius:70% 15% 65% 65%';
  transient(drop,[{transform:pose(0,0,.1),opacity:0},{transform:pose(6,-7,1.2,18),opacity:1,offset:.37},{transform:pose(13,10,.67,43),opacity:0}],575,590);
 }
 return fx.stop;
}

export function dailyStreak(host,days){
 const flame=host.querySelector('.solo-flame');
 const fx=scene(flame,3160);
 if(!fx)return;
 const {L,act,after}=fx;
 const gold=days===30,blue=days===7;
 const hue=gold?'#ffb520':blue?'#168fed':'#ff501b';
 act(flame,[{transform:pose(0,0)},{transform:pose(0,2,.8,-10),offset:.17},
  {transform:pose(0,-4,1.29,6),offset:.45},{transform:pose(0,0,1,0)}],690,660);
 after(()=>{
  const {x,y}=mid(box(flame));
  shine(L,x,y,96,hue,0);
  burst(L,px(x),px(y),50,47,gold?16:9,hue);
  if(blue||gold)ring(L,px(x),px(y),25,125,'#ffcd36');
  if(gold){
   const crown=imageAt(L,'icons/reactions/crown.webp',x,y-23,29);
   transient(crown,[{opacity:0,transform:pose(0,-24,.5,-20)},{opacity:1,transform:pose(0,1,1.1,5),offset:.2},{transform:pose(0,0),offset:.28},{opacity:1,offset:.85},{opacity:0,transform:pose(0,-8)}],1560,60);
   for(const side of [-1,1]){
    const wing=at(L,x+side*27,y,37,34);
    wing.innerHTML='<svg viewBox="0 0 40 36"><path transform="'+(side<0?'translate(40 0) scale(-1 1)':'')+'" d="M2 30Q4 14 16 13Q31 10 38 2Q37 14 27 18L35 15Q31 25 21 25L26 26Q23 34 6 33Z" fill="#ffc62a" stroke="#a35712" stroke-width="2"/><path d="M12 18L27 14" stroke="#fff3a6" stroke-width="3"/></svg>';
    wing.style.transformOrigin=side<0?'right center':'left center';
    transient(wing,[{opacity:0,transform:pose(0,0,.3,side*35)},{opacity:1,transform:pose(0,0,1,-side*18),offset:.26},{transform:pose(0,0,1,side*8),offset:.53},{opacity:1,transform:pose(0,0,1,-side*12),offset:.79},{opacity:0,transform:pose(0,0,.65,side*12)}],1370,0);
   }
  }
  for(let i=0;i<11;i++){
   const particle=star(L,px(x+Math.sin(i*4)*12),px(y+6),7+i%5,hue);
   transient(particle,[{opacity:0,transform:pose(0,0,.3)},{opacity:1,offset:.35},{opacity:0,transform:pose(i%2?-12:11,-42-i%4*6,.42,92)}],615,i*109);
  }
 },890);
}

// Sample the final canvas at the two measured ends. One magnification
// throughout, independent of the artwork's original orientation.
export function compareEnds(canvas,geometry,ratio){
 const fx=scene(canvas,1500);
 if(!fx)return;
 const {L}=fx,{small,big,width,height}=geometry,b=box(canvas);
 const scale=b.width/width,sy=b.height/height;
 const size=Math.min(90,b.width*.25);
 const lens=at(L,b.left,b.top,size);
 lens.style.cssText+=';border-radius:50%;box-shadow:0 0 0 4px #fff5ac,0 0 0 7px #683313,0 5px 12px #321b1888;background:#bfe7ff';
 const glass=document.createElement('canvas');
 glass.width=glass.height=Math.ceil(size*2);
 glass.style.cssText='width:100%;height:100%;border-radius:50%;display:block';
 lens.append(glass);
 const handle=document.createElement('span');
 handle.style.cssText='position:absolute;top:87%;left:82%;width:14%;height:54%;transform-origin:top center;transform:rotate(-38deg);border-radius:6px;border:3px solid #642f14;background:linear-gradient(90deg,#bc500f,#ffc132,#af440b)';
 lens.append(handle);
 const ctx=glass.getContext('2d');
 // On tapered objects, the highest visible edge can be well off centre.
 // Choose an opaque pixel nearest the middle of the trimmed sprite's top row.
 const pos=p=>{
  const w=p.sprite.width, row=p.sprite.getContext('2d').getImageData(0,0,w,1).data;
  let nearest=Infinity;
  for(let i=0;i<w;i++){
   const dx=(i+.5)/w-.5;
   if(row[4*i+3]>=48 && Math.abs(dx)<Math.abs(nearest))nearest=dx;
  }
  const edge=(p.cx+(Number.isFinite(nearest)?nearest*p.w:0))*scale;
  return {x:Math.max(size*.55,Math.min(b.width-size*.55,edge)),y:Math.max(size*.55,p.y*sy+size*.12)};
 };
 const a=pos(small),z=pos(big);
 const start=performance.now();
 function move(now){
  if(!lens.isConnected)return;
  const t=Math.min(1,(now-start)/1340);
  const k=Math.min(1,Math.max(0,(t-.24)/.37)),u=k*k*(3-2*k);
  const x=a.x+(z.x-a.x)*u,y=a.y+(z.y-a.y)*u;
  lens.style.transform=pose(x,y,Math.min(1,t*8,(1-t)*8));
  const w=size/1.43;
  ctx.clearRect(0,0,glass.width,glass.height);
  ctx.drawImage(canvas,(x-w/2)*canvas.width/b.width,(y-w/2)*canvas.height/b.height,
    w*canvas.width/b.width,w*canvas.height/b.height,0,0,glass.width,glass.height);
  ctx.fillStyle='#fff9';ctx.beginPath();ctx.ellipse(size*.59,size*.4,size*.33,size*.095,-.57,0,2*Math.PI);ctx.fill();
  if(t<1)requestAnimationFrame(move);
 }
 move(start);
 const line=at(L,b.left+b.width/2,b.top+small.y*sy,b.width-24,1);
 line.style.cssText+=';border-top:2px dashed white;filter:drop-shadow(0 1px 1px #472709);z-index:3';
 transient(line,[{opacity:0,scale:'0 1'},{opacity:1,scale:'1 1',offset:.28},{opacity:1,offset:.8},{opacity:0}],1150,0);
 const above=Math.min(a.y,z.y)-size*.86;
 const labelY=b.top+(above>40?above:Math.min(b.height-30,Math.max(a.y,z.y)+size*.96));
 ribbon(L,Math.round((ratio-1)*100)+'% bigger',b.left+b.width/2,labelY,570,465,'gold',16);
 return fx.stop;
}
