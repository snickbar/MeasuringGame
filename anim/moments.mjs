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
