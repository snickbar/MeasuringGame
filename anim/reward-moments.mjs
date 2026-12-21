import {goldBullseye} from './round-moments.mjs';
import {piece, motion, transient, pop, flash, gleam, located, ring, burst, box, mid, pose, reduced} from './moments.mjs';
import {HL_EMPTY_BOTTLE} from './high-low-bottles.mjs';
import {formatAccuracy} from './accuracy.mjs';

// The same cuts drive the small progress icon, the travelling pieces and the weld.
const cuts = {
  shield: {
    src:'icons/survival-shield-full.webp', color:'#199cfe',
    gaps:[[-3,-1],[3,-1],[0,4]], side:[[-70,-29,-34],[64,-42,40],[13,65,-28]],
    seams:['0,62 25,57 32,63 43,52 48,55 53,47 45,39 52,31 46,25 54,14 49,0','53,47 66,54 65,61 79,57 86,65 100,66']
  },
  bottle: {
    src:HL_EMPTY_BOTTLE, color:'#11b89e',
    gaps:[[0,3],[0,0],[0,-3]], side:[[-49,64,-24],[74,-6,40],[-30,-69,-29]],
    seams:['0,65 18,71 31,62 50,73 66,65 74,68 88,59 100,63','0,39 20,45 32,36 49,43 62,33 74,39 89,32 100,35']
  }
};
function polygons(type) {
  const [a,b] = cuts[type].seams;
  const flip = s => s.split(' ').reverse().join(' ');
  const points = a.split(' ');
  const shapes = type==='bottle'
    ? [a+' 100,100 0,100', b+' '+flip(a), '0,0 100,0 '+flip(b)]
    : [a+' 0,0', flip(points.slice(5).join(' '))+' '+b+' 100,0', points.slice(0,5).join(' ')+' '+b+' 100,100 0,100'];
  return shapes.map(poly=>'polygon('+poly.split(' ').map(v=>v.replace(',','% ')+'%').join(',')+')');
}
for (const type of Object.keys(cuts)) cuts[type].shapes=polygons(type);

function iconHtml(type,n,assembling=false) {
  const {shapes,gaps}=cuts[type];
  const src=new URL(cuts[type].src,document.baseURI).href;
  const parts=n===3 && !assembling ? '<i></i>' : shapes.map((shape,i)=>{
    const [x,y]=gaps[i];
    return `<i class="${i>=n?'unearned':''}" style="clip-path:${shape};transform:translate(${x}%,${y}%)"></i>`;
  }).join('');
  return `<span aria-hidden="true" class="shard-icon ${type}" style="--reward-art:url('${src}')">${parts}</span>`;
}
export function progressHtml(type,n) {
  const icon=iconHtml(type,n);
  const count=`<span class="fx-count${n===3?' ready':''}">${n===3?'Ready!':n+' / 3'}</span>`;
  if(type==='shield')return icon+count;
  return `<span class="hl-reserve-icon">${icon}</span><span class="hl-reserve-text"><span class="hl-reserve-name">Empty bottle</span>${n===3?'<span class="hl-ready">Ready!</span>':count}</span>`;
}

// Retain the committed result in the DOM. Only the visible counter lags until landing.
export function assemble(type,n,anchor,scene) {
  if(!anchor || !scene || ![1,2,3].includes(n) || reduced() || document.hidden)return;
  const r=box(scene), iconBox=box(anchor.querySelector('.shard-icon'));
  if(!r.width || !iconBox?.width || iconBox.bottom<0 || iconBox.top>innerHeight)return;
  const glass=type==='bottle', cfg=cuts[type], done=n===3;
  const small=glass ? r.height<230 : r.height<135;
  const d=glass ? (small?(done?78:70):(done?98:90)) : (small?(done?92:84):(done?112:98));
  const x=r.left+r.width*(glass ? (small ? .65 : .59) : .5);
  const y=glass ? r.bottom-(small?73:85) : r.top+r.height*.42;
  const original=[...anchor.childNodes];
  anchor.innerHTML=progressHtml(type,n-1);
  const medal=piece(document.body,`left:${x}px;top:${y}px;width:${d}px;height:${d}px`);
  medal.classList.add('fx-medal');
  const rays=piece(medal);
  rays.classList.add('fx-rays');
  motion(rays,[{rotate:'0deg',opacity:.5},{rotate:'63deg',opacity:1}],1750,0,'linear');
  medal.insertAdjacentHTML('beforeend',iconHtml(type,n,true));
  const icon=medal.querySelector('.shard-icon'), next=icon.children[n-1];
  const label=piece(medal);
  label.classList.add('bonus-label',type);
  label.textContent=done?(glass?'Empty bottle ready!':'Shield ready!'):(glass?'Bottle':'Shield')+' piece '+n+'/3';
  pop(label,300);
  motion(medal,[{opacity:0,scale:'.5'},{opacity:1,scale:'1.04',offset:.8},{scale:'1'}],270);
  const [dx,dy,angle]=cfg.side[n-1];
  motion(next,[{transform:pose(dx,dy,1.32,angle),opacity:0},
    {opacity:1,offset:.22,transform:pose(dx*.73,dy*.76,1.23,angle*.64)},
    {transform:next.style.transform,opacity:1}],410,95,'cubic-bezier(.45,0,.54,1)');
  burst(medal,'50%','50%',420,64,8,cfg.color);
  motion(icon,[{scale:'1'},{scale:'1.09'},{scale:'1'}],240,435);
  if(done) fuse(medal,icon,cfg,glass);

  const landAt=done?1570:1040, dest=mid(iconBox);
  for(const el of [label,rays]) transient(el,[{opacity:1},{opacity:0}],160,landAt-130);
  const flight=motion(medal,Array.from({length:24},(_,i)=>{
    const t=i/23, arch=Math.sin(t*Math.PI);
    return {transform:pose((dest.x-x)*t+(glass?1:-1)*arch*52,(dest.y-y)*t,1-.77*t,arch*(glass?16:-16))};
  }),405,landAt,'ease-in-out');

  // Leaving, skipping or changing rooms during the flight must clear the fixed overlay.
  const screen=anchor.closest('.screen,#hud');
  const observer=new MutationObserver(()=>{
    if(!anchor.isConnected || !anchor.getClientRects().length)clear();
  });
  if(screen)observer.observe(screen,{attributes:true,attributeFilter:['class','data-phase']});
  function clear() {
    observer.disconnect();
    if(!medal.isConnected)return;
    medal.remove();
    anchor.replaceChildren(...original);
    window.removeEventListener('resize',clear);
    document.removeEventListener('visibilitychange',clear);
  }
  window.addEventListener('resize',clear);
  document.addEventListener('visibilitychange',clear);
  flight.oncancel=clear;
  flight.onfinish=()=>{
    if(!medal.isConnected)return;
    clear();
    if(!anchor.isConnected)return;
    pop(anchor,0);
    burst(anchor.querySelector('.shard-icon'),'50%','50%',0,32,7,cfg.color);
  };
  return clear;
}

function fuse(medal,icon,cfg,glass) {
  for(const part of icon.children) {
    part.animate([{transform:part.style.transform},{transform:'translate(0,0)'}],
      {delay:620,duration:245,fill:'forwards',easing:'ease-in'});
  }
  const full=document.createElement('i');
  icon.append(full);
  motion(full,[{opacity:0},{opacity:1,filter:'brightness(1.6)'},{filter:'brightness(1)'}],340,840);
  const seam=piece(icon);
  seam.classList.add('spark-seams');
  seam.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+cfg.seams.map(p=>
    '<polyline points="'+p+'" fill="none" stroke="#fffde5" pathLength="1" stroke-dasharray="1" stroke-linejoin="round" stroke-width="4"/>'
  ).join('')+'</svg>';
  for(const path of seam.querySelectorAll('polyline'))motion(path,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],210,682,'linear');
  transient(seam,[{opacity:1},{opacity:0}],210,899);
  motion(icon,[{scale:'.92'},{scale:'1.13',offset:.43},{scale:'1'}],350,825);
  burst(medal,'50%','50%',858,103,14);
  ring(medal,'50%','50%',73,860,'#fff1a3');
  if(glass)for(let i=0;i<10;i++){
    const bubble=located(medal,(8+((i*37)%87))+'%','78%',7+i%4*3);
    bubble.style.cssText+=';border-radius:50%;border:1.5px solid white;background:radial-gradient(circle at 35% 25%,white 8%,#caffff55 25%,#25bfd2bb)';
    transient(bubble,[{translate:'0 0',opacity:0},{opacity:1,offset:.25},{translate:((i%2?-1:1)*24)+'px -139px',opacity:0}],680,860+i*19);
  }
}

export function bufferBoost(note, rescue=false) {
  if(!note || reduced() || document.hidden)return;
  const value=note.querySelector('.pu-boost-after');
  const from=Number(note.dataset.before), to=Number(note.dataset.after);
  if(!value || !(to>from))return;
  const card=note.closest('.wb-verdict');
  const heading=rescue && card?.querySelector('.wb-verdict-t');
  const accuracy=card?.querySelector('.sv-answer-accuracy');
  const finalHeading=heading?.textContent, finalNumber=accuracy?.textContent;
  const icon=note.querySelector('.pu-result-icon');
  pop(note,65);
  gleam(note,375,595);
  if(icon)motion(icon,[{rotate:'18deg'},{rotate:'-19deg',scale:'1.29'},{rotate:'8deg'},{rotate:'0deg'}],490,300);
  const original=value.textContent, at=performance.now()+385;
  if(heading) {
    heading.textContent='Checking buffer…';
    heading.style.color='#563683';
    accuracy.style.color='#b8332a';
  }
  function draw(now) {
    if(!note.isConnected)return;
    const progress=Math.min(1,Math.max(0,(now-at)/835));
    const text=formatAccuracy(from+(to-from)*progress)+'%';
    value.textContent=progress===1?original:text;
    if(accuracy)accuracy.textContent=progress===1?finalNumber:text;
    if(progress<1){requestAnimationFrame(draw);return;}
    if(heading) {
      heading.textContent=finalHeading;
      heading.style.color='';
      accuracy.style.color='';
      pop(heading,0);
      burst(heading,'50%','50%',0,74,11);
      flash(note,0,'#7bce27');
    }
    pop(accuracy||value,0);
  }
  draw(performance.now());
}

// The points come from the resolved entry, including shared team bonuses.
export function rewardSequence(entry) {
  const events=[];
  const doubled=entry.creditedDoubleDownPoints ?? entry.doubleDownPoints;
  if(entry.isPerfect)events.push(['perfect']);
  if(doubled>0)events.push(['double',doubled]);
  if(entry.crowdFavoritePoints>0)events.push(['crowd',entry.crowdFavoritePoints]);
  if(entry.consecutiveWins>=2)events.push(['streak',entry.consecutiveWins]);
  return events;
}

// The chip flip takes longer than the flame. Space the labels by when they
// actually appear, without delaying the next answer or the round controls.
const labelAt={perfect:425,double:790,crowd:525,streak:0};
export function answerRewards(li,entry,classicWinner=false) {
  if(!li || reduced() || document.hidden)return;
  bufferBoost(li.querySelector('.pu-result-note'));
  const paper=li.querySelector('.rv-paper');
  if(!paper || paper.dataset.rewarded)return;
  paper.dataset.rewarded='true';
  const events=rewardSequence(entry);
  const close=li.querySelector('.moment-ribbon');
  if(close && events.length)transient(close,[{opacity:1},{opacity:0}],180,720);
  let earliest=close ? 930 : 0;
  events.forEach(([kind,amount])=>{
    const gold=classicWinner&&kind==='perfect';
    const play=()=>{
      if(!paper.isConnected || !paper.getClientRects().length || document.hidden || reduced())return;
      if(gold)goldBullseye(paper);else playReward(li,paper,kind,amount);
    };
    const label=gold?1095:labelAt[kind];
    const delay=Math.max(0,earliest-label);
    earliest=delay+label+1100;
    if(delay)setTimeout(play,delay);else play();
  });
}

function tag(li,text,at,css='') {
  const label=piece(li,css);
  label.classList.add('bonus-label');
  label.textContent=text;
  pop(label,at,310);
  gleam(label,at+295,420);
  const fade=label.animate([{opacity:1},{opacity:0}],{duration:145,delay:at+905});
  fade.onfinish=fade.oncancel=()=>label.remove();
  return label;
}
function playReward(li,paper,kind,amount) {
  const points=Number.isFinite(amount)?Number(amount.toFixed(2)):0;

 if(kind==='double'){
   const old=li.querySelector('.dd-chip');
   for(const s of [-1,1]){
    const coin=located(li,'68%','7%',33);
    coin.innerHTML='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#e33324" stroke="#642414" stroke-width="2"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="#fffbdd" stroke-width="5.5" stroke-dasharray="6 5.4"/><circle cx="20" cy="20" r="10.5" fill="#bb241a" stroke="white"/><path fill="#fff5ce" d="M18 13h4v5h5v4h-5v5h-4v-5h-5v-4h5z"/></svg>';
    transient(coin,Array.from({length:33},(_,i)=>{const t=i/32;return {transform:pose(s*48*Math.sin(t*Math.PI)-t*56,-62*Math.sin(t*Math.PI)-t*17,.6+.72*Math.sin(t*Math.PI),s*180*t)+' rotateY('+(540*t)+'deg)',opacity:Math.min(1,t*14)}}),610,135+(s+1)*49,'ease-in-out');
   }
   if(old)motion(old,[{opacity:0},{opacity:1}],150,815);
   tag(li,'Double down +'+points,labelAt.double,'left:29%;');flash(paper,750);burst(li,'31%','1%',770,53,10);
 }
 if(kind==='crowd'){
   const group=li.querySelector('.pickedby-avatars');
   const layer=piece(li,'inset:-10px -5px;background:radial-gradient(ellipse,#fff89f77,transparent 71%);border-radius:20px;z-index:0');
   transient(layer,[{opacity:0},{opacity:1},{opacity:0}],1290);
   const avatars=[...(group?.children||[])];
   avatars.forEach((av,i)=>{
    const j=avatars.length===1?0:2*i/(avatars.length-1)-1;
    const r=box(av), delay=120*i*Math.min(1,2/Math.max(1,avatars.length-1));
    const clone=piece(li,'width:29px;height:29px;left:calc('+(41+25*j)+'% - 14px);top:calc(100% - 16px);background:#fff5c0;border:2px solid #e39a13;border-radius:50%;box-shadow:0 2px #784b1c;');
    clone.append(av.cloneNode(true));
    const center=mid(box(clone));
    const a=motion(clone,[{transform:pose(j*43,23,.2,j*59),opacity:0},{transform:pose(0,-4,1.08,j*9),opacity:1,offset:.22},{transform:pose(0,-1,1,j*6),opacity:1,offset:.32},{transform:pose(0,-1,1,j*6),offset:.71},{transform:pose(mid(r).x-center.x,mid(r).y-center.y,.59),opacity:1}],1460,delay,'linear');a.onfinish=()=>clone.remove();
    motion(av,[{opacity:0},{opacity:1}],160,1370+delay);
   });
   tag(li,'Crowd favorite +'+points,labelAt.crowd,'left:29%;');burst(li,'45%','4%',540,47,9);gleam(paper,710);
 }
 if(kind==='perfect'){
   const target=located(paper,'50%','50%',Math.min(85,paper.offsetHeight+9));
   target.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#fff6c7" stroke="#673820" stroke-width="3"/><circle cx="50" cy="50" r="39" fill="none" stroke="#ee3823" stroke-width="8"/><circle cx="50" cy="50" r="28" fill="none" stroke="#ed4223" stroke-width="6"/><circle cx="50" cy="50" r="19" fill="#fff8db" stroke="#ef8c18" stroke-width="2"/></svg>';
   target.querySelector('svg').style.maskImage='radial-gradient(circle,transparent 25%,black 32%)';
   target.style.zIndex='0';target.style.filter='drop-shadow(0 3px 3px #79351a33)';
   transient(target,[{transform:pose(0,0,1.27,-40),opacity:0},{opacity:1,transform:pose(0,0,.95),offset:.24},{transform:pose(0,0,1.05),offset:.36},{transform:pose(0,0,1),opacity:1,offset:.73},{opacity:0,transform:pose(0,0,1.28)}],1050,120,'linear');
   burst(li,'50%','50%',380,85,15);ring(li,'50%','50%',55,410);flash(paper,400);tag(li,'Bullseye!',labelAt.perfect,'left:39%');gleam(paper,875);
 }
 if(kind==='streak'){
   const n=amount,i=n>=5?2:n>=3?1:0;

   const colors=['#fa8f17','#fd451c','#1cabed'],c=colors[i];
   const badge=tag(li,n+' in a row!',0,'padding-left:27px;left:33%;background:linear-gradient('+['#ffeb94,#ffb642','#ffd04f,#ff7a38','#c1faff,#4ad7ff'][i]+');'+(i===2?'color:#124467;border-color:#184f7b;box-shadow:0 2px #154772':''));
   const flame=located(badge,'3%','38%',26+i*4,31+i*4);
   flame.innerHTML='<img src="icons/flair/flame.webp" alt="">';
   flame.style.filter='drop-shadow(0 0 4px '+c+') '+['','hue-rotate(-18deg)','hue-rotate(177deg) saturate(1.6)'][i];
   flame.style.transformOrigin='bottom';
   flame.animate([{rotate:'-7deg',scale:'.93'},{rotate:'8deg',scale:'1.08'},{rotate:'-7deg',scale:'.93'}],{duration:510,iterations:4});
   for(let j=0;j<10+i*4;j++){
    const ember=located(flame,'45%','28%',4+j%3);ember.style.cssText+=';background:'+c+';border-radius:50%;box-shadow:0 0 4px '+c;
    transient(ember,[{opacity:0},{opacity:1,offset:.25},{opacity:0,transform:pose((j%6-3)*7,-22-j%4*8,.4)}],530,j*69);
   }
   burst(li,'18%','-7%',80,39+i*12,6+i*2,c);flash(paper,100,c,670);

 }
}
