// Short, decorative beats. Attach effects to the moving thing when possible.
// Only flights between unrelated elements need screen coordinates.
const gold = '#ffac14', ease = 'cubic-bezier(.18,.79,.29,1)';
const reduced = () => document.documentElement.dataset.motion === 'reduce' ||
  (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);
const box = el => el?.getBoundingClientRect();
const mid = r => ({x:r.left+r.width/2, y:r.top+r.height/2});
const pose = (x,y,s=1,r=0) => `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
function piece(parent,css='') {
  const el = document.createElement('span');
  el.className = 'moment-fx';
  el.setAttribute('aria-hidden','true');
  el.style.cssText = css;
  parent.append(el);
  return el;
}
function motion(el,frames,duration,delay=0,easing=ease) {
  return el.animate(frames,{duration,delay,easing,fill:'backwards'});
}
function transient(el,frames,duration,delay,easing) {
  const a = motion(el,frames,duration,delay,easing);
  a.onfinish = a.oncancel = () => el.remove();
}
function overlay(anchor,ms) {
  const layer = piece(document.body,'position:fixed;inset:0;z-index:99998;overflow:clip');
  const screen = anchor.closest('.screen,#hud,#lobby-screen');
  const remove = () => { observer.disconnect(); layer.remove(); };
  const observer = new MutationObserver(() => {
    if (!anchor.isConnected || !anchor.getClientRects().length) remove();
  });
  if(screen) observer.observe(screen,{attributes:true,attributeFilter:['class','data-phase']});
  setTimeout(remove,ms);
  return layer;
}
function pop(el,at,ms=350) {
  motion(el,[{scale:'.53',opacity:0},{scale:'1.13',opacity:1,offset:.58},{scale:'1'}],ms,at);
}
function flash(el,at,color=gold,ms=580) {
  const glow=piece(el,`inset:0;border-radius:12px;box-shadow:inset 0 0 15px ${color},0 0 14px ${color};border:2px solid ${color}`);
  transient(glow,[{opacity:0},{opacity:1,offset:.25},{opacity:.82,offset:.6},{opacity:0}],ms,at);
}
function gleam(el,at,ms=430) {
  const sheen=piece(el,'inset:0;overflow:clip;border-radius:12px');
  const light=piece(sheen,'height:100%;width:58%;left:-62%;top:0;background:linear-gradient(110deg,transparent 15%,#fff9 43%,transparent 46%,#fffc 60%,transparent 80%)');
  const a=motion(light,[{translate:'0 0'},{translate:'294% 0'}],ms,at,'linear');
  a.onfinish=a.oncancel=()=>sheen.remove();
}
function located(parent,x,y,w,h=w) {
  return piece(parent,`left:calc(${x} - ${w/2}px);top:calc(${y} - ${h/2}px);width:${w}px;height:${h}px`);
}
function ring(parent,x,y,r,at,c=gold) {
  const el=located(parent,x,y,r*2);
  Object.assign(el.style,{border:'3px solid '+c,borderRadius:'50%',boxShadow:'0 0 6px #fff1bb,inset 0 0 7px #fff6c9'});
  transient(el,[{opacity:0,transform:'scale(.35)'},{opacity:1,offset:.18},{opacity:0,transform:'scale(1.25)'}],430,at);
}
function star(parent,x,y,d,c=gold) {
  const el=located(parent,x,y,d);
  el.innerHTML=`<svg viewBox="0 0 32 32"><path d="M16 1Q19 13 31 16Q19 19 16 31Q13 19 1 16Q13 13 16 1Z" fill="#fffce3" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
  return el;
}
function burst(parent,x,y,at,r=54,n=9,c=gold) {
  for(let i=0;i<n;i++) {
    const a=i*2*Math.PI/n+.23,d=r*(.64+(i*7%11)/22),dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    const ray=i%3===1, angle=ray?a*57+90:0;
    const dot=ray?located(parent,x,y,4,16):star(parent,x,y,12+i*7%11,c);
    if(ray)Object.assign(dot.style,{border:'1px solid #fffcdf',background:c,borderRadius:'8px'});
    transient(dot,[{opacity:0,transform:pose(dx*.17,dy*.17,.18,45)},
      {opacity:1,transform:pose(dx*.72,dy*.72,1.12,angle),offset:.4},
      {opacity:0,transform:pose(dx,dy+6,.25,angle||70)}],470+i%4*46,at+i%3*25);
  }
}
function flight(layer,src,from,to,bend,at,ms,c=gold) {
  const x=from.x+'px',y=from.y+'px';
  const item=src?located(layer,x,y,34):star(layer,x,y,21);
  if(src) {
    const img=new Image(); img.alt=''; img.src=src; item.append(img);
    item.style.filter='drop-shadow(0 2px 3px #44300c66)';
  }
  const dx=to.x-from.x,dy=to.y-from.y;
  const path=u=>[dx*u,dy*u-4*bend*u*(1-u)];
  transient(item,Array.from({length:24},(_,k)=>{
    const u=k/23;
    return {transform:pose(...path(u),1+.38*Math.sin(Math.PI*u)-u**6,Math.sin(2*Math.PI*u)*17),opacity:k===0?0:1};
  }),ms,at,'cubic-bezier(.4,0,.61,1)');
  for(let k=1;k<10;k++) {
    const [sx,sy]=path(k/10);
    const tiny=star(layer,(sx+from.x)+'px',(sy+from.y+(k%2?3:-4))+'px',k%3===0?14:8,c);
    transient(tiny,[{opacity:0,scale:'.4'},{opacity:1,scale:'1'},{opacity:0,scale:'.1'}],235,at+ms*(.12+k*.082));
  }
}

export function stampPick(card,animate) {
  const dbl=card.id==='double-down-btn', stamp=card.querySelector('.pick-stamp');
  const circle=piece(card,'inset:4% 3%;rotate:-2deg;z-index:1');
  circle.innerHTML=`<svg viewBox="0 0 100 50" preserveAspectRatio="none"><path pathLength="1" d="M81 6 C116 21 95 49 51 48 C-11 49 -17 5 43 2 Q78 -1 91 12" fill="none" stroke="#cf3424" stroke-linecap="round" stroke-width="${dbl?1.45:3.15}" stroke-dasharray="1"/></svg>`;
  if(!animate||reduced())return;
  motion(circle.querySelector('path'),[{strokeDashoffset:1},{strokeDashoffset:0}],320,0,'linear');
  motion(stamp,[{opacity:0,transform:pose(8,-52,1.5,20)},{opacity:1,transform:pose(4,-30,1.9,-13),offset:.3},
    {transform:pose(0,1,.9,-3),offset:.53},{transform:pose(-1,-6,1.39,7),offset:.74},{transform:'none'}],490,0,'linear');
  motion(card,[{translate:'0 0'},{translate:'0 3px',offset:.25},{translate:'0 -2px',offset:.61},{translate:'0 0'}],295,245);
  ring(stamp,'50%','50%',29,245);burst(stamp,'50%','50%',245,43,8);
  flash(card,245);gleam(card,315);
  if(dbl) {
    for(const x of ['10%','90%'])burst(card,x,'50%',305,51,7);
    pop(card.querySelector('.dd-pill'),245,610);
  }
}

export function roundSpark(label) {
  if(reduced())return;
  requestAnimationFrame(()=>{
    const dot=label.querySelector('.round-slot.current'),prev=dot?.previousElementSibling;
    if(!prev||!box(dot).width)return;
    const from=mid(box(prev)),to=mid(box(dot)),layer=overlay(label,1300);
    pop(prev,65);burst(layer,from.x+'px',from.y+'px',0,35,6,'#94c627');
    flight(layer,null,from,to,39,45,405);
    ring(layer,to.x+'px',to.y+'px',19,448);burst(layer,to.x+'px',to.y+'px',453,41);
    pop(dot,420);pop(label.querySelector('.round-text'),420,330);
    gleam(dot.parentElement,577,510);
  });
}

export function discoveries(facts,cards) {
  if(reduced()||!facts)return;
  const dest=box(document.getElementById('toolbar-awards-btn'));
  let count=0;
  facts.querySelectorAll('.qw-fact').forEach((fact,i)=>{
    const card=cards[i];
    if(!fact.classList.contains('qw-new')||!box(card)?.width||!box(fact).width)return;
    const at=count++*245;
    flash(card,at);gleam(card,at+20,460);gleam(fact,at+285);
    const check=piece(fact,'right:-4px;top:-8px;width:18px;height:18px;background:linear-gradient(#94d453,#216b28);border:2px solid #fff;border-radius:50%;box-shadow:0 1px 3px #80511866');
    check.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 12l4 4 8-9" fill="none" stroke="white" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    motion(check,[{opacity:0,transform:pose(0,-18,1.9,-32)},{opacity:1,transform:pose(0,1,.85,7),offset:.54},{transform:'none'}],335,at+130);
    burst(check,'50%','50%',at+300,34,7);
    const src=card.querySelector('img')?.src;
    if(!dest?.width||!src)return;
    const layer=overlay(fact,at+1950),to=mid(dest);
    flight(layer,src,mid(box(card)),to,38,at+480,710);
    ring(layer,to.x+'px',to.y+'px',26,at+1170);
    burst(layer,to.x+'px',to.y+'px',at+1170,36,7);
  });
}

export function lobbyArrival(card,seat) {
  if(reduced())return;
  const avatar=card.querySelector('.player-avatar');
  // Reveal the real card with its equipped border. Leave its paint and stacking order intact.
  const reveal=[{opacity:0,clipPath:'inset(-16px 103% -16px -16px)'},{opacity:1,clipPath:'inset(-16px)'}];
  const r=box(avatar);
  if(!r.width||r.top>innerHeight||r.bottom<0) {
    if(box(seat)?.width)pop(seat,430);
    return;
  }
  const layer=overlay(card,1250),copy=avatar.cloneNode(true);
  copy.classList.remove('lobby-drag');copy.removeAttribute('data-drag-pid');
  const holder=located(layer,mid(r).x+'px',mid(r).y+'px',r.width,r.height);
  holder.classList.add('moment-seat');holder.append(copy);
  motion(card,reveal,455,345);
  motion(avatar,[{opacity:0},{opacity:0}],610);
  transient(holder,[{opacity:0,transform:pose(-72,-52,.66,-20)},{opacity:1,transform:pose(-16,-67,1.14,10),offset:.34},
    {transform:pose(0,0),offset:.69},{transform:pose(0,-9,1.05),offset:.85},{transform:'none'}],620,0,'linear');
  burst(layer,mid(r).x+'px',mid(r).y+'px',410,55,9,'#27b8d7');
  gleam(card,670,485);
  if(box(seat)?.width) {
    const {x,y}=mid(box(seat));
    ring(layer,x+'px',y+'px',15,452,'#75ba2c');burst(layer,x+'px',y+'px',470,28,5,'#75ba2c');pop(seat,430);
  }
}

export function readyCheck(button,ready) {
  if(button.classList.contains('moment-ready')===ready)return;
  button.classList.toggle('moment-ready',ready);
  button.textContent=ready?"You’re ready":"Ready to play";
  if(!ready)return;
  const check=document.createElementNS('http://www.w3.org/2000/svg','svg');
  check.setAttribute('viewBox','0 0 30 30');check.setAttribute('aria-hidden','true');
  check.innerHTML='<path pathLength="1" d="M7 16l5 5L23 9" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/>';
  button.prepend(check);
  if(reduced())return;
  motion(button,[{clipPath:'inset(0 99% 0 0 round 26px)'},{clipPath:'inset(0 0 0 0 round 26px)'}],360,100);
  pop(check,180);motion(check.firstChild,[{strokeDashoffset:1},{strokeDashoffset:0}],240,305);
  burst(button,'32%','50%',350,48,8,'#7bc941');gleam(button,470,490);
}

// Keep the same result schedule. Borrow the last beat of the drumroll for the pencil.
export function closeFinish(winner,runner) {
  const gap=winner?.accuracyPercent-runner?.accuracyPercent;
  return !!runner && !runner.isClosest && gap>0 && gap<=1.000001 && !reduced();
}
function ribbon(card,text) {
  const tag=piece(card);
  tag.classList.add('moment-ribbon');
  tag.textContent=text;
  return tag;
}
export function suspense(li) {
  const tag=ribbon(li,'Too close to call!');
  pop(tag,0,250);
  flash(li.querySelector('.rv-paper'),0);
  const next=li.nextElementSibling?.querySelector('.rv-paper');
  if(next)flash(next,210);
  const paper=li.querySelector('.rv-paper'),groups=paper.querySelectorAll('.hand-num g');
  const last=groups[groups.length-1];
  if(!last)return;
  const when=(groups.length-1)*90+50;
  for(const path of last.children) {
    path.style.animationDelay=(when+455)+'ms';
    path.style.animationDuration='138ms';
  }
  const mark=piece(paper,'font:700 29px/1 Fredoka,sans-serif;color:#a05a18;top:50%;translate:-50% -50%');
  mark.textContent='?';
  const glyph=box(last),r=box(paper);
  mark.style.left=(mid(glyph).x-r.left)/r.width*100+'%';
  transient(mark,[{opacity:0,scale:'.3'},{opacity:1,scale:'1.1',offset:.2},{opacity:.8,scale:'.9',offset:.5},
    {opacity:1,scale:'1.2',offset:.78},{opacity:0,scale:'.3'}],455,when,'linear');
}
export function finish(li,instant=false) {
  const tag=li.querySelector('.moment-ribbon')||ribbon(li,'');
  tag.textContent='By a whisker!'; tag.classList.add('moment-won');
  if(instant)return;
  pop(tag,0);
  const paper=li.querySelector('.rv-paper');
  flash(paper,0,'#71ac25',850);burst(paper,'85%','35%',0,53,10);gleam(paper,180);
}

// Save only the artwork. Never clone a live button or a listener into the flight layer.
export function papersBefore(row,own) {
  if(reduced())return;
  return [...row.children,own].map(el=>({id:el.dataset.paper,r:box(el),art:el.innerHTML,cls:el.className}));
}
export function peelPapers(row,own,old,origin,src) {
  if(!old?.length||!box(row).width)return;
  const layer=overlay(row,1750),left=[...row.children,own],to=mid(box(row));
  const at=origin?465:0;
  if(origin)powerFlight(layer,'fifty',src,origin,to);
  let n=0;
  for(const {id,r,art,cls} of old) {
    const kept=left.find(el=>el.dataset.paper===id);
    if(kept) {
      const dest=box(kept);
      motion(kept,[{translate:`${mid(r).x-mid(dest).x}px ${mid(r).y-mid(dest).y}px`,scale:String(r.width/dest.width)},{translate:'0 0',scale:'1'}],430,at+160);
      if(kept!==own)gleam(kept,at+500);
    } else {
      const copy=piece(layer);
      copy.className=cls;
      copy.innerHTML=art;
      Object.assign(copy.style,{position:'absolute',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',pointerEvents:'none'});
      const dir=r.left<to.x?-1:1;
      transient(copy,[{opacity:1,transform:'none'},{opacity:1,transform:pose(0,-9,1.03,6*dir),offset:.34},
        {opacity:0,transform:pose(35*dir,-29,.3,30*dir)}],325,at+n++*80);
    }
  }
}

function powerFlight(layer,id,src,from,to) {
  const c={small:'#21acd6',big:'#ee8212',buffer:'#03b997',reveal:'#ae50db',fifty:'#8c61dc'}[id];
  ring(layer,from.x+'px',from.y+'px',23,0,c);
  flight(layer,src,from,to,68,0,485,c);
  burst(layer,to.x+'px',to.y+'px',433,id==='fifty'?74:45,9,c);
  return c;
}
function powerTarget(mode,id) {
  const quick=mode==='quick';
  const root=document.getElementById(quick?'hud':mode+'-content');
  return id==='buffer'?root?.querySelector(quick?'#guess-display':'.dc-display'):
    root?.querySelectorAll(quick?'#q-preview .qp':'.dc-pic')[id==='big'?1:0];
}
export function previousPicture(mode,id) {
  if(reduced())return;
  const img=powerTarget(mode,id)?.querySelector('img');
  return img?.complete ? img.currentSrc||img.src : null;
}
export function powerImpact(id,src,origin,mode,previous) {
  if(reduced()||!origin||id==='fifty')return;
  const target=powerTarget(mode,id);
  const r=box(target);
  if(!r?.width||!r.height)return;
  const layer=overlay(target,1800),to=mid(r);
  const c=powerFlight(layer,id,src,origin,to);
  if(id==='buffer') {
    const band=located(layer,to.x+'px',to.y+'px',r.width,r.height);
    Object.assign(band.style,{borderRadius:'9px',boxShadow:'inset 0 0 0 2px #108570,inset 0 0 12px #46eec58a'});
    transient(band,[{clipPath:'inset(-10px 48%)'},{clipPath:'inset(-10px 0)',offset:.32},{opacity:1,offset:.8},{opacity:0}],1300,465);
    const tag=piece(band,'right:2px;top:-9px;border-radius:14px;background:#0c7863;color:white;font:700 13px Fredoka,sans-serif;padding:1px 6px;border:2px solid white');
    tag.textContent='+10%';pop(tag,645);
    for(const sign of [-1,1]) {
      const link=located(layer,to.x+'px',to.y+'px',30,17);
      Object.assign(link.style,{border:'4px solid '+(sign>0?'#ba55dd':'#13caba'),borderRadius:'13px',boxShadow:'0 0 0 1px white',rotate:'-35deg'});
      transient(link,[{translate:65*sign+'px 0',opacity:0},{translate:8*sign+'px 0',opacity:1,offset:.47},{translate:8*sign+'px 0',opacity:0}],460,375);
    }
  }else{
    if(previous) {
      const face=located(layer,to.x+'px',to.y+'px',r.width,r.height);
      Object.assign(face.style,{borderRadius:'12px',border:'2px solid #ecdcc0',background:'#fffdf6',padding:'5px',zIndex:'1'});
      const img=new Image();img.alt='';img.src=previous;face.append(img);
      transient(face,[{transform:'none'},{transform:'perspective(300px) rotateX(-90deg)'}],175,275,'ease-in');
    }
    motion(target,[{opacity:0,transform:'perspective(300px) rotateX(95deg)'},{opacity:1,transform:'perspective(300px) rotateX(-14deg)',offset:.66},{transform:'none'}],390,445);
    flash(target,465,c);gleam(target,550);
  }
}
export function lens(layer,origin,src) {
  if(reduced()||!origin)return;
  const to={x:innerWidth/2,y:innerHeight*.45};
  const fx=overlay(layer,1200);
  powerFlight(fx,'reveal',src,origin,to);
  ring(fx,to.x+'px',to.y+'px',140,465,'#a16dcc');
  motion(layer,[{clipPath:'circle(0px at 50% 45%)'},{clipPath:'circle(80vmax at 50% 45%)'}],350,465);
}

export function claim(row,coins,elapsed=0) {
  if(reduced()||!box(row)?.width)return;
  const medal=row.querySelector('.ach-medal');
  motion(medal,[{transform:'none'},{transform:'perspective(340px) translateY(-7px) rotateY(110deg) scale(1.25)',offset:.28},
    {transform:'perspective(340px) translateY(-12px) rotateY(360deg) scale(1.43)',offset:.62},{transform:'none'}],785);
  burst(row,'11%','50%',390,65,10);gleam(row,390,410);
  if(coins>0) {
    const amount=piece(row,'top:18%;right:9%;font:700 23px Fredoka,sans-serif;color:#7b4205;text-shadow:0 2px white,2px 0 white,-2px 0 white,0 -2px white');
    amount.textContent='+'+coins;
    transient(amount,[{opacity:0,transform:pose(0,0,.55)},{opacity:1,transform:pose(0,-10,1.1),offset:.38},{opacity:0,transform:pose(0,-57)}],690,155);
  }
  // A profile sync can rebuild the list mid-flip. Resume at the same point.
  const h=box(row).height;
  row.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -10px'}],
    {duration:315,delay:815,easing:ease,fill:'forwards'});
  row.animate([{height:h+'px',marginBottom:'8px'},{height:'0px',paddingBlock:'0px',marginBottom:'0px',borderBlockWidth:'0px'}],
    {duration:365,delay:890,easing:ease,fill:'forwards'});
  if(elapsed>0)for(const a of row.getAnimations({subtree:true})) {
    if(!a.animationName && !a.transitionProperty)a.currentTime=elapsed;
  }
}
export function coinLanding(target,ms) {
  if(reduced()||!target)return;
  const layer=overlay(target,ms+800),{x,y}=mid(box(target));
  burst(layer,x+'px',y+'px',ms,44);
  ring(layer,x+'px',y+'px',27,ms);
}

// Keep the modal and its layout stationary, including on Android. Animate the
// border's paint and a separate avatar inside a fixed-size illustration.
export function borderUnlock(mat,art,avatar) {
  const stage=piece(mat,'position:relative;width:170px;height:190px;grid-area:1/1');
  stage.classList.add('moment-border');
  stage.innerHTML=avatar;
  mat.append(art);
  art.style.gridArea='1/1';art.style.zIndex='2';
  if(reduced())return;
  const pts=['110% -10%','110% 110%','-10% 110%','-10% -10%','50% -10%'];
  const clipPath=i=>'polygon(50% 50%,50% -10%,'+pts.map((_,j)=>i<0?'50% -10%':pts[Math.min(i,j)]).join(',')+')';
  motion(art,[-1,0,1,2,3,4].map(i=>({clipPath:clipPath(i)})),780,0,'linear');
  if(stage.firstElementChild)pop(stage.firstElementChild,670,480);
  const shine=piece(mat,'position:relative;width:170px;height:190px;grid-area:1/1;z-index:3');
  const glint=star(shine,'50%','7%',30);
  transient(glint,[[0,0],[62,0],[68,162],[-65,162],[-68,0],[0,0]].map(([x,y],i)=>({transform:pose(x,y,1,i*90),opacity:i===5?0:1})),780,0,'linear');
  for(const x of ['12%','88%'])for(const y of ['8%','92%'])burst(shine,x,y,750,39,5);
  gleam(shine,1050,615);
}

function pennant(parent,text,at,green=false) {
  const flag=piece(parent);
  flag.classList.add('moment-pennant');
  if(green)flag.classList.add('sea');
  const label=document.createElement('b');
  label.textContent=text;
  flag.append(label);
  motion(flag,[{scale:'.04 .5',rotate:'-10deg',opacity:0},{opacity:1,scale:'1.1 1.14',rotate:'2deg',offset:.53},
    {scale:'.98',rotate:'-1deg',offset:.8},{scale:'1',rotate:'0deg'}],540,at,'ease-in-out');
  gleam(label,at+570,500);
  return flag;
}
function sprinkle(parent,x,y,at,r,count) {
  for(let i=0;i<count;i++){
    const a=(i+.4)*Math.PI*2/count;
    const dot=located(parent,x,y,5+i%3,7+i%6);
    dot.style.background=['#ef5272','#ffc437','#37c6ae','#ff8336','#9b6bd8'][i%5];
    dot.style.borderRadius='2px';
    const dx=Math.cos(a)*r*(.65+i%4*.11),dy=Math.sin(a)*r*.6;
    transient(dot,[{opacity:0,transform:pose(0,0,.3)},{opacity:1,transform:pose(dx*.78,dy-10,1,160),offset:.5},
      {opacity:0,transform:pose(dx,dy+42,.6,310)}],700+i%4*85,at+i%5*14);
  }
}
export function personalRecord(hero,old,first) {
  const number=hero.querySelector('.wb-over-num'),badge=hero.querySelector('.wb-over-badge');
  const animate=first&&!reduced(),lead=old>0?350:0;
  number.style.animation=badge.style.animation='none';
  badge.classList.add('moment-record');
  badge.textContent='New personal best!';
  if(!animate)return;
  const y=(number.offsetTop+number.offsetHeight/2)+'px';
  if(old>0) {
    for(const d of [-1,1]) {
      const half=located(hero,'50%',y,200,46);
      half.classList.add('moment-plaque');
      half.style.clipPath=d<0?'polygon(0 0,51% 0,48% 53%,52% 65%,48% 100%,0 100%)':'polygon(51% 0,100% 0,100% 100%,48% 100%,52% 65%,48% 53%)';
      half.textContent='Best '+old;
      transient(half,[{transform:'none'},{transform:pose(0,1,.94),offset:.24},{transform:'scale(1.08,.92)',offset:.35},
        {transform:pose(d*92,-22,.95,d*17),opacity:1,offset:.55},{transform:pose(d*155,47,.72,d*53),opacity:0}],945,35,'ease-in-out');
    }
  }
  motion(number,[{transform:'scale(.1)',opacity:0},{transform:pose(0,-9,1.2,-4),opacity:1,offset:.41},
    {transform:pose(0,3,.95,2),offset:.68},{transform:'none'}],610,lead,'ease-in-out');
  sprinkle(hero,'50%',y,lead+50,152,22);
  const offset=Math.min(hero.clientWidth*.39,50+number.textContent.length*24);
  if(number.textContent.length<=3)for(const d of [-1,1]){
    const x='50% '+(d<0?'-':'+')+' '+offset+'px';
    const s=located(hero,x,y,36);
    s.style.background='url(icons/flair/star.webp) center/contain no-repeat';
    s.style.rotate=d*13+'deg';
    motion(s,[{transform:pose(-d*30,15,0,-d*120),opacity:0},{transform:pose(d*5,-4,1.2,d*17),opacity:1,offset:.66},{transform:'none'}],645,lead+120,'ease-out');
    burst(hero,x,y,lead+390,43,7);
    gleam(s,lead+1200+d*110);
  }
  const flag=pennant(badge,'New personal best!',lead+350);
  flag.style.inset='-6px -25px';
}

// One clock for the rocket, fill, percentage and star crossings, including
// frames skipped by a slow device. Strictly greater matches worldStarsFor.
export function rocketMeter(bar,num,from,to,thresholds,alive,update,sound,done) {
  const fill=bar.querySelector('.wl-progress-fill'),scale=fill.parentElement;
  const markers=[...bar.querySelectorAll('.wl-progress-marker')];
  const duration=1600,started=performance.now();
  bar.style.setProperty('--wl-t','0s linear');
  const earned=thresholds.map(v=>from>v);
  let trail=0,won=false;
  const ignite=i=>{
    won=true;
    const x=thresholds[i]+'%', color=['#ff9d2b','#29efd0','#ffdd36'][i];
    markers[i].classList.add('earned');
    motion(markers[i].querySelector('.wl-progress-star'),[{transform:'none'},{transform:pose(0,-4,1.58,-14),offset:.4},{transform:'none'}],535,0,'ease-in-out');
    const fire=located(scale,x,'-15px',54);
    fire.style.cssText+=';background:url(icons/flair/fw-peony.webp) center/contain no-repeat;filter:hue-rotate('+(i*102)+'deg);z-index:1';
    transient(fire,[{opacity:0,scale:'.01'},{opacity:.98,scale:'.71',offset:.3},{opacity:.85,scale:'1',offset:.6},{opacity:0,scale:'1.17'}],530,45,'linear');
    ring(scale,x,'50%',20,0,color);burst(scale,x,'50%',0,33,8,color);
    sound();
  };
  function step(now){
    if(!alive())return;
    const instant=reduced(),t=instant?1:Math.min(1,Math.max(0,(now-started)/duration));
    const u=t*t*(3-2*t), value=t===1?to:from+(to-from)*u;
    fill.style.setProperty('--accuracy',value+'%');
    update(value);
    thresholds.forEach((v,i)=>{
      if(value>v&&!earned[i]&&!instant)ignite(i);
      earned[i]=value>v;
      markers[i].classList.toggle('earned',earned[i]);
    });
    bar.classList.toggle('three-stars',earned.every(Boolean));
    if(to>from && u>trail && t<1){
      trail=u+1/17;
      const spark=star(scale,value+'%','-20px',9,'#ffd24c');
      transient(spark,[{opacity:0},{opacity:1,scale:'1.2',offset:.35},{opacity:0,scale:'.25',translate:'-18px 1px'}],475);
    }
    if(t<1){requestAnimationFrame(step);return;}
    scale.setAttribute('aria-valuenow',String(to));
    scale.setAttribute('aria-valuetext',num.textContent+' accurate, currently '+earned.filter(Boolean).length+' of 3 stars');
    if(instant)return;
    if(won){
      const ship=bar.querySelector('.wl-rocket');
      motion(ship,[{translate:'0 0'},{translate:'-6px -6px',rotate:'-13deg',offset:.38},{translate:'0 0',rotate:'0deg'}],550);
      gleam(fill.querySelector('.wl-bar'),250,805);
      flash(num,120,gold,760);
      for(const x of ['5%','95%'])burst(num,x,'50%',150,36,6);
    }
    done();
  }
  requestAnimationFrame(step);
}

export function flairUnlocked(mat) {
  mat.style.position='relative';
  for(const x of ['23%','77%'])burst(mat,x,'50%',238,61,7,'#ff6c77');
}
export function flairEquipped(doc,id,src,origin) {
  const slot=doc.getElementById('cosm-random-slot');
  if(!slot||reduced())return;
  // The local profile listener may render the updated selection a frame later.
  const start=performance.now();
  function land(){
    if(!slot.getClientRects().length||reduced()||doc.querySelector('dialog[open]'))return;
    const target=[...slot.querySelectorAll('[data-flair]')].find(el=>el.dataset.flair===id);
    if(!target){if(performance.now()-start<800)requestAnimationFrame(land);return;}
    const strip=target.closest('.cosm-thumbs'),bounds=box(strip);
    if(bounds.bottom<70||bounds.top>innerHeight)return;
    const before=box(target);
    strip.scrollLeft+=Math.max(0,before.right-bounds.right+4)+Math.min(0,before.left-bounds.left-4);
    const r=box(target),from=mid(origin),to=mid(r);
    const layer=overlay(target,1650),size=Math.min(origin.width,origin.height);
    const item=located(layer,from.x+'px',from.y+'px',size);
    const img=new Image();img.alt='';img.src=src;item.append(img);
    const dx=to.x-from.x,dy=to.y-from.y,sign=dx>0?-1:1;
    const curve=u=>[dx*u+sign*Math.sin(u*Math.PI)*Math.min(innerWidth*.17,64),dy*u-45*Math.sin(u*Math.PI)];
    transient(item,Array.from({length:25},(_,j)=>{
      const u=j/24;
      return {transform:pose(...curve(u),1+(Math.min(r.width,r.height)/size-1)*u,14*Math.sin(2*Math.PI*u))};
    }),700,0,'ease-in-out');
    for(let i=1;i<=9;i++){
      const [x,y]=curve(i/10);
      const tiny=located(layer,(from.x+x)+'px',(from.y+y)+'px',10+i%3*4);
      tiny.style.background='url("'+src+'") center/contain no-repeat';
      transient(tiny,[{opacity:0,scale:'0'},{opacity:.96,scale:'1',offset:.35},{opacity:0,transform:pose(2,-9,.52,25)}],340,120+i*50);
    }
    motion(target.parentElement,[{opacity:0},{opacity:0},{opacity:1}],110,622);
    ring(layer,to.x+'px',to.y+'px',29,667,'#ef5983');
    burst(layer,to.x+'px',to.y+'px',665,60,11,'#ff5273');
    target.style.position='relative';flash(target,711,'#ff7477');gleam(target,905);
    pop(slot.querySelector('h4 small'),686);
  }
  requestAnimationFrame(land);
}

// Give one player the spotlight per round. A tie at either end never announces
// a last-to-first comeback. Only use the prior scoreboard actually shown.
let lastClimb;
export function rankClimb(ranked,oldRanks,scores,points,me,key){
  if(lastClimb===key || !points || ranked.length<2)return;
  const candidates=[];
  for(const {id,rank,score} of ranked){
    const places=oldRanks[id]-rank, gain=points[id];
    if(!(places>0 && gain>0 && score-scores[id]===gain))continue;
    const comeback=rank===1 && ranked[1].rank!==1 && oldRanks[id]===ranked.length;
    if(comeback || places>=2 || id===me)candidates.push({id,places,gain,comeback,rank});
  }
  candidates.sort((a,b)=>Number(b.comeback)-Number(a.comeback)||Number(b.id===me)-Number(a.id===me)||b.places-a.places);
  if(candidates.length)lastClimb=key;
  return candidates[0];
}
export function moveUp(card,old,{id,places,gain,comeback},summary){
  const r=box(card),dy=old.top-r.top;
  if(!r.width || r.bottom<0 || r.top>innerHeight-104 || reduced())return false;
  const delay=475,ms=comeback?880:660,land=delay+ms;
  // Keep the actual card and its equipped edge together inside the sidebar.
  motion(card,[{transform:pose(0,dy),zIndex:3},{transform:pose(-2,dy+3),zIndex:3,offset:.14},
    {transform:pose(-6,dy*.67,1,-2),zIndex:3,offset:.38},{transform:pose(-5,dy*.21,1,1),zIndex:3,offset:.65},
    {transform:pose(0,-4),zIndex:3,offset:.88},{transform:'none',zIndex:3}],ms+190,delay-190,'ease-in-out');
  const crown=card.querySelector('.sc-crown');
  if(comeback&&crown){
    crown.style.animation='none';
    motion(crown,[{opacity:0,transform:pose(3,-2,.2,-40)},{opacity:1,transform:pose(4,-3,1.25,8),offset:.5},
      {transform:pose(2,4,.97,-20),offset:.7},{transform:pose(1,-1,1.1,-10),offset:.86},{transform:'rotate(-16deg)'}],610,land-235,'ease-in-out');
  }
  const tint=comeback?gold:'#39c98b';
  const inset=piece(card,'inset:6px;border-radius:8px;z-index:0');
  flash(inset,land-90,tint);gleam(inset,land+100);setTimeout(()=>inset.remove(),land+700);
  requestAnimationFrame(()=>{
    if(!card.isConnected || !summary.getClientRects().length)return;
    const layer=overlay(summary,land+2130),pos=box(card);
    const dest={x:pos.left,y:pos.top-dy};
    const source=[...summary.children].find(el=>el.dataset.id===id)?.querySelector('.roundpts');
    const amount=box(source);
    const start=amount?.width && amount.top>90 && amount.bottom<innerHeight-104 ? mid(amount) :
      {x:pos.left-75,y:Math.min(innerHeight-128,pos.top+22)};
    const delta=located(layer,start.x+'px',start.y+'px',48,30);
    delta.classList.add('moment-points');delta.textContent='+'+gain;
    const dx=pos.left+pos.width*.45-start.x,endY=Math.min(innerHeight-116,pos.top+pos.height*.45),dy2=endY-start.y;
    transient(delta,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:pose(dx*.47,dy2*.48-36,1.1,-8),offset:.5},
      {opacity:1,transform:pose(dx,dy2,.85),offset:.88},{opacity:0,transform:pose(dx,dy2,.3)}],480,20,'ease-in-out');
    const n=Math.min(places,4);
    for(let k=0;k<n;k++){
      const arrow=located(layer,(dest.x-15)+'px',(dest.y+dy*(1-(k+.5)/n)+20)+'px',19,15);
      arrow.classList.add('moment-chevron');
      transient(arrow,[{transform:pose(0,10,.35),opacity:0},{opacity:1,transform:pose(0,-3,1.15),offset:.35},{transform:pose(0,-27,.84),opacity:0}],510,delay+k*ms/n);
    }
    const x=dest.x+'px',y=dest.y+'px';
    burst(layer,x,y,land+27,comeback?56:35,comeback?11:6,tint);
    // Keep the message clear of the mascot and the adjacent player's points.
    const board=box(document.querySelector('#hud .question-prompt'));
    const baseline=board?.bottom || dest.y-20;
    const width=Math.min(204,dest.x-36);
    const banner=located(layer,(comeback?dest.x/2+10:dest.x-65)+'px',(baseline-12)+'px',comeback?width:88,comeback?40:28);
    if(comeback){
      pennant(banner,'Last to first!',land+300,true);
      for(const edge of ['0%','100%'])sprinkle(banner,edge,'50%',land+565,42,9);
    }else{
      banner.classList.add('moment-places');
      banner.textContent='▲ '+places+(places===1?' place':' places');
      pop(banner,land-130);
    }
    transient(banner,[{opacity:1},{opacity:0}],240,land+(comeback?1720:1040));
    // All screen-coordinate decorations are disposable if the target moves.
    const stop=()=>layer.remove();
    const scroller=card.parentElement;
    scroller.addEventListener('scroll',stop,{once:true});
    setTimeout(()=>scroller.removeEventListener('scroll',stop),land+2150);
  });
  return true;
}

let packObserver;
const stamped=new Set();
export function monthlySets(root,owner,history){
  packObserver?.disconnect();
  const packs=root.querySelectorAll('[data-month-pack]');
  if(!packs.length)return;
  packObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const title=entry.target;
      if(!title.isConnected||entry.intersectionRatio<.9)continue;
      const group=title.parentElement, key='mg_set_v1_'+owner+'_'+group.dataset.monthPack;
      if(stamped.has(key)||group.querySelector('.items-row[hidden]'))continue;
      packObserver.unobserve(title);
      stamped.add(key);
      try{if(localStorage.getItem(key))continue;localStorage.setItem(key,'1');}catch{}
      if(!reduced())completeSet(group,history);
    }
  },{threshold:.9,rootMargin:'-152px 0px -210px 0px'});
  for(const group of packs){
    const tiles=group.querySelectorAll('.items-row');
    if(!tiles.length||group.querySelector('.locked'))continue;
    const title=group.querySelector('.items-pack-title');
    title.classList.add('moment-set');
    const count=document.createElement('span');
    count.className='moment-collected';count.textContent='✓ '+tiles.length+' of '+tiles.length+' collected';
    title.append(count);
    const medal=piece(title);
    medal.classList.add('moment-seal');
    medal.innerHTML='<svg viewBox="0 0 60 70"><path d="m14 36-6 29 12-6 7 7 5-27 5 27 7-7 10 6-8-29" fill="#d84636" stroke="#803220" stroke-width="2.5" stroke-linejoin="round"/><circle cx="30" cy="28" r="26" fill="#ffa52a" stroke="#884015" stroke-width="2.4"/><circle cx="30" cy="28" r="21" fill="#ffdf78" stroke="#fff7b5" stroke-width="2"/></svg><img src="icons/flair/star.webp" alt="">';
    if(!reduced())packObserver.observe(title);
  }
}
function completeSet(group,history){
  const seal=group.querySelector('.moment-seal'), count=group.querySelector('.moment-collected');
  const tiles=[...group.querySelectorAll('.sticker.found')];
  const seen=tile=>history?.[tile.dataset.id]?.t||0;
  const last=tiles.reduce((a,b)=>seen(b)>seen(a)?b:a);
  const visible=tiles.filter(tile=>box(tile).top<innerHeight-42);
  const source=visible.includes(last)?last:visible[0];
  if(!source)return;
  // If the last discovery is offscreen, celebrate the visible set without
  // pretending a different tile was the last discovery.
  const at=1460;
  const local=el=>{const pt=mid(box(el)),r=box(group);return {x:pt.x-r.left-group.clientLeft,y:pt.y-r.top-group.clientTop}};
  const from=local(source),to=local(seal);
  if(source===last && seen(last)){
    const back=last.cloneNode(true);
    back.removeAttribute('tabindex');back.removeAttribute('role');back.removeAttribute('data-id');
    back.classList.replace('found','locked');
    back.querySelector('.items-name').textContent='???';
    back.setAttribute('aria-hidden','true');
    back.style.cssText='position:absolute;pointer-events:none;left:'+last.offsetLeft+'px;top:'+last.offsetTop+'px;width:'+last.offsetWidth+'px;height:'+last.offsetHeight+'px';
    last.parentElement.append(back);
    transient(back,[{transform:'perspective(320px) rotateY(0)'},{transform:'perspective(320px) rotateY(90deg)'}],254,120,'ease-in');
    motion(last,[{transform:'perspective(320px) rotateY(-90deg)'},{transform:'perspective(320px) rotateY(11deg) scale(1.05)',offset:.58},{transform:'none'}],434,374);
    burst(last,'50%','50%',540,74,12);
  }
  visible.slice(0,9).forEach((tile,i)=>flash(tile,530+i*65,gold,437));
  flight(group,'icons/flair/star.webp',from,to,67,800,684);
  motion(seal,[{opacity:0,transform:pose(0,-16,1.9,-39)},{opacity:1,transform:pose(0,2,.92,12),offset:.37},{transform:pose(0,-2,1.13,-3),offset:.64},{transform:'none'}],600,at,'ease-in-out');
  burst(seal,'50%','44%',at+150,60,12);ring(seal,'50%','44%',30,at+155);gleam(seal,at+510);
  pop(count,at+190);
  const band=located(group,'50%',(source.parentElement.offsetTop+76)+'px',224,48);
  pennant(band,'Set complete!',at+186,true);
  transient(band,[{opacity:1},{opacity:0}],300,at+1150);
  sprinkle(band,'50%','50%',at+357,136,19);
}
export {piece, motion, transient, pop, flash, gleam, located, ring, star, burst, box, mid, pose, reduced};
