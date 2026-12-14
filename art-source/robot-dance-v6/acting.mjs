import {loadParts} from './rig.mjs';

export {loadParts};
export const SIZE = [240, 255];
// Open the upper arms just enough to clear the shell, then let the forearms
// and curled gloves follow the same line. Hold the palms for readable gestures.
const rest = {l:[29,17,19], r:[-26,-14,-16], grip:'relaxed', face:0, head:0, lean:0, antenna:0, look:0, drop:0};
const pose = p => ({...rest,grip:'palm',...p});
const angle = (a,b,t) => a + (((b-a+540)%360)-180)*t;
const mix = (a,b,t) => ({
  l:a.l.map((v,i)=>angle(v,b.l[i],t)), r:a.r.map((v,i)=>angle(v,b.r[i],t)),
  face:t<.58?a.face:b.face, grip:t<.48?a.grip:b.grip,
  ...Object.fromEntries(['head','lean','antenna','look','drop'].map(k=>[k,a[k]+(b[k]-a[k])*t])),
});

const curious = {...rest,head:-9,lean:-3,look:-6,antenna:9};
const glanceDown = {...rest,head:6,look:4,antenna:-4};
const proud = pose({head:-5, lean:3, antenna:3, face:2, l:[49,146,157], r:[-43,-127,-146],grip:'fist'});
const cheer = pose({head:5, lean:-3, antenna:-8, face:7, l:[110,160,175], r:[-97,-175,-150]});
const almost = pose({head:-8, lean:-2, antenna:7, face:'almost', l:[73,251,91], r:[-75,-252,-86]});
const thinking = pose({head:8, lean:3, look:-3, face:'calculating', l:[36,122,122],r:[-39,-229,-180],grip:'fist'});
const deflated = pose({head:10, lean:4, antenna:-10, drop:3, face:5, l:[23,128,129], r:[-35,-132,-137]});
const embarrassed = pose({head:-6, antenna:12, lean:-2, face:6, l:[49,132,155],r:[-65,-122,-100]});
const spread = {...almost,head:10,lean:3,antenna:-10,l:[78,284,88],r:[-82,-282,-88]};
const measure = {...almost,head:-5,lean:-1,l:[69,205,91],r:[-70,-200,-86]};
const compute = {...thinking,head:-5,antenna:-7,l:[38,238,173],r:[-42,-235,-174]};
const found = {...thinking,head:2,antenna:11,face:2,l:[41,117,115],r:[-65,-161,-164]};

// Flat wrist locks read from across the card. The head leads the shoulder,
// then the segmented arms catch up, followed by the antenna.
const dance = [
  pose({l:[87,174,89],r:[-45,-22,-67],head:-10,lean:-6,antenna:12,face:2}),
  pose({l:[86,175,175],r:[-85,-5,4],head:7,lean:5,antenna:-13,face:2}),
  pose({l:[87,4,89],r:[-92,-174,-87],head:11,lean:6,antenna:-8,face:7}),
  pose({l:[48,99,168],r:[-49,-101,-168],head:-8,lean:-4,antenna:13,drop:2,face:2}),
  pose({l:[93,177,92],r:[-62,-95,4],head:-11,lean:-6,antenna:6,face:7}),
  pose({l:[71,93,8],r:[-94,-172,-91],head:9,lean:6,antenna:-12,face:2}),
];

export const poses = Array.from({length:100},()=>rest);
poses[1] = {...rest,face:1};
poses[2] = curious;
poses[3] = glanceDown;
const idleCheck = {...glanceDown,r:[-39,-63,-58]};
poses[4] = mix(rest,idleCheck,.46);
poses[5] = idleCheck;
poses[6] = mix(rest,curious,.5);
for (const [index,target] of [[7,cheer],[12,almost],[17,thinking],[22,deflated],[27,embarrassed]]) {
  poses[index] = target;
  for (let j=1;j<=4;j++) poses[index+j] = mix(rest,target,j/5);
}
for (const [i,target] of dance.entries()) {
  const from = dance[i-1] ?? curious;
  const early = mix(from,target,.26);
  const mid = mix(from,target,.75);
  poses[32+i*4] = {...early,head:angle(from.head,target.head,.69),antenna:from.antenna};
  poses[33+i*4] = {...mid,head:target.head,antenna:angle(from.antenna,target.antenna,.35)};
  poses[34+i*4] = {...target,antenna:target.antenna*1.24};
  poses[35+i*4] = target;
}
for (let i=0;i<4;i++) poses[56+i] = mix(dance.at(-1),proud,(i+1)/4);
poses[60] = {...proud,face:'proudBlink',antenna:-2};
poses[61] = {...proud,head:6,look:6,antenna:8,l:[45,118,113],r:[-55,-142,-148]};
poses[62] = mix(proud,poses[61],.6);
poses[63] = {...proud,head:-7,antenna:-8,l:[52,157,174],r:[-46,-154,-171]};
poses[64] = {...embarrassed,face:'warning',head:-4,antenna:15};
poses[65] = {...embarrassed,face:'error',head:3,antenna:-12};
poses[66] = {...deflated,face:'warning',head:6,antenna:8};
poses[67] = {...deflated,face:'sadBlink'};
poses[68] = {...curious,face:'proudBlink',antenna:-5};
poses[69] = mix(rest,glanceDown,.5);
poses[70] = {...glanceDown,face:'proudBlink',antenna:7};
poses[71] = {...curious,head:-10,antenna:-4};
poses[72] = pose({head:7,lean:2,drop:4,antenna:-10,l:[35,60,72],r:[-38,-70,-60]});
poses[73] = mix(poses[72],cheer,.65);
poses[74] = cheer;
poses[75] = {...mix(cheer,proud,.54),drop:3,antenna:-11};
for(let i=0;i<4;i++) poses[76+i] = mix(proud,rest,(i+1)/5);
poses[80]=mix(almost,spread,.54);
poses[81]=spread;
poses[82]=mix(spread,measure,.46);
poses[83]=measure;
poses[84]={...measure,face:'proudBlink',head:3,antenna:13};
poses[85]=mix(measure,almost,.48);
poses[86]=mix(thinking,compute,.44);
poses[87]=compute;
poses[88]={...compute,face:'thinkingDot',head:-7,antenna:8};
poses[89]={...compute,face:'thinkingTwo',head:1,antenna:-5};
poses[90]=mix(compute,found,.52);
poses[91]=found;
poses[92]={...found,head:-4,face:'proudBlink',antenna:-10};
poses[93]=mix(found,thinking,.44);
poses[94]=mix(deflated,embarrassed,.52);
poses[95]=mix(proud,cheer,.55);
poses[96]={...measure,head:3,lean:-2,antenna:-7};
poses[97]={...embarrassed,face:'proudBlink',head:6};
poses[98]=mix(embarrassed,cheer,.45);
poses[99]=mix(cheer,proud,.45);

const radians = deg => deg*Math.PI/180;
const pivot = (ctx,x,y,a,fn) => {
  ctx.save();ctx.translate(x,y);ctx.rotate(radians(a));ctx.translate(-x,-y);
  fn();ctx.restore();
};
const body = {x:60.3,y:20,w:119.4,h:218};
function torsoPart(ctx,parts,top,bottom) {
  const {x,y,w,h}=body,src=parts.body,unit=src.height/h;
  ctx.drawImage(src,0,(top-y)*unit,src.width,(bottom-top)*unit,x,top,w,bottom-top);
}
function antennaStem(ctx,parts) {
  const {x,y,w,h}=body,src=parts.body;
  ctx.beginPath();
  ctx.moveTo(96,19);ctx.lineTo(143,19);ctx.lineTo(143,51);
  ctx.lineTo(133,51);ctx.lineTo(128,63);ctx.lineTo(112,63);
  ctx.lineTo(107,51);ctx.lineTo(96,51);ctx.closePath();ctx.clip();
  ctx.drawImage(src,x,y,w,h);
}

function face(ctx,parts,p) {
  if (typeof p.face==='number') {
    ctx.drawImage(parts['face-'+p.face],91+p.look,87,58,30);
    return;
  }
  ctx.save();
  ctx.translate(120+p.look,106);
  ctx.fillStyle=ctx.strokeStyle=['warning','error'].includes(p.face)?'#ffce65':'#d9ff64';
  ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=4;
  ctx.lineWidth=3.8;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();
  if (p.face.endsWith('Blink')) {
    for(const x of [-16,16]) {ctx.moveTo(x-6,-6);ctx.lineTo(x+6,-6);}
    ctx.moveTo(-10,9);ctx.quadraticCurveTo(0,p.face==='sadBlink'?0:18,10,9);
  } else if (p.face==='almost') {
    ctx.moveTo(-20,-5);ctx.lineTo(-10,-7);
    ctx.moveTo(10,-7);ctx.quadraticCurveTo(15,-12,21,-7);
    ctx.moveTo(-11,7);ctx.quadraticCurveTo(1,14,12,6);
  } else if (p.face==='calculating'||p.face.startsWith('thinking')) {
    const count=p.face==='thinkingDot'?1:p.face==='thinkingTwo'?2:3;
    for(let i=0;i<count;i++){ctx.moveTo(-12+12*i,1);ctx.lineTo(-12+12*i,2);}
    ctx.moveTo(-21,-8);ctx.lineTo(21,-8);
    ctx.moveTo(-15,11);ctx.lineTo(15,11);
  } else if (p.face==='warning') {
    ctx.moveTo(0,-13);ctx.lineTo(15,11);ctx.lineTo(-15,11);ctx.closePath();
    ctx.moveTo(0,-4);ctx.lineTo(0,1);ctx.moveTo(0,6);ctx.lineTo(0,6.3);
  } else {
    for (const x of [-15,15]) {
      ctx.moveTo(x-5,-10);ctx.lineTo(x+5,0);ctx.moveTo(x+5,-10);ctx.lineTo(x-5,0);
    }
    ctx.moveTo(-8,11);ctx.quadraticCurveTo(0,4,8,11);
  }
  ctx.stroke();
  ctx.restore();
}

export function render(ctx,p,parts) {
  ctx.clearRect(0,0,...SIZE);
  ctx.imageSmoothingQuality='high';
  const draw=(name,x,y,w,h)=>ctx.drawImage(parts[name],x,y,w,h);
  const point=(x,y,d,a)=>[x-Math.sin(radians(a))*d,y+Math.cos(radians(a))*d];
  const segment=(name,x,y,w,h,a)=>pivot(ctx,x,y,a,()=>draw(name,x-w/2,y-3,w,h+6));
  const arms=[{x:89,y:144,a:p.l,flip:false},{x:151,y:144,a:p.r,flip:true}];

  // Feet are registered to the same ground plane through every joint motion.
  torsoPart(ctx,parts,196,238);
  ctx.save();ctx.translate(0,p.drop);
  pivot(ctx,120,195,p.lean,()=>{
    for(const q of arms) segment('upper',q.x,q.y,22,28,q.a[0]);
    torsoPart(ctx,parts,134,205);
    pivot(ctx,120,135,p.head,()=>{
      // The blue mount conceals the stem joint, and the fixed collar conceals the neck joint.
      pivot(ctx,120,61,p.antenna,()=>antennaStem(ctx,parts));
      torsoPart(ctx,parts,56,139);
      face(ctx,parts,p);
    });
    for(const q of arms){
      const [ex,ey]=point(q.x,q.y,26,q.a[0]),[wx,wy]=point(ex,ey,25,q.a[1]);
      segment('fore',ex,ey,19,25,q.a[1]);
      const hinge=ctx.createLinearGradient(ex-8,ey-7,ex+8,ey+7);
      hinge.addColorStop(0,'#fef9ec');hinge.addColorStop(.48,'#a9bad4');hinge.addColorStop(1,'#637894');
      ctx.beginPath();ctx.ellipse(ex,ey,8.1,6.3,radians(q.a[0]-80),0,Math.PI*2);
      ctx.fillStyle=hinge;ctx.fill();ctx.lineWidth=2.1;ctx.strokeStyle='#35201c';ctx.stroke();
      ctx.save();ctx.translate(wx,wy);ctx.rotate(radians(q.a[2]));
      if(q.flip)ctx.scale(-1,1);
      if(p.grip==='relaxed')draw('fist',-11.5,-4,23,23);
      else draw(p.grip??'palm',-13,-4,26,p.grip==='fist'?24:29);
      ctx.restore();
    }
  });
  ctx.restore();
}
