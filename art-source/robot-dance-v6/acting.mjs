import {loadParts} from './rig.mjs';

export {loadParts};
export const SIZE = [240, 255];
const rest = {l:[12,4,0], r:[-12,-4,0], face:0, head:0, lean:0, antenna:0, look:0, drop:0};
const pose = p => ({...rest,...p});
const angle = (a,b,t) => a + (((b-a+540)%360)-180)*t;
const mix = (a,b,t) => ({
  l:a.l.map((v,i)=>angle(v,b.l[i],t)), r:a.r.map((v,i)=>angle(v,b.r[i],t)),
  face:t<.58?a.face:b.face,
  ...Object.fromEntries(['head','lean','antenna','look','drop'].map(k=>[k,a[k]+(b[k]-a[k])*t])),
});

const curious = pose({head:-9, lean:-3, look:-6, antenna:9});
const glanceDown = pose({head:6, look:4, antenna:-4});
const proud = pose({head:-5, lean:3, antenna:3, face:2, l:[51,140,165], r:[-21,-6,-14]});
const cheer = pose({head:5, lean:-3, antenna:-8, face:7, l:[110,160,175], r:[-97,-175,-150]});
const almost = pose({head:-8, lean:-2, antenna:7, face:'almost', l:[42,119,121], r:[-11,-1,0]});
const thinking = pose({head:8, lean:3, look:-3, face:'almost', r:[-53,-170,-138], l:[14,0,0]});
const deflated = pose({head:10, lean:4, antenna:-10, drop:3, face:5, l:[19,6,-3], r:[-12,3,0]});
const embarrassed = pose({head:-6, antenna:12, lean:-2, face:6, l:[50,153,146]});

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

export const poses = Array.from({length:80},()=>rest);
poses[1] = pose({face:1});
poses[2] = curious;
poses[3] = glanceDown;
poses[4] = mix(rest,almost,.36);
poses[5] = mix(rest,almost,.62);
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
poses[61] = {...proud,head:4,look:5,antenna:8};
poses[62] = mix(proud,poses[61],.55);
poses[63] = {...proud,head:-6,antenna:-6};
poses[64] = {...deflated,face:'warning',head:-4,antenna:13};
poses[65] = {...deflated,face:'error',head:3,antenna:-9};
poses[66] = {...deflated,face:'error',head:6,antenna:8};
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
      const [ex,ey]=point(q.x,q.y,28,q.a[0]),[wx,wy]=point(ex,ey,25,q.a[1]);
      segment('fore',ex,ey,20,25,q.a[1]);draw('elbow',ex-10,ey-10,20,20);
      ctx.save();ctx.translate(wx,wy);ctx.rotate(radians(q.a[2]));
      if(q.flip)ctx.scale(-1,1);
      draw('palm',-12.5,-4,25,29);ctx.restore();
    }
  });
  ctx.restore();
}
