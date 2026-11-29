// A projected cone completes a full turn without a width flip or phase reset.
const LAMP = [190.8, 548.3];
export function lighthouseSweepSpeed(elapsed) {
  if(elapsed===null||elapsed<0||elapsed>=3500)return 1;
  const smooth=t=>t*t*(3-2*t);
  if(elapsed<220)return 1+3*smooth(elapsed/220);
  if(elapsed<2600)return 4;
  return 1+3*(1-smooth((elapsed-2600)/900));
}
export function lighthouseChestPose(elapsed) {
  if(elapsed<510)return Math.max(0,Math.floor(elapsed/34));
  if(elapsed<1450)return 15;
  return Math.max(0,14-Math.floor((elapsed-1450)/34));
}
export function lighthouseBeam(angle, radius = 78) {
  const c = Math.cos(angle), s = Math.sin(angle), length = 480;
  const project = (x,y,z) => {
    const perspective = 1 / (1-z/1350);
    return [LAMP[0]+x*perspective,LAMP[1]+(-y*.98+z*.18)*perspective];
  };
  const points = [LAMP];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,side=Math.cos(a)*radius;
    points.push(project(c*length-s*side,Math.sin(a)*radius,s*length+c*side));
  }
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lower=[],upper=[];
  for(const p of sorted){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
  for(const p of sorted.toReversed()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
  const hull=lower.slice(0,-1).concat(upper.slice(0,-1));
  return {path:'M'+hull.map(p=>p.map(n=>n.toFixed(3)).join(',')).join('L')+'Z',end:project(c*length,0,s*length),strength:.7+s*.2};
}

export function decorateLighthouseTreasure({hop,img,spec,extras}) {
  img.hidden=true;img.style.display='none';
  const base=extras.get('stories/lighthouse-chests-v3.webp').cloneNode();base.className='hs-chest-stack';base.alt='';
  const width=1430*base.naturalWidth/base.naturalHeight,left=449-width/2;
  base.style.cssText=`left:${left/spec.sw*100}%;top:${360/spec.sh*100}%;width:${width/spec.sw*100}%;height:${1430/spec.sh*100}%`;
  hop.appendChild(base);
  const top=document.createElement('div');top.className='hs-treasure-top';top.dataset.treasurePose='0';
  const height=width*304/318;
  top.style.cssText=`left:${left/spec.sw*100}%;top:${(372-height)/spec.sh*100}%;width:${width/spec.sw*100}%;height:${height/spec.sh*100}%`;
  const body=extras.get('stories/lighthouse-chest-body-v4.webp').cloneNode();body.alt='';body.className='hs-chest-fixed-body';top.appendChild(body);
  for(let i=0;i<16;i++){const art=extras.get(`stories/lighthouse-lid-v4-${i}.webp`).cloneNode();art.alt='';art.className='hs-chest-frame hs-chest-frame-'+i;top.appendChild(art);}
  hop.appendChild(top);
  const coins=document.createElement('div');coins.className='hs-treasure-coins';coins.setAttribute('aria-hidden','true');
  for(let i=0;i<8;i++){const coin=extras.get('../../icons/coin.webp').cloneNode();coin.alt='';coin.style.cssText=`left:${(426+i%3*15)/spec.sw*100}%;top:${268/spec.sh*100}%;width:${43/spec.sw*100}%`;coins.appendChild(coin);}
  hop.appendChild(coins);return {top,tapBounds:{x:left,y:110,width,height:1680}};
}

export function installLighthouse(root,home,onTap) {
  const stage=root.querySelector('.hs-stage'),top=root.querySelector('.hs-treasure-top');
  const ns='http://www.w3.org/2000/svg',beam=document.createElementNS(ns,'svg');beam.setAttribute('viewBox','0 0 704 1520');beam.classList.add('hs-lighthouse-beam');beam.setAttribute('aria-hidden','true');
  beam.innerHTML='<defs><linearGradient id="lighthouse-sweep-light" gradientUnits="userSpaceOnUse" x1="190.8" y1="548.3"><stop stop-color="#fff6be" stop-opacity=".65"/><stop offset=".55" stop-color="#fff6be" stop-opacity=".25"/><stop offset="1" stop-color="#fff6be" stop-opacity="0"/></linearGradient></defs>';
  const gradient=beam.querySelector('linearGradient'),paths=[78,55,30].map(()=>{const p=document.createElementNS(ns,'path');p.setAttribute('fill','url(#lighthouse-sweep-light)');beam.appendChild(p);return p;});
  stage.insertBefore(beam,stage.querySelector('.hs-layer'));
  const media=matchMedia('(prefers-reduced-motion: reduce)'),events=new AbortController();
  let raf=0,last=null,angle=0,moving=false,disposed=false,busy=false,closeTimer,treasureStarted=null,beamBoost=null;
  const motions=new Set();
  const draw=()=>{
    const shape=lighthouseBeam(angle);gradient.setAttribute('x2',shape.end[0]);gradient.setAttribute('y2',shape.end[1]);
    paths.forEach((p,i)=>p.setAttribute('d',lighthouseBeam(angle,[78,55,30][i]).path));beam.style.opacity=String(shape.strength);
  };
  const tick=time=>{if(!moving||disposed)return;
    if(last!==null){const speed=lighthouseSweepSpeed(beamBoost===null?null:(time+last)/2-beamBoost);angle=(angle+(time-last)*Math.PI/6000*speed)%(Math.PI*2);}
    if(beamBoost!==null&&time-beamBoost>=3500){beamBoost=null;delete beam.dataset.spinning;}
    last=time;draw();
    if(treasureStarted!==null){const pose=String(lighthouseChestPose(time-treasureStarted));if(top.dataset.treasurePose!==pose)top.dataset.treasurePose=pose;}
    raf=requestAnimationFrame(tick);};
  const reset=()=>{clearTimeout(closeTimer);for(const a of motions)a.cancel();motions.clear();busy=false;treasureStarted=null;top.dataset.treasurePose='0';delete top.dataset.opening;};
  const react=role=>{
    if(role===0){
      const now=performance.now();if(beamBoost!==null&&now-beamBoost<220)return true;
      onTap(0);if(moving){beamBoost=now;beam.dataset.spinning='true';}return true;
    }
    if(role!==1)return false;
    if(busy)return true;
    onTap(1);if(!moving)return true;
    busy=true;top.dataset.opening='true';treasureStarted=performance.now();
    const scale=root.querySelector('.hs-back').getBoundingClientRect().width/854;
    root.querySelectorAll('.hs-treasure-coins img').forEach((coin,i)=>{
      const side=i%2?1:-1,turn=i%2?720:-720;
      const stops=[[0,0,0],[-60*side,-110,1],[200*side,40,1],[175*side,310,1],[220*side,510,1],[182*side,760,1],[230*side,1090,1],[190*side,1520,0]];
      const animation=coin.animate(stops.map(([x,y,opacity],j)=>({transform:`translate(${x*scale}px,${y*scale}px) rotate(${turn*j/7}deg)`,opacity})),{duration:2200,delay:400+i*70,easing:'linear',fill:'both'});
      motions.add(animation);animation.onfinish=()=>{motions.delete(animation);animation.cancel();};
    });
    closeTimer=setTimeout(reset,3300);return true;
  };
  const sync=()=>{
    const mode=document.documentElement.dataset.motion,visible=!document.hidden&&home.classList.contains('active');
    const next=visible&&mode!=='reduce'&&(mode==='full'||!media.matches);
    if(next===moving)return;moving=next;last=null;
    if(moving)raf=requestAnimationFrame(tick);else{cancelAnimationFrame(raf);reset();beamBoost=null;delete beam.dataset.spinning;}
  };
  const observer=new MutationObserver(sync);observer.observe(home,{attributes:true,attributeFilter:['class']});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  document.addEventListener('visibilitychange',sync,{signal:events.signal});media.addEventListener('change',sync,{signal:events.signal});draw();sync();
  return {react,cleanup(){disposed=true;moving=false;cancelAnimationFrame(raf);reset();observer.disconnect();events.abort();beam.remove();}};
}
