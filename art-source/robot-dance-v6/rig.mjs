// Offline articulated raster rig. The body is drawn once at one immutable scale.
// Generated parts rotate at joints; no pose is independently fitted or resized.
export const SIZE=[240,255];
export const rest={l:[12,4,0],r:[-12,-4,0],face:0};
const cheer={l:[105,175,170],r:[-105,-175,-170],face:2};
const shrug={l:[65,130,115],r:[-65,-130,-115],face:4};
const scratch={l:[12,4,0],r:[-85,-165,-150],face:4};
const slump={l:[3,0,0],r:[-3,0,0],face:5};
const sheepish={l:[62,155,160],r:[-12,-4,0],face:6};
export const dance=[
 {l:[90,180,90],r:[-90,0,-90],face:2},
 {l:[90,180,180],r:[-90,0,0],face:2},
 {l:[90,0,90],r:[-90,-180,-90],face:7},
 {l:[45,90,180],r:[-45,-90,-180],face:2},
 {l:[90,180,90],r:[-55,-90,0],face:7},
 {l:[65,90,0],r:[-90,-180,-90],face:2},
];
const mix=(a,b,t)=>({l:a.l.map((v,i)=>v+(b.l[i]-v)*t),r:a.r.map((v,i)=>v+(b.r[i]-v)*t),face:t<.5?a.face:b.face});
export const poses=Array.from({length:64},()=>structuredClone(rest));
poses[1]={...rest,face:1};poses[2]={...rest,look:-2};poses[3]={...rest,look:2};
poses[4]=mix(rest,shrug,.18);poses[5]=mix(rest,shrug,.35);
for(const [target,p]of [[7,cheer],[12,shrug],[17,scratch],[22,slump],[27,sheepish]]){
 poses[target]=p;for(let j=1;j<=4;j++)poses[target+j]=mix(rest,p,j/5);
}
for(let k=0;k<6;k++)for(let j=0;j<4;j++)poses[32+k*4+j]=mix(k?dance[k-1]:rest,dance[k],[.35,.75,1,1][j]);
for(let j=0;j<4;j++)poses[56+j]=mix(dance[5],rest,(j+1)/4);
poses[60]=cheer;poses[61]=dance[0];poses[62]=dance[2];poses[63]=rest;
const names=['body','upper','fore','fist','palm','elbow','shoulder',...Array.from({length:8},(_,i)=>'face-'+i)];
export async function loadParts(base='./parts/'){
 const parts={};await Promise.all(names.map(async n=>{const im=new Image();im.src=base+n+'.png';await im.decode();parts[n]=im;}));return parts;
}
export function render(ctx,p,parts){
 ctx.clearRect(0,0,240,255);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const draw=(n,x,y,w,h)=>ctx.drawImage(parts[n],x,y,w,h);
 const point=(x,y,d,a)=>[x-Math.sin(a*Math.PI/180)*d,y+Math.cos(a*Math.PI/180)*d];
 const segment=(n,x,y,w,h,a)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a*Math.PI/180);draw(n,-w/2,-3,w,h+6);ctx.restore();};
 const limbs=[{x:89.3,y:144.4,a:p.l,flip:false},{x:150.5,y:144.4,a:p.r,flip:true}];
 // Sturdy robot limbs: the first release's 12–13px tubes and 16px gloves
 // disappeared at phone size. Use the same proportions in every drawing.
 for(const q of limbs)segment('upper',q.x,q.y,22,28,q.a[0]);
 // Fixed crop registration, unchanged in every one of the 64 frames.
 draw('body',60.3,20,119.4,218);
 for(const q of limbs){
  const [ex,ey]=point(q.x,q.y,28,q.a[0]);const [wx,wy]=point(ex,ey,25,q.a[1]);
  segment('fore',ex,ey,20,25,q.a[1]);draw('elbow',ex-10,ey-10,20,20);
  ctx.save();ctx.translate(wx,wy);ctx.rotate(q.a[2]*Math.PI/180);if(q.flip)ctx.scale(-1,1);
  draw('palm',-12.5,-4,25,29);ctx.restore();
 }
 // Face is a luminous overlay inside the same blank emerald visor.
 draw('face-'+p.face,91+(p.look||0),87,58,30);
}
