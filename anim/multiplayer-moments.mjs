// Celebration triggers read the settled round. They never change scoring or pacing.
import {piece, transient, ring, burst, box, mid, pose, reduced} from './moments.mjs';
import {scene, px, imageAt} from './round-moments.mjs';

export function matchPair(order, start, end, players, settings) {
  settings ??= {};
  const team = settings.mode === 'teamvteam';
  if (!team && ((settings.mode || 'party') !== 'party' || settings.solo)) return;
  // Only the raw, newly revealed numbers count. One stamp per group, even on Reveal all.
  const seen = new Map();
  let pair;
  for (let i=0; i<end; i++) {
    const entry = order[i];
    if (!Number.isFinite(entry?.guess)) continue;
    const id = entry.playerId, side = team ? players[id]?.team : 'party';
    if (!side) continue;
    const key = side + ':' + entry.guess;
    if (!seen.has(key)) seen.set(key,id);
    else {
      const previous = seen.get(key);
      if (i >= start && previous && previous !== id) pair = {previous,id,team};
      seen.set(key,null);
    }
  }
  return pair;
}

export function matchingPapers(list, pair) {
  if (!pair || reduced() || document.hidden) return;
  const paper = id => [...list.children].find(li=>li.dataset.id===id)?.querySelector('.rv-paper:not(.face-down)');
  const a=paper(pair.previous), b=paper(pair.id);
  if (!a || !b) return;
  const A=box(a), B=box(b), {team}=pair;
  const top=box(document.getElementById('question-prompt'))?.bottom || 0;
  const bottom=box(document.getElementById('bottom-toolbar'))?.top || innerHeight;
  if ([A,B].some(r=>!r.width || mid(r).y<top || mid(r).y>bottom)) return;
  const fx=scene(b,1720);
  if (!fx) return;
  const {L,act,signal}=fx;
  list.closest('.main-col')?.addEventListener('scroll',fx.stop,{signal,passive:true});
  const hue=team?'#15d2ff':'#ffbc1b';
  const y=(mid(A).y+mid(B).y)/2;
  const edge=Math.max(A.right,B.right);
  const gap=(box(document.getElementById('score-col'))?.left || innerWidth)-edge;
  const beside=gap>=62;
  const x=beside?edge+gap/2:Math.max(6,Math.min(A.left,B.left)-14);
  // Draw a curved brace beside the papers. Keep the ink and owner badges clear.
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('width','100%');svg.setAttribute('height','100%');
  L.append(svg);
  for(const [el,r] of [[a,A],[b,B]]) {
    const cy=mid(r).y;
    act(el,[{filter:'brightness(1)'},{filter:'brightness(1.16) drop-shadow(0 0 5px '+hue+')'},{filter:'brightness(1)'}],810);
    for (const [color,size] of [['#734225',7],[hue,4]]) {
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',`M ${beside?r.right-6:r.left+6} ${cy} Q ${x} ${cy} ${x} ${y}`);
      path.setAttribute('fill','none');path.setAttribute('stroke',color);
      path.setAttribute('stroke-width',size);path.setAttribute('stroke-linecap','round');
      path.setAttribute('pathLength',1);path.setAttribute('stroke-dasharray','1');
      path.style.opacity='0';
      svg.append(path);
      act(path,[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,offset:.25,opacity:1},{opacity:1,offset:.78},{opacity:0}],1250);
    }
  }
  // With only two papers the margins disappear. Use the space between the
  // accuracy badge and owner instead of laying a stamp over either one.
  const adjacent=Math.abs(A.top-B.top)<1.65*B.height;
  if(!beside && !adjacent)return;
  const cx=beside?x:B.left+B.width*.53;
  const size=beside?1:Math.min(.9,B.width/202);
  if(team){
    for(const s of [-1,1]){
      const hand=imageAt(L,'icons/reactions/wave.webp',cx+s*10*size,y,40*size);
      hand.firstChild.style.transform=s===1?'scaleX(-1)':'none';
      transient(hand,[{transform:pose(s*2,s*22,.35,-s*48),opacity:0},
        {transform:pose(s*3,s*16,.85,-s*34),opacity:1,offset:.21},
        {transform:pose(0,0,1.05,s*9),offset:.38},{transform:pose(0,0,1,s*7),offset:.58},
        {transform:pose(s*3,6,.9,-s*12),opacity:1,offset:.78},{transform:pose(s*8,24,.48),opacity:0}],1080,0,'ease-in-out');
    }
  }else{
    const stamp=piece(L,`left:${px(cx)};top:${px(y)};translate:-50% -50%;background:linear-gradient(#ffed85,#ffac16);border:2px solid #75301c;border-radius:10px;box-shadow:0 3px #843414,inset 0 0 0 2px #fff5b0;display:grid;place-items:center;color:#672508;width:${px(56*size)};height:${px(28*size)};font:700 ${px(14*size)}/1 Fredoka`);
    stamp.textContent='Match!';
    transient(stamp,[{transform:pose(0,-16,1.21,-21),opacity:0},{transform:pose(0,0,.84,-12),opacity:1,offset:.18},{transform:pose(0,0,1,-8),offset:.3},{transform:pose(0,0,1,-8),opacity:1,offset:.84},{opacity:0,transform:pose(0,-7,.65)}],1050,140);
  }
  const impact=team?408:330;
  ring(L,px(cx),px(y),24,impact,hue);
  burst(L,px(cx),px(y),impact,40,10,hue);
}

export function teamBoost(entries) {
  return entries.length===2 && entries[0].playerId!==entries[1].playerId &&
    entries.every(e=>Number.isFinite(e.accuracyPercent) && e.accuracyPercent>90);
}
export function rainbow(bar) {
  const rocket=bar.querySelector('.wl-rocket');
  if(!rocket)return;
  const fx=scene(bar,2660);
  if(!fx)return;
  // Anchor to the animated rocket so a short flight or a stationary meter still works.
  const exhaust=piece(rocket,'right:10px;top:-8px;height:16px;width:clamp(90px,43vw,215px);transform-origin:right center;background:linear-gradient(#ff526b 0 17%,#ffa723 17% 33%,#ffef57 33% 50%,#38ed91 50% 67%,#32d9ff 67% 84%,#aa80ff 84%);border-radius:10px;box-shadow:0 0 8px #aff;z-index:-1');
  fx.signal.addEventListener('abort',()=>exhaust.remove(),{once:true});
  transient(exhaust,[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1)',opacity:1,offset:.31},{transform:'scaleX(.9)',opacity:1,offset:.77},{transform:'scaleX(.01)',opacity:0}],2020,0,'ease-out');
  fx.act(rocket.querySelector('img'),[{scale:1},{scale:1.22,offset:.18},{scale:1.1,offset:.8},{scale:1}],1890);
  for(let i=0;i<8;i++)fx.after(()=>{
    const r=box(rocket), color=['#fff36a','#46ffff','#ff71d0'][i%3];
    burst(fx.L,px(r.left-21),px(r.top),0,19,3,color);
  },250+195*i);
  fx.after(()=>{
    const r=box(rocket);
    ring(fx.L,px(r.left),px(r.top),22,0,'#60faff');
    burst(fx.L,px(r.left),px(r.top),10,49,11,'#ffcc21');
  },1540);
}

export function stackWinner(hs) {
  if(hs.result?.winners?.length!==1 || !hs.startChips || !(hs.seats?.length>=2))return;
  const [id]=hs.result.winners, start=hs.startChips[id];
  const payout=hs.result.payouts?.[id]??hs.result.share;
  if(start>0 && hs.seats.includes(id) && hs.seats.every(other=>other===id || hs.startChips[other]>start)
    && payout>=Math.max(2*start,5*hs.ante))return id;
}

export function chipTower(pot,card) {
  const picture=pot?.querySelector('img'), coins=card?.querySelector('.hs-pl-coins');
  if(!picture || !coins)return;
  const fx=scene(picture,2820);
  if(!fx)return;
  const {L,after}=fx;
  // Let the payout roll up, then stack chips over the pot's chip artwork.
  after(()=>{
    const r=box(picture), {x,y}=mid(r), dest=mid(box(coins));
    const d=Math.max(26,Math.min(34,r.width+5)), step=d*.145;
    const stack=piece(L,`left:${px(x)};top:${px(y+8)}`);
    for(let i=0;i<8;i++){
      const chip=imageAt(stack,'icons/poker-chip-blue.webp',0,-i*step,d);
      chip.firstChild.style.transform='scaleY(.52)';
      chip.style.filter='drop-shadow(0 3px 0 #172a62)'+(i%3===1?' hue-rotate(156deg)':i%3===2?' hue-rotate(200deg)':'');
      transient(chip,[{transform:pose(i%2?16:-20,-18,.65,i%2?22:-22),opacity:0},
        {opacity:1,offset:.08},{transform:pose(0,0),offset:.2},{transform:pose(0,-3),offset:.24},{transform:pose(0,0),offset:.29},{transform:pose(0,0),opacity:1}],1410-i*66,i*66,'linear');
    }
    const atY=y+6-step*7;
    ring(L,px(x),px(atY),22,632);
    burst(L,px(x),px(atY),650,42,10);
    const col=card.closest('.hs-col');
    const top=box(card.closest('.hs-board'))?.top ?? 0;
    const bottom=Math.min(box(col)?.bottom ?? innerHeight,box(document.getElementById('bottom-toolbar'))?.top ?? innerHeight);
    const landing=Math.max(top,Math.min(bottom,dest.y));
    const visible=landing===dest.y && coins.getClientRects().length;
    col?.addEventListener('scroll',fx.stop,{signal:fx.signal,passive:true});
    transient(stack,[{transform:pose(0,0)},{transform:pose(0,0),offset:.67},{transform:pose(0,-12,1.08),offset:.76},{opacity:1,offset:.82},{opacity:0,transform:pose(dest.x-x,landing-y-8,.35)}],1410,0,'ease-in-out');
    if(visible)after(()=>{ring(L,px(dest.x),px(dest.y),22,0);burst(L,px(dest.x),px(dest.y),0,33,7);},1390);
  },735);
}

export function narrowSide(last,answer) {
  if(!last?.passed || !(answer>0) || !(last.low>0 && last.low<=answer && last.high>=answer))return 0;
  const low=answer-last.low, high=last.high-answer;
  return Math.min(low,high)<=answer*.03+1e-9 ? (low<high?-1:1) : 0;
}
export function bottleRock(root,side) {
  const boat=root.querySelector('.oc-boat');
  if(!side || !boat)return;
  const fx=scene(boat,1760);
  if(!fx)return;
  // Individual rotation composes with the waterline position and existing float.
  fx.act(boat,[0,16,-12,7,-3,1,0].map((angle,i)=>({rotate:angle*side+'deg',translate:'0 '+[0,3,-6,2,-2,0,0][i]+'px',easing:'ease-in-out'})),1260);
  // The verdict resizes the sea as the bottle lands. Keep the spray at its ends.
  const spray=piece(boat,'inset:0;z-index:3');
  fx.signal.addEventListener('abort',()=>spray.remove(),{once:true});
  for(const s of [side,-side]){
    const x=s===1?'96%':'4%',delay=s===side?160:363;
    const wave=piece(spray,`left:${x};top:62%;translate:-50% -50%;width:45px;height:10px;border:2px solid #e5ffff;border-radius:50%;box-shadow:0 1px 2px #008ba9`);
    transient(wave,[{scale:'.4',opacity:0},{opacity:1,offset:.18},{scale:'1.9',opacity:0}],620,delay);
    for(let i=0;i<5;i++){
      const drop=piece(spray,`left:${x};top:62%;width:6px;height:9px;background:linear-gradient(100deg,white,#4cdffe);border-radius:50%;border:1px solid #008ac0`);
      transient(drop,Array.from({length:16},(_,j)=>{const t=j/15;return {transform:pose(s*t*(12+i*6),-Math.sin(Math.PI*t)*(i%2?18:29)+6*t,1-t*.4,s*38),opacity:Math.min(t*9,(1-t)*6,1)}}),475,delay+i*26,'linear');
    }
  }
}
