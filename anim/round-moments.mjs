// Decorative feedback only. Scores, rewards and navigation always come from the game.
import {piece, transient, pop, gleam, located, ring, star, burst, box, mid, pose, reduced} from './moments.mjs';

const px=x=>x+'px';
export {scene, px, at, imageAt, shine, hit, ribbon};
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
  return {L,after,act,stop,signal};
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

const at=(L,x,y,w,h=w)=>located(L,px(x),px(y),w,h);
const shine=(L,x,y,diam,c,delay,ms=680)=>{
 const light=at(L,x,y,diam);light.style.background='radial-gradient(circle,'+c+' 0%,transparent 68%)';
 transient(light,[{opacity:0,scale:'.1'},{opacity:1,scale:'1',offset:.33},{opacity:0,scale:'1.4'}],ms,delay);
};
function hit(el,delay,w=4){
 el.animate([{translate:'0 0'},{translate:'0 '+w+'px',offset:.13},{translate:'0 -2px',offset:.37},{translate:'0 1px',offset:.66},{translate:'0 0'}],{duration:315,delay});
}

export function busted(root){
 const $=s=>root.querySelector(s);
 const tag=$('.bl-summary-head h2'),cup=$('.claim .bl-ss-cup'),rac=$('.bl-raccoon-refined');
 if(!cup||!rac)return;
 const fx=scene(tag,3500);if(!fx)return;
 const {L,act,after}=fx;
 const a=box(cup),x=Math.max(78,Math.min(a.left+a.width*.51,innerWidth-78)),y=a.top-20;
 const ink='#c52427';
 const stamp=at(L,x,y,135,47);
 stamp.innerHTML='<div style="position:absolute;inset:0;background:#fffae7;border-radius:8px;border:3px solid '+ink+';color:'+ink+';font:700 28px/38px Fredoka;text-align:center;outline:1.7px solid '+ink+';outline-offset:-6px;letter-spacing:1px;box-shadow:0 3px #67111055,0 0 0 2px #fff7e0">BUSTED!</div>';
 transient(stamp,[{opacity:0,transform:pose(-18,-90,2.4,-26)},{opacity:1,offset:.11,transform:pose(0,0,.92,-11)},{transform:pose(0,-5,1.09,-11),offset:.144},{transform:pose(0,0,1,-11),offset:.19},{opacity:1,transform:pose(0,0,1,-11),offset:.86},{opacity:0,transform:pose(0,-12,.96,-8)}],2190,10,'linear');
 hit(cup,235,9);hit($('.bl-ss-beam'),235,3);burst(L,px(x),px(y),239,93,15,ink);
 act(rac,[{translate:'0 0'},{translate:'0 5px',rotate:'-5deg'},{translate:'0 -2px',rotate:'3deg'},{translate:'0 0',rotate:'0deg'}],395,290);
 after(()=>pop(tag,0),315);
 const {x:rx,y:ry}=mid(box(rac));
 for(let i=0;i<3;i++){
 const mark=at(L,rx-28-i*6,ry-24+i*9,4,16);Object.assign(mark.style,{borderRadius:'50%',background:'#ffb322',border:'1px solid #953e14'});
 transient(mark,[{transform:pose(0,0,.25,-40),opacity:0},{transform:pose(-8,-7+i*3,1,-22-i*32),opacity:1},{transform:pose(-11,-10+i*6,.6,-22-i*32),opacity:0}],480,350+69*i);
 }
 // Anchor to each vote so even the last row scrolls under the controls.
 root.querySelectorAll('.win .bl-result-person').forEach((el,i)=>{
 const tick=located(el,'83%','9px',18);el.insertBefore(tick,el.children[1]);
 fx.signal.addEventListener('abort',()=>tick.remove(),{once:true});
 tick.style.cssText+=';font:bold 14px/16px Arial;text-align:center;border-radius:50%;background:#2a9946;color:white;border:1.5px solid white;box-shadow:0 1px 2px #613423';tick.textContent='✓';
 transient(tick,[{opacity:0,transform:pose(0,6,.1)},{opacity:1,transform:pose(0,0,1.18),offset:.19},{transform:pose(0,0,1),offset:.29},{opacity:1,offset:.82},{opacity:0}],1540,555+i*135)});
 return fx.stop;
}

export function crossedPicks(root){
 const $=s=>root.querySelector(s),stage=$('.oc-stage');
 const fx=scene(stage,1520);if(!fx)return;
 const {L}=fx,b=box(stage),s=Math.min(b.width*.172,b.height*.22),p=mid(box($('.oc-sail-answer'))),x=p.x+12,y=p.y-6;
 for(const [d,color,value] of [[-1,'#067eea',$('.cw-number-low').textContent],[1,'#ef4324',$('.cw-number-high').textContent]]){
 const start=x-s,end=x+s,sy=y-d*s*.87,ey=y+d*s*.87;
 const svg=piece(L,'position:absolute;inset:0;filter:drop-shadow(0 2px 2px #18407270)');
 const line='M'+start+' '+sy+' L'+end+' '+ey;
 svg.innerHTML='<svg width="100%" height="100%">'+['#fff',color,'#ffffff88'].map((c,i)=>'<path pathLength="100" stroke="'+c+'" stroke-width="'+[12,8,2][i]+'" stroke-linecap="round" d="'+line+'" stroke-dasharray="100" />').join('')+'</svg>';
 for(const path of svg.querySelectorAll('path'))path.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:395,delay:55,fill:'both',easing:'ease-in-out'});
 transient(svg,[{opacity:0},{opacity:1,offset:.07},{opacity:1,offset:.75},{opacity:0}],1100,55,'linear');
 trail(L,start,sy,end,ey,0,color,30,405);
 const num=at(L,d===-1?end+7:end-26,d===-1?ey:Math.min(ey+30,b.bottom-17),65,28);num.style.cssText+=';text-align:center;font:700 15px/24px Fredoka;color:white;background:'+color+';border:2px solid white;box-shadow:0 2px 4px #11334e88;border-radius:16px;text-shadow:0 1px 1px #1a406e';
 num.style.fontSize=px(Math.min(15,79/(value.length+1)));
 num.textContent=(d===-1?'▼ ':'▲ ')+value;
 transient(num,[{opacity:0,transform:pose(0,0,.2)},{opacity:1,transform:pose(0,0,1.18),offset:.15},{transform:pose(0,0,1),offset:.25},{opacity:1,offset:.85},{opacity:0}],830,357,'linear');
 }
 shine(L,x,y,121,'#fffde2',135,365);burst(L,px(x),px(y),230,58,10,'#ffd34a');hit(stage,247,3);
 return fx.stop;
}

export function goldBullseye(paper){
 const fx=scene(paper,2910);if(!fx)return;
 const {L,after}=fx;
 after(()=>{
 const b=box(paper),{x,y}=mid(b),d=Math.min(92,b.height+15);
 // Place the gold under the pencil strokes, including long decimals.
 const ink=paper.querySelector('.hand-num');
 if(!ink)return;
 const target=located(paper,'50%','50%',d);
 target.style.zIndex='auto';
 paper.insertBefore(target,ink);
 fx.signal.addEventListener('abort',()=>target.remove(),{once:true});
 target.innerHTML='<svg viewBox="0 0 100 100"><defs><linearGradient id="pGold" x2=".3" y2="1"><stop stop-color="#fffccc"/><stop offset=".4" stop-color="#ffce20"/><stop offset=".82" stop-color="#ff8d08"/><stop offset="1" stop-color="#ffe478"/></linearGradient></defs>'+[45,34,23].map((r,i)=>'<g fill="none"><circle cx="50" cy="50" r="'+r+'" stroke="#773207" stroke-width="9"/><circle cx="50" cy="50" r="'+r+'" stroke="url(#pGold)" stroke-width="6"/><circle cx="50" cy="50" r="'+(r+1)+'" stroke="#fffde7" stroke-width="2" stroke-dasharray="16 78"/></g>').join('')+'</svg>';
 target.style.filter='drop-shadow(0 2px 2px #712d1466)';
 [...target.querySelectorAll('g')].forEach((g,i)=>{g.style.transformOrigin='center';g.animate([{opacity:0,transform:'scale(1.9) rotate(100deg)'},{opacity:1,transform:'scale(.94) rotate(-9deg)',offset:.8},{transform:'none'}],{duration:355,delay:78*i,fill:'backwards'})});
 transient(target,[{opacity:1},{opacity:1,offset:.84},{opacity:0,scale:1.25}],1670,0,'linear');
 const digits=ink.querySelectorAll('g').length;
 if(digits>1){
   ink.animate([{filter:'none'},{filter:'drop-shadow(0 0 2px white) drop-shadow(0 0 2px white)',offset:.15},
     {filter:'drop-shadow(0 0 2px white) drop-shadow(0 0 2px white)',offset:.85},{filter:'none'}],1670);
 }
 const dart=at(L,x+d*.13+36,y-(digits>1?d*.32:13)-36,72);
 dart.innerHTML='<svg viewBox="0 0 72 72" stroke="#612613" stroke-width="2" stroke-linejoin="round"><path d="M1 71L14 52L20 58Z" fill="#fff"/><path d="M13 55L53 15L57 20L18 60Z" fill="#ffe086"/><path d="M8 56L23 38L34 49L16 64Z" fill="#fc421c"/><path d="M14 55L25 43M18 59L29 48" stroke="#ffb31c" stroke-width="3"/><path d="M37 35L40 17L58 2L57 16L70 14L54 32Z" fill="#e32e22"/><path d="M41 31L57 16" stroke="#ffe69e" stroke-width="3"/></svg>';
 dart.style.transformOrigin='0 100%';dart.style.filter='drop-shadow(0 2px 1px #61201488)';
 transient(dart,[{opacity:0,transform:pose(173,-145,1.7)},{opacity:1,transform:pose(0,0),offset:.139},{transform:pose(0,0,1,-9),offset:.2},{transform:pose(0,0,1,6),offset:.25},{transform:pose(0,0),offset:.32},{opacity:1,offset:.85},{opacity:0}],1300,305,'linear');
 ring(L,px(x),px(y),72,485);burst(L,px(x),px(y),480,92,14);
 hit(paper,475,3);ribbon(L,'Perfect!',x,y-d*.5-10,495,830,'gold',17);
 },600);
}

// Run after the score cards have slid into their new order. Keep the
// original card celebration if the meter would run into the controls.
export function teamLead(card,column,summary,team,leader,rival,fallback){
 const fx=scene(card,3520);if(!fx)return fallback();
 const {L,after}=fx;
 after(()=>{
 const row=Array.from(summary.querySelectorAll('.team-summary-row')).find(el=>el.dataset.id===team);
 const bottom=Math.max(...Array.from(column.querySelectorAll('.team-card'),el=>box(el).bottom));
 const bar=document.getElementById('bottom-toolbar')?.getBoundingClientRect();
 const limit=Math.min(innerHeight,bar?.height?bar.top:innerHeight);
 const r=box(card),y=bottom+39,mx=r.left+r.width/2;
 if(!row?.querySelector('.roundpts')||!box(row).width||y+73>limit||r.width<92||r.top<0)return fallback();
 const meter=at(L,mx,y,r.width,26);
 meter.style.cssText+=';background:'+rival.color+';border:3px solid #53301b;border-radius:20px;box-shadow:0 4px 0 #542516aa,inset 0 3px #fff9';
 const fill=piece(meter,'inset:0 auto 0 0;border-radius:20px 0 0 20px;background:'+leader.color+';box-shadow:inset 0 3px #ffffff99;width:58%');
 const post=piece(fill,'height:31px;top:-6px;right:-4px;width:8px;background:#fff7cb;box-shadow:0 1px 3px #412717;border:2px solid #72400c;border-radius:5px');
 const gold=imageAt(post,'icons/reactions/crown.webp',2,0,31);
 const text=(left,val)=>{const e=piece(meter,'inset:0;line-height:20px;font:700 16px/19px Fredoka;color:white;text-shadow:0 1px 1px #562303;-webkit-text-stroke:2px #4b1805;paint-order:stroke fill;text-align:'+(left?'left':'right')+';padding:0 8px');e.textContent=val;return e};
 const val=text(true,leader.from),other=text(false,rival.from);
 const w=r.width/2;
 transient(meter,[{opacity:0,transform:pose(0,14,.74)},{opacity:1,transform:pose(0,0),offset:.096},{transform:pose(0,0),opacity:1,offset:.84},{transform:pose(0,10,.9),opacity:0}],2550,0,'linear');
 const share=(a,b)=>Math.max(33,Math.min(67,50+(a-b)*50/Math.max(1,a+b)));
 const start=share(leader.from,rival.from),end=share(leader.to,rival.to);
 fill.animate([{width:start+'%'},{width:'49%',offset:.43},{width:(end+4)+'%',offset:.69},{width:end+'%'}],{duration:840,delay:210,fill:'both',easing:'ease-in-out'});
 gold.animate([{rotate:'12deg'},{rotate:'12deg',offset:.34},{translate:'0 -18px',rotate:'-24deg',offset:.61},{translate:'0 0',rotate:'-8deg'}],{duration:900,delay:180,fill:'both'});
 for(const [label,{from,to}] of [[val,leader],[other,rival]]){
   const steps=Math.min(6,Math.abs(to-from));
   for(let i=1;i<=steps;i++)after(()=>label.textContent=Math.round(from+(to-from)*i/steps),168+i*546/steps);
 }
 const p=mid(box(row.querySelector('.roundpts'))),z=mid(box(card.querySelector('.pts')));
 trail(L,p.x,p.y,mx,y,23,leader.color,52,447);
 trail(L,mx+w*(end-50)/50,y,z.x,z.y,-10,leader.color,810,470);
 burst(L,px(mx+w*(end-50)/50),px(y),755,62,9,leader.color);
 const banner=at(L,mx,y+42,r.width-2,46);banner.style.cssText+=';color:white;font:700 16px/18px Fredoka;text-align:center;background:linear-gradient(#ffffff18,#0004),'+leader.color+';border:2px solid #583620;border-radius:14px;box-shadow:inset 0 2px #ffffff77,0 3px #721c07;padding:2px 3px;text-wrap:balance;text-shadow:0 2px #523215;-webkit-text-stroke:2px #552907;paint-order:stroke fill';banner.style.fontSize=px(Math.min(16,r.width/7));banner.textContent=leader.name+' takes the lead!';
 transient(banner,[{opacity:0,transform:pose(0,10,.3)},{opacity:1,transform:pose(0,0,1.1,-6),offset:.14},{transform:pose(0,0,1,-2),offset:.21},{opacity:1,transform:pose(0,0,1,-2),offset:.87},{opacity:0,transform:pose(0,-8,.92)}],1710,760);gleam(banner,1150)
 const sweep=at(L,r.left+r.width*.5,r.top+r.height*.5,r.width-5,r.height-5);
 sweep.style.cssText+=';border-radius:14px;box-shadow:inset 0 0 16px '+leader.color+',0 0 11px '+leader.color+'';
 gleam(sweep,1220);transient(sweep,[{opacity:0},{opacity:1},{opacity:0}],950,1080);
 burst(L,px(z.x),px(z.y),1190,58,10,leader.color);
 },600);
}
export function comeback(podium,rank,title){
 const win=podium.querySelector('.pd-slot.r1');
 if(!title||!win)return;
 const fx=scene(podium,8270);if(!fx)return;
 const {L,after}=fx;
 after(()=>{
 if(podium.classList.contains('pd-skip-motion')||!title.isConnected)return;
 const b=box(title),a=box(win.querySelector('.pd-caption'));
 if(!b.width||b.top<0||a.top>innerHeight)return;
 const x=b.left+b.width/2,y=b.top+b.height*.5;
 const sign=at(L,x,y,Math.max(b.width+6,285),b.height+6);
 sign.style.cssText+=';background:linear-gradient(#ffeda4,#ffc019 42%,#ed8616);border-radius:17px;border:3px solid #9d500a;box-shadow:0 4px #914210,0 7px 18px #bc601a66,inset 0 3px #fffecc;display:flex;align-items:center;justify-content:center;gap:8px;font:700 25px Fredoka;color:white;-webkit-text-stroke:4px #6c310e;paint-order:stroke fill;text-shadow:0 3px #873a0e;';
 sign.innerHTML='<img src="icons/reactions/trophy.webp" style="width:31px">Comeback win!<img src="icons/reactions/trophy.webp" style="width:31px">';
 transient(sign,[{opacity:0,transform:pose(0,-26,1.18)},{opacity:1,transform:pose(0,3,.98),offset:.084},{transform:pose(0,0),offset:.138},{opacity:1,transform:pose(0,0),offset:.92},{opacity:0,transform:pose(0,-10,.98)}],2970,0,'linear');
 gleam(sign,420,750);
 const end=mid(box(win.querySelector('.pd-portraits')));
 for(let i of [-1,1]){
  const start=x+i*(b.width*.39);
  burst(L,px(start),px(y),130,58,8);
  trail(L,start,y+20,start+i*17,end.y+13,15,'#ffc738',270,610);
  const bloomX=start+i*17,bloomY=end.y+13;
  for(let j=0;j<20;j++){
   const ang=j*Math.PI/10,dist=j%2?30:51;
   const sx=Math.cos(ang)*dist,sy=Math.sin(ang)*dist;
   const dot=star(L,px(bloomX),px(bloomY),j%2?9:14,j%3?'#ff9507':'#ed3259');
   transient(dot,[{opacity:0,transform:pose(0,0,.1)},{opacity:1,transform:pose(sx*.83,sy*.83,1.2,45),offset:.3},{opacity:0,transform:pose(sx,sy+20,.52,98)}],940,820+40*i,'ease-out');
  }
 }
 if(a.top-b.bottom<33)return;
 const note=at(L,x,(b.bottom+a.top)/2+1,176,27);
 note.style.cssText+=';text-align:center;background:#633672;color:#fff9d8;font:700 15px/23px Fredoka;border-radius:26px;border:2px solid #fff3b8;box-shadow:0 2px 4px #9a511788';
 note.textContent=rank+({2:'nd',3:'rd'}[rank]||'th')+' to 1st in one round';
 transient(note,[{opacity:0,transform:pose(0,6,.4)},{opacity:1,transform:pose(0,0,1.05),offset:.1},{transform:pose(0,0),offset:.2},{opacity:1,offset:.85},{opacity:0}],2110,430);
 },5060);
}
