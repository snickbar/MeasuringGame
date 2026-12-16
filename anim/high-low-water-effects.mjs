import {mascotNoise} from './mascot-natural-timing.mjs';
import {bottleWater} from './high-low-reactions.mjs';

const wetFX = {
  flutter:{life:540,count:5,reach:.28,up:.105,fall:.15,size:.012},
  bank:{life:620,count:7,reach:.40,up:.18,fall:.25,size:.015},
  splash:{life:870,count:11,reach:.58,up:.42,fall:.53,size:.024},
  spray:{life:770,count:9,reach:.43,up:.34,fall:.49,size:.019},
  shake:{life:690,count:12,reach:.55,up:.32,fall:.44,size:.018},
  bubbles:{life:1080,count:7,reach:.31,size:.029},
  wake:{life:1250,count:13,reach:.53,size:.024},
  landing:{life:770,count:10,reach:.47,up:.43,fall:.47,size:.033},
  sink:{life:1300,count:9,reach:.48,size:.028},
};
const between = (min,max,value)=>Math.max(min,Math.min(max,value));

function outlinedDrop(ctx,x,y,r,tilt,opacity) {
  ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y);ctx.rotate(tilt);
  ctx.beginPath();ctx.moveTo(0,-r*1.85);
  ctx.bezierCurveTo(-r*.45,-r*.5,-r*1.15,-r*.14,-r*1.15,r*.42);
  ctx.bezierCurveTo(-r*1.15,r*1.74,r*1.15,r*1.74,r*1.15,r*.42);
  ctx.bezierCurveTo(r*1.15,-r*.14,r*.45,-r*.5,0,-r*1.85);
  ctx.fillStyle='#83dcf4';ctx.strokeStyle='#1684a6';ctx.lineWidth=Math.max(.6,r*.28);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(-r*.32,r*.43,r*.27,r*.5,.3,0,Math.PI*2);ctx.fillStyle='#edfeff';ctx.fill();ctx.restore();
}

function airBubble(ctx,x,y,r,opacity) {
  ctx.save();ctx.globalAlpha=opacity;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#98e0ee48';ctx.fill();
  ctx.strokeStyle='#dbf9ff';ctx.lineWidth=Math.max(.65,r*.24);ctx.stroke();
  ctx.beginPath();ctx.arc(x-r*.29,y-r*.28,r*.22,0,Math.PI*2);ctx.fillStyle='#effcff';ctx.fill();ctx.restore();
}

function scatter(ctx,fx,x,y,size,origin) {
  const {effect,age,strength}=fx, spec=wetFX[effect];
  if(age<0||age>spec.life+510)return;
  const stream=effect==='wake'||effect==='bubbles'||effect==='sink';
  const trailing=effect==='wake';
  for(let i=0;i<spec.count;i++) {
    const random=mascotNoise(`${effect}:${origin}:${i}`), side=i%2===0?-1:1;
    const stagger=i*(trailing?43:stream?42:14), life=spec.life*(.6+.4*random);
    const t=(age-stagger)/life;
    if(t<0||t>1)continue;
    const alpha=(stream?.77:.95)*(1-t*t)*Math.min(1,t*10);
    const reach=spec.reach*(.45+.55*random)*strength;
    const r=Math.max(stream?1:.85,size*spec.size*(.62+.68*random)*strength);
    if(stream) {
      const dx=trailing?-.26-i*.022:side*(.09+i*.007);
      const rise=(effect==='sink'?.42:.26)*(.64+.46*random);
      airBubble(ctx,x+size*(dx+side*reach*t*.54+Math.sin(t*5+i)*.025),y+size*((trailing?i*.005:0)-rise*t),r*(.65+.6*t),alpha);
    } else {
      const drift=side*(.14+reach*t), arc=(-spec.up*Math.sin(t*Math.PI*.85)+spec.fall*t*t)*(.48+.66*random);
      outlinedDrop(ctx,x+size*drift,y+size*arc,r*(1-t*.26),side*(-.65+t*.95),alpha);
    }
  }
}

function ripple(ctx,x,y,r,age,life,opacity=1) {
  if(age<0||age>=life)return;
  const t=age/life, radius=r*(.23+1.2*t);
  ctx.save();ctx.globalAlpha=opacity*(1-t)**1.25;
  ctx.beginPath();ctx.ellipse(x,y,radius,Math.max(.6,radius*.135),0,0,Math.PI*2);
  ctx.strokeStyle='#d4fbff';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();
}

export function drawPlume(ctx,fx,x,y,size,id,closeup=false) {
  const bird=id==='bird';
  if(['splash','landing','sink'].includes(fx.effect)&&!closeup)return; // Use the scene's actual waterline.
  const tail=fx.effect==='wake', bubbles=fx.effect==='bubbles';
  const right=bird?.16:tail?-.29:bubbles?.13:.10;
  const down=bird ? (fx.effect==='shake'?-.025:.23) : (bubbles?-.065:.12);
  scatter(ctx,fx,x+size*right,y+size*down,closeup?size*.74:size,id);
}

export function drawBottleWater(ctx,stage,scenario,t) {
  const x=stage.x+stage.w*.44,y=stage.y+stage.h*.51,size=Math.min(93,stage.w*.27);
  for(const fx of bottleWater(scenario,t)) {
    if(fx.effect==='sink') {
      scatter(ctx,fx,x,y+size*.40,size,'bottle');
      continue;
    }
    const soft=scenario==='safe';
    const strength=soft?.53:fx.strength;
    ripple(ctx,x,y,size*.46*strength,fx.age,880,.9);
    ripple(ctx,x-3,y+2,size*.56*strength,fx.age-115,1080,.62);
    scatter(ctx,{...fx,strength},x,y,size,'bottle');
  }
  if(scenario==='safe') {
    const rest=t-2000, age=rest>=0?rest%3150:-1;
    ripple(ctx,x,y,size*.39,age,1000,.34);
  }
}

export function drawSurfaceResponse(ctx,stage,slot,fx) {
  const x=slot.x+slot.w*.5, y=stage.y+stage.h*.51;
  if(fx.effect==='splash') {
    scatter(ctx,fx,x,y,slot.w*1.1,slot.id);
    ripple(ctx,x,y,slot.w*.52*fx.strength,fx.age+55,970,.91);
    ripple(ctx,x,y+3,slot.w*.57*fx.strength,fx.age-125,880,.61);
  } else if(fx.effect==='bank'||fx.effect==='spray'||fx.effect==='wake') {
    const near=1-between(0,.75,Math.abs(slot.y+slot.h*.5-y)/stage.h*2);
    ripple(ctx,x,y,slot.w*.36*near*fx.strength,fx.age-190,850,.52*near);
  }
}
