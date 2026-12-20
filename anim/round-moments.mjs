// Decorative feedback only. Scores, rewards and navigation always come from the game.
import {piece, transient, pop, gleam, located, ring, star, burst, box, mid, pose, reduced} from './moments.mjs';

const px=x=>x+'px';
const chip='icons/poker-chip-stack.webp', laugh='icons/reactions/laughing.webp';

// Use one short-lived layer per event. Screen-space flights must stop when a
// player skips, scrolls the board, switches rooms or backgrounds the app.
function scene(anchor, duration) {
  if (!anchor?.isConnected || document.hidden || reduced() || !box(anchor).width) return;
  const L=piece(document.body,'position:fixed;inset:0;z-index:9400;overflow:clip');
  const screen=anchor.closest('.screen,#hud') || anchor.parentElement;
  const jobs=[], animations=[];
  const after=(fn,ms)=>jobs.push(setTimeout(()=>{if(anchor.isConnected)fn();else stop();},ms));
  const act=(el,frames,ms,delay=0,easing='ease-out',iterations=1)=>{
    if(el)animations.push(el.animate(frames,{duration:ms,delay,easing,iterations}));
  };
  const watcher=new MutationObserver(()=>{
    if(!anchor.isConnected || !anchor.getClientRects().length || reduced())stop();
  });
  watcher.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['data-phase']});
  watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  const visibility=new MutationObserver(()=>{if(!screen.classList.contains('active'))stop()});
  visibility.observe(screen,{attributes:true,attributeFilter:['class']});
  const controller=new AbortController();
  const {signal}=controller;
  window.addEventListener('resize',stop,{signal});
  document.addEventListener('visibilitychange',stop,{signal});
  screen.addEventListener('touchmove',stop,{passive:true,signal});
  screen.addEventListener('wheel',stop,{passive:true,signal});
  function stop(){
    watcher.disconnect();visibility.disconnect();controller.abort();
    jobs.forEach(clearTimeout);
    animations.forEach(a=>a.cancel());
    L.remove();
  }
  after(stop,duration);
  return {L,after,act,stop};
}
function imageAt(L,src,x,y,d){
 const el=located(L,px(x),px(y),d);let img=new Image();img.src=src;el.append(img);el.style.filter='drop-shadow(0px 3px 2px #46161055)';return el;
}
function ribbon(L,text,x,y,at,hold=1100,flavor='gold',font=21){
 const [edge,a,b,shadow]=({gold:['#783209','#ffd54b','#f3800e','#a34313'],red:['#731c29','#ff8555','#df2b3c','#a51528'],blue:['#084565','#5deaf4','#1385bb','#0e608a'],grape:['#401947','#de80ff','#8535ae','#5b226b'],green:['#125931','#8ed746','#279350','#196831']})[flavor];
 const tag=piece(L,'position:absolute;left:'+px(x)+';top:'+px(y)+';translate:-50% -50%;z-index:35;color:white;font:700 '+px(font)+'/1.17 Fredoka;letter-spacing:.3px;white-space:nowrap;padding:5px 15px 6px;border-radius:13px;box-shadow:inset 0 2px #ffffffa8,0 3px '+shadow+',0 5px 6px #47200944;text-shadow:0 2px '+edge+';paint-order:stroke fill;-webkit-text-stroke:2.8px '+edge+';background:linear-gradient('+a+','+b+');border:2px solid '+edge);
 tag.textContent=text;
 const margin=tag.offsetWidth*.55+2;
 tag.style.left=px(Math.max(margin,Math.min(x,innerWidth-margin)));
 transient(tag,[{opacity:0,transform:pose(0,15,.46,7)},{opacity:1,transform:pose(0,-3,1.09,-4),offset:.16},{transform:pose(0,0,1,-2),offset:.25},{transform:pose(0,0,1,-2),opacity:1,offset:.84},{transform:pose(0,-14,.85,3),opacity:0}],hold+360,at,'ease-out');
 gleam(tag,at+385,490);
 return tag;
}
function trail(L,x,y,X,Y,bend,color,at,ms){
 const dx=X-x,dy=Y-y;
 for(let i=10;i>=0;i--){
  const d=15-i*1.13, dot=located(L,px(x),px(y),d);
  dot.style.cssText+=';background:white;box-shadow:0 0 7px 3px '+color+';border:2.5px solid '+color+';border-radius:50%';
  transient(dot,Array.from({length:32},(_,j)=>{const t=j/31;return{opacity:Math.min(1,t*16,(1-t)*16)*(1-i*.082),transform:pose(dx*t,dy*t+Math.sin(t*Math.PI)*bend)}}),ms,at+12*i,'cubic-bezier(.38,.05,.55,1)');
 }
}

export function allIn(pot, card, clink) {
 const layer=scene(pot,3000);
 if(!layer)return;
 const {L,after,act}=layer;
 const from=mid(box(card.querySelector('.hs-pl-coins')||card)), end=mid(box(pot.querySelector('img'))),x=end.x,y=end.y,area=box(pot);
 for(let i=0;i<4;i++){
  const c=imageAt(L,i===3?chip:'icons/poker-chip-blue.webp',x,y,i===3?57:31);
  transient(c,Array.from({length:28},(_,j)=>{const t=j/27;return{opacity:Math.min(1,t*11,(1-t)*22),transform:pose((from.x-x)*(1-t),(from.y-y)*(1-t)-Math.sin(t*Math.PI)*119,.62+.55*Math.sin(t*Math.PI),-18+378*t)}}),590,35+i*69,'ease-in');
 }
 const pigX=Math.min(innerWidth-52,area.right+43);
 const floor=box(pot.closest('.screen')?.querySelector('.play-actions'))?.top || innerHeight-60;
 const pigY=Math.min(floor-44,area.top+78);
 const pig=located(L,px(pigX),px(pigY),108);
 pig.style.cssText+=';background:url("anim/mode-mascots/highstakes-pig-round-reactions.webp") 0 0/400% 300% no-repeat;filter:drop-shadow(0 3px 2px #5e2b3055)';
 for(const [frame,ms] of [[0,0],[1,830],[2,945],[3,1470],[0,1630],[1,1820],[2,1930],[3,2250],[0,2400]])after(()=>pig.style.backgroundPositionX=(frame*100/3)+'%',ms);
 transient(pig,[{opacity:0,transform:pose(0,41,1,14)},{opacity:1,transform:pose(0,0,1,0),offset:.14},{transform:pose(0,-14,1,-8),offset:.25},{transform:pose(0,2,1,0),offset:.37},{transform:pose(0,0),offset:.6},{transform:pose(0,-11,1,5),offset:.7},{opacity:1,transform:pose(0,0),offset:.86},{opacity:0,transform:pose(0,34,1,9)}],2220,470,'ease-in-out');
 for(let s of [-1,1])burst(L,px(pigX+s*27),px(pigY-36),924,36,5);
 after(()=>{pop(pot.querySelector('.hs-pot-num'),0);clink();},800);
 ring(L,px(x),px(y),79,800);ring(L,px(x),px(y),57,903,'#fff8dc');burst(L,px(x),px(y),810,105,17);
 act(pot,[{translate:'0 0'},{translate:'0 5px'},{translate:'0 -3px'},{translate:'0 0'}],300,800);
 ribbon(L,'ALL IN!',area.left-46,Math.min(floor-23,pigY+19),808,1190,'grape',16);

}

// Split the pile according to the actual main and side-pot payouts.
export function splitPot(pot,answer,winners) {
 const layer=scene(pot,3100);
 if(!layer || !answer)return;
 const {L,after}=layer;
 const {x,y}=mid(box(pot.querySelector('img')));
 const center=innerWidth/2;
 const lowerEdge=box(pot.closest('.screen')?.querySelector('.play-actions'))?.top || innerHeight;
 const midY=Math.min(lowerEdge-46,Math.max(y-5,box(answer).bottom+40));
 after(()=>pop(pot.querySelector('.hs-pot-num'),0),512);
 const base=imageAt(L,chip,x,y,54);
 transient(base,[{transform:pose(0,0,.5),opacity:0},{opacity:1,transform:pose(0,-25,1.1),offset:.32},{transform:pose(center-x,midY-y,1),opacity:1}],520,220);
 ring(L,px(center),px(midY),45,735);
 burst(L,px(center),px(midY),740,67,10);
 const lanes={l:0,r:0};
 for(const {card,amount} of winners){
  const coins=card?.querySelector('.hs-pl-coins');
  if(!coins)continue;
  const dest=mid(box(coins)), side=card.dataset.hsSide;
  // A long roster scrolls independently. Stop at its edge for an offscreen seat.
  const visible=dest.y<lowerEdge;
  if(!visible)dest.y=lowerEdge-12;
  const s=side==='l'?-1:1, X=center+s*Math.min(136,center-45);
  const row=lanes[side]++, stagger=row*100;
  const Y=-row*58;
  const pile=imageAt(L,chip,center,midY,45);
  const label=located(pile,'50%','99%',Math.max(54,22+amount.length*10),23);label.textContent='+'+amount;label.style.cssText+=';border-radius:20px;color:#562e05;background:linear-gradient(#fff9dd,#ffc13b);border:2px solid #804011;font:700 16px/18px Fredoka;text-align:center;box-shadow:0 2px #803011';
  pop(label,940+stagger);
  transient(pile,[{transform:pose(0,0,.8,-6*s),opacity:0},{transform:pose(X-center,Y-17,1.1,9*s),opacity:1,offset:.17},{transform:pose(X-center,Y),offset:.26},{transform:pose(X-center,Y),offset:.59},{transform:pose(X-center+7*s,Y-58,1.03,8*s),offset:.75},{transform:pose(dest.x-center,dest.y-midY,.52),opacity:1,offset:.965},{opacity:0,transform:pose(dest.x-center,dest.y-midY,.48)}],1450,720+stagger,'ease-in-out');
  if(visible)after(()=>{pop(coins,0);burst(L,px(dest.x),px(dest.y),0,56,9);},2130+stagger);
 }
}

export function narrowEscape(root) {
 const $=s=>root.querySelector(s), pos=s=>mid(box($(s)));
 const layer=scene($('.sv-battle'),5300);
 if(!layer)return;
 const {L,act,after}=layer;
 const f=$('.sv-cloth');

 for(let i=0;i<f.children.length;i++){
   let part=f.children[i];
   act(part,Array.from({length:50},(_,j)=>({translate:'0 '+px(Math.sin(j*Math.PI/6-i*.55)*Math.sin(j*Math.PI/49)*i*.87)})),1410,1770,'linear');
 }
 // Measure after the phone layout has docked the controls and raised the flag.
 after(()=>{
   const {x,y}=pos('.sv-pole-cap');
   ring(L,px(x),px(y),39,0,'#84dc47');
   burst(L,px(x),px(y),20,58,11,'#89ce3a');
 },1730);
 const title=$('.sv-result-heading .wb-verdict-t');
 after(()=>{title.textContent='Narrow escape!';pop(title,0);},1610);
 act($('.sv-meter-gap'),[{scale:'1'},{scale:'1.24',color:'#13713a'},{scale:'1'}],750,1990);
 // Let the original sword swing finish before the knight wipes his brow.
 if(!$('.pz-knight'))return layer.stop;

 const arm=$('.k-sarm'),fore=$('.k-fore'),hand=$('.k-wrist'),head=$('.k-head');
 function joint(el,frames){act(el,frames.map(([t,a])=>({offset:t,transform:'rotate('+a+'deg)'})),1650,3550,'linear')}
 joint(arm,[[0,0],[.15,-83],[.32,-162],[.47,-187],[.64,-152],[.73,-157],[.84,-89],[1,0]]);
 joint(fore,[[0,0],[.15,-25],[.32,-36],[.47,-12],[.64,-40],[.73,-35],[.84,-28],[1,0]]);
 joint(hand,[[0,0],[.15,33],[.32,74],[.47,80],[.64,69],[.73,78],[.84,40],[1,0]]);
 joint(head,[[0,0],[.28,-12],[.57,-8],[.8,8],[1,0]]);
 after(()=>{
 const k=box($('.pz-knight')),cx=k.left+k.width*.42,cy=k.top+k.height*.29;
 ribbon(L,'Phew!',cx+63,cy-9,0,680,'green',16);
 for(let i=0;i<3;i++){
   const drop=located(L,px(cx+8),px(cy+2),9,13);
   drop.innerHTML='<svg viewBox="0 0 10 14"><path d="M5 1Q-3 10 3 13Q14 16 5 1" fill="#6ae3ff" stroke="#08527c"/><path d="M3 8v2" stroke="white" stroke-width="2"/></svg>';
   transient(drop,[{transform:pose(0,0,.35),opacity:0},{transform:pose(-12-i*7,-12,1,-48),opacity:1,offset:.38},{transform:pose(-27-i*8,23,.65,-15),opacity:0}],540,230+i*124,'ease-out');
 }
 },3690);
 return layer.stop;
}

export const FOOL_FLIGHT_MS=1065;
export const foolStep=n=>Math.min(345,Math.floor(1900/Math.max(1,n-1)));
export function sweep(root) {
 const $=s=>root.querySelector(s),pos=s=>mid(box($(s)));
 const layer=scene($('.bl-maker-result'),4100);
 if(!layer)return;
 const {L,act,after}=layer;
 const people=root.querySelectorAll('.bl-result-person[data-result-player]');
 const maker=pos('.bl-maker-result .avatar'), head=$('.bl-summary-head h2');
 let raccoon=$('.bl-raccoon-refined');
 const h=box(head);
 const top=box(root.closest('.screen'))?.top || 0;
 if(h.top>=top) {
  act(head,[{opacity:0},{opacity:0}],2640,810);
  ribbon(L,'Fooled everyone!',mid(h).x,mid(h).y,850,2220,'gold',Math.min(20,h.width/10.5));
 } else {
  // The result scrolls to the maker on short screens. Keep the payoff visible there too.
  const y=Math.max(top+92,box($('.bl-bins')).top-21);
  ribbon(L,'Fooled everyone!',innerWidth/2,y,850,2220,'gold',16);
  if(box(raccoon).bottom<=top+8){
   const mini=located(L,px(innerWidth/2),px(y-51),Math.min(70,innerWidth*.195));
   mini.style.backgroundImage=raccoon.style.backgroundImage;
   mini.style.backgroundSize=raccoon.style.backgroundSize;
   transient(mini,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.87},{opacity:0}],3800,0,'linear');
   raccoon=mini;
  }
 }
 const a=mid(box(raccoon));
 after(()=>{head.textContent='All '+people.length+' fooled!';pop(head,0)},3430);
 people.forEach((person,i)=>{
  const b=box(person),x=b.left+b.width/2,y=b.top+12;
  const emoji=imageAt(L,laugh,x,y,39);
  const dx=maker.x-x,dy=maker.y-y;
  const at=45+i*foolStep(people.length);
  transient(emoji,[{transform:pose(0,0,.25,-12),opacity:0},{opacity:1,transform:pose(0,-66,1.15,12),offset:.26},{transform:pose(0,-59,1,-10),offset:.45},{transform:pose(0,-63,1,6),offset:.58},{transform:pose(dx*.58,dy*.07,.94,-9),offset:.8},{transform:pose(dx,dy,.47),opacity:0}],1090,at,'ease-in-out');
  burst(L,px(maker.x),px(maker.y),at+1040,38,6);
 });
 // Keep the same sprite in place while he switches from the grin into the fist pump.
 const frames=[[0,1],[330,40],[470,31],[570,40],[740,1],[980,5],[1090,4],[1190,0],[1270,22],[1360,25],[1490,23],[1770,24],[1880,23],[2050,39],[2140,35],[2240,39],[2340,23],[2770,24],[2870,23],[3240,39],[3430,35],[3680,39],[3810,23]];
 act(raccoon,frames.map(([ms,i])=>({
   offset:ms/3810,backgroundPosition:(i%8*100/7)+'% '+Math.floor(i/8)*20+'%',easing:'steps(1,end)'
 })),3810,0,'linear');
 act(raccoon,[{translate:'0 0'},{translate:'0 4px',offset:.18},{translate:'0 -10px',rotate:'-5deg',offset:.47},{translate:'0 0',rotate:'2deg',offset:.76},{translate:'0 0',rotate:'0deg'}],640,1180);
 burst(L,px(a.x-29),px(a.y-12),1410,41,7);
 burst(L,px(a.x+28),px(a.y-12),1580,34,6);
 return layer.stop;
}

export function inSync(root, streak, delay) {
 const $=s=>root.querySelector(s), pos=s=>mid(box($(s)));
 const layer=scene($('.oc-stage'),delay+3300);
 if(!layer)return;
 const {L,after,act}=layer;
 after(()=>{
 if(!$('.hl-survived') || !$('.oc-sail-answer'))return;
 const hi=pos('.cw-high'),lo=pos('.cw-low'),{x,y}=pos('.oc-sail-answer'),top=box($('.oc-stage')).top;
 for(const [pt,s,c,selector] of [[hi,-1,'#ff5235','.cw-high'],[lo,1,'#049aff','.cw-low']]){
   const delay=s===1?135:10;
   act($(selector),[{scale:'1'},{scale:'1.29',background:c},{scale:'1',background:c}],680,delay);
   trail(L,pt.x,pt.y,x,y,s*62,c,delay+120,680-(s===1?125:0));
 }
 for(let i=0;i<23;i++){
  const droplet=located(L,px(x),px(y+10),7+i%4*2);
  droplet.style.cssText+=';border-radius:60% 40% 65% 60%;background:radial-gradient(circle at 38% 30%,white 12%,#73efff 29%,#0b98db 78%);border:1.4px solid white';
  transient(droplet,Array.from({length:21},(_,j)=>{const t=j/20;return {opacity:Math.min(1,t*9,(1-t)*6),transform:pose((i%2?-1:1)*(50+i%7*11)*t,(-205-i%5*47)*t*(1-t)+t*77,1-.75*t,160*t)}}),670+i%5*48,784+i%3*38,'linear');
 }
 const ripple=located(L,px(x),px(y+13),131,22);ripple.style.cssText+=';border-radius:50%;border:3px solid white;box-shadow:0 0 8px cyan';
 transient(ripple,[{scale:'.25',opacity:0},{offset:.27,opacity:1},{scale:'1.9',opacity:0}],670,800);
 burst(L,px(x),px(y),805,69,10,'#ffaf12');
 act($('.oc-boat'),[{translate:'0 0'},{translate:'0 -15px',rotate:'-7deg'},{translate:'0 3px',rotate:'3deg'},{translate:'0 0'}],670,800);
 const badge=ribbon(L,'In sync!  ×'+streak,innerWidth/2,top+box($('.oc-stage')).height*.8,920,1120,'blue');
 for(const s of [-1,1]){let ray=star(badge,s<0?'0%':'100%','44%',26,'#ffad16');pop(ray,1270)}
 const dest=pos('.hl-survived');
 trail(L,innerWidth/2,top+box($('.oc-stage')).height*.8,dest.x,dest.y,-14,'#43d4ee',2220,410);
 after(()=>{const el=$('.hl-survived');if(el)pop(el,0)},2640);burst(L,px(dest.x),px(dest.y),2640,42,7);
 },delay);
}

export function lastLife(root,isHeart,wait) {
 const $=s=>root.querySelector(s);
 const layer=scene($(isHeart?'.sv-battle':'.oc-stage'),wait+1900);
 if(!layer)return;
 const {L,after,act}=layer;
 // Wait until the spent heart/bottle is gone, then pulse the remaining one.
 after(()=>{
 const anchor=$(isHeart?'#sv-hearts .sv-heart':'.hl-bottle-row img');
 if(!anchor)return;
 const {x,y}=mid(box(anchor));
 const top=isHeart?box($('.sv-rcards')).top+3:box($('.oc-stage')).bottom-41;
 const labelX=isHeart?99:innerWidth/2-20;
 ribbon(L,isHeart?'Last heart!':'Last bottle!',labelX,top,90,990,'red',17);
 const halo=located(L,px(x),px(y),72);
 halo.style.cssText+=';border-radius:50%;background:radial-gradient(circle,#fff3b455,#ff373577 36%,transparent 69%)';
 transient(halo,[{opacity:0},{opacity:1,offset:.15},{opacity:.41,offset:.42},{opacity:1,offset:.64},{opacity:0}],1770,0);
 for(const delay of [0,270,900,1160]){
  ring(L,px(x),px(y),isHeart?20:28,delay,'#ff5945');
 }
 act(anchor,[1,1.65,1.08,1.43,1.0,1.0].map((s,i)=>({scale:String(s),offset:[0,.12,.24,.36,.54,1][i],filter:'drop-shadow(0 0 '+px(8*(s-1))+' #ff382c)'})),900,0,'ease-in-out',2);
 const path=piece(L,'width:63px;height:28px;top:'+px(top-12)+';left:'+px(labelX+64));
 path.innerHTML='<svg viewBox="0 0 70 30"><path d="M1 16H14L20 12L26 16H30L34 3L41 27L46 11L50 16H69" stroke="#b7223c" stroke-width="3" stroke-linejoin="round" fill="none" pathLength="100" stroke-dasharray="100"/></svg>';
 transient(path.firstChild.firstChild,[{strokeDashoffset:'100',opacity:0},{opacity:1,offset:.14},{strokeDashoffset:'0',offset:.65},{strokeDashoffset:'-100',opacity:0}],1350,210,'linear');
 },wait);
 return layer.stop;
}
