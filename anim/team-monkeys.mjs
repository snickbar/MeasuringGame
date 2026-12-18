// Drawn gestures in 256px frames. A side-specific cut follows the space between gloves.
const seams=[127,123,128,124,128,127,128,127,128,128,125,127,127,128,128,127,126,126,126,127,128,128,128,128,128,128,128,128,128,128,128,127];
let banks,loading;
function loadDrawings(){
  if(!loading){
    banks=[
      new URL('../icons/mascot-poses/teamworlds-motion-v5.webp',import.meta.url),
      new URL('../icons/mascot-poses/teamworlds-idle-eyes-v14.webp',import.meta.url),
      new URL('../icons/mascot-poses/teamworlds-idle-eyes-v17.webp',import.meta.url)
    ].map(url=>{
      const img=new Image();
      img.src=url.href;
      return img;
    });
    loading=Promise.all(banks.map(image=>image.decode())).catch(error=>{
      loading=null;
      throw error;
    });
  }
  return loading;
}

const at=(steps,t)=>steps.findLast(([start])=>t>=start)?.[1]??0;
const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(t,1)));
const beat=(t,start,rise,hold,fall)=>ease((t-start)/rise)-ease((t-start-rise-hold)/fall);
const bump=(t,start,len)=>beat(t,start,len*.44,0,len*.56);
const thinking=[[0,19],[85,20],[195,21],[305,22],[430,4],[1710,22],[1810,21],[1910,20],[2010,19],[2090,0]];
const shrug=[[0,15],[90,16],[180,17],[285,18],[390,3],[1160,18],[1290,17],[1410,16],[1500,15],[1580,0]];
const cheer=[[0,7],[110,8],[250,9],[370,10],[455,1],[810,10],[925,9],[1095,10],[1180,1],[1650,10],[1780,9]];
const slap=[[0,11],[120,12],[265,13],[390,14],[460,2],[1200,14],[1290,13],[1410,12],[1500,11],[1580,0],[1800,7],[1900,8],[2010,9],[2120,10],[2230,1],[2800,10],[2900,9]];
const down=[[0,23],[115,24],[230,25],[385,26],[530,5]];
const fold=[[0,27],[110,28],[225,29],[360,30],[490,6]];
const mid=[[0,15],[90,16],[185,17],[310,18],[420,3],[1620,18],[1730,17],[1850,16],[1920,15],[2020,19],[2130,20],[2210,21],[2340,22],[2440,4]];
function pose(id,time,r){
 if(id===0){
   const t=(time+7660)%8000;
   return r?at(shrug,t-1190)||at(thinking,t-4110):at(thinking,t)||at(shrug,t-5120);
 }
 if(time<0)return 0;
 if(id===2){
   const t=time%6050;
   // Their palms meet on one shared drawing, even though one reaches first.
   if(t<1580)return at(slap,r&&t<390?t-65:t);
   if(t<3000)return at(slap,1580+Math.max(0,t-1580-(r?175:0)));
   if(t>=5560)return at([[5560,9],[5660,8],[5780,7],[5890,0]],t);
   return at([[3000,9],[3920,10],[4020,1],[4500,10],[4610,9]],t-(r?330:0))||9;
 }
 const t=time-(r? (id===4?30:255) : (id===4?380:0));
 if(id===1){
   if(t<1800)return at(cheer,t);
   return at([[0,9],[1050,10],[1160,1],[1710,10],[1840,9]],(t-1800)%3060);
 }
 if(id===3||id===4){
   if(t<0)return 0;
   const a=(t+(id===4?2010:0))%7600;
   if(id===4&&t<410)return at(thinking,t);
   if(a<4800)return at(mid,a);
   if(a<5300)return at([[4800,22],[4910,21],[5010,20],[5120,19],[5220,15]],a);
   if(a<7130)return at(shrug,a-5300);
   return 0;
 }
 if(t<550)return at(id===5?down:fold,t);
 const k=(t-550)%5800;
 const from=id===5?5:6,to=id===5?6:5;
 // Keep the same downcast eyes as they fold and then relax their arms.
 const halfway=id===5?[26,25,29,30]:[30,29,25,26];
 if(k>=1520&&k<1950)return halfway[Math.floor((k-1520)/108)];
 if(k>=4200&&k<4630)return halfway[3-Math.floor((k-4200)/108)];
 return k<1520||k>=4630?from:to;
}
function faceFrame(f){
 if(f<=6)return f;
 if(f===9||f===10||f===13||f===14)return 1;
 return -1;
}
function drawSide(ctx,f,r,x,y,a,blink,expression){
 const cut=seams[f],sx=r?cut:0,w=r?256-cut:cut,cx=r?180:75;
 ctx.save();ctx.translate(cx+x,137+y);ctx.rotate(a);ctx.translate(-cx,-137);
 ctx.drawImage(banks[0],f*256+sx,0,w,256,sx,0,w,256);
 // Use a single expression through the hand-off between drawn arm positions.
 if(expression>=0){
   ctx.save();
   const path=r?'M144 87 Q175 73 191 91 L203 107 Q192 148 154 131 L144 111Z':'M51 91 L95 78 L112 87 L112 112 Q97 141 65 126 L53 109Z';
   ctx.clip(new Path2D(expression===5?(r?'M146 78 H214 V127 Q179 153 146 129Z':'M46 78 H114 V126 Q76 148 46 124Z'):path));
   ctx.drawImage(banks[0],expression*256+sx,0,w,256,sx,0,w,256);
   ctx.restore();
 }
 const face=expression>=0?expression:faceFrame(f);
 if(blink&&face>=0){
   const u=r?148:55,v=face>=5?92:82;
   ctx.drawImage(banks[face?1:2],Math.max(face-1,0)*256+u,v,54,35,u,v,54,35);
 }
 ctx.restore();
}
function spark(ctx,x,y,r,alpha){
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;ctx.fillStyle='#ffeb78';
 ctx.shadowColor='#ffa524';ctx.shadowBlur=6;ctx.beginPath();
 for(let j=0;j<8;j++){const a=j*Math.PI/4,s=j%2?r*.28:r;ctx.lineTo(Math.cos(a)*s,Math.sin(a)*s)}
 ctx.closePath();ctx.fill();ctx.restore();
}
// 0 waits, 1/2 cheer or high-five, 3/4 shrug or think, 5/6 sigh or fold arms.
export function monkeyMotion(id,now,final=false){
 const start=id?(final?1470:870):0;
 const age=now-start;
 const meet=id===2&&age>=0?age%6050:-1;
 const contact=beat(meet,0,350,950,305);
 const hit=bump(meet,390,410);
 const info=[];
 for(let r=0;r<2;r++){
   const f=pose(id,age,r);
   const s=now/1000,dir=r?-1:1;
   let y=4*Math.sin(s*(r?1.59:1.93)+(r?2.75:0));
   let a=.036*Math.sin(s*1.92+2.8*r),x=dir*(-1.6+1.25*Math.cos(s*1.6+1.2*r));
   if(!id){
     const t=(age+7660)%8000;
     const ponder=beat(t,r?4330:220,380,630,650);
     const ask=beat(t,r?1350:5280,260,670,440);
     a+=dir*(.076*ponder-.07*ask);
     y+=2.8*ponder-4*ask;
   }
   if(id===1||id===2){
     const t=id===1?age-255*r:meet-105*r;
     if(t>=0){
       const cheerUp=id===1?bump(t,215,650)+bump(t,910,810)+bump((t-1800)%3060,990,840):bump(t,1960,990)+bump(t-225*r,3900,860);
       a-=dir*.082*cheerUp;y-=9*cheerUp;
     }
     if(contact){
       x*=1-contact;a*=1-contact;
       y=y*(1-contact)+contact*(-5*hit+2*Math.sin(meet*.005));
     }
   }
   if(id===3||id===4){
     const p=(age+(id===4?2000:0)-r*255)%7600;
     a+=dir*(.068*beat(p,2130,600,950,680)-.058*beat(p,120,480,600,540));
     y-=bump(p,200,1110)*4;
   }
   if(id>=5){
     const k=age-255*r;
     y+=7*beat(k,140,470,550,900)+3.6*bump(k%4200,2150,1190);
     a+=dir*(.06*bump(k,280,1460)+.04*bump(k%4200,2110,1100));
   }
   const blinkTime=(now+(r?4370-2180:3620-1290))%(r?4370:3620);
   const blink=(blinkTime<140&&!(id===2&&meet>200&&meet<1010))||(id===1&&age>550+240*r&&age<870+240*r)||(id===2&&meet>505+150*r&&meet<800+150*r);
   let expression=-1;
   if(id===2&&meet>=1290&&meet<2400&&[0,7,8,11,12].includes(f))expression=1;
   if(id>=5&&age-255*r>=550&&[25,29].includes(f))expression=5;
   info.push({f,x,y,a,blink,expression});
 }
 return {sides:info,meet,age};
}

function draw(ctx,id,now,final){
 const {sides,meet,age}=monkeyMotion(id,now,final);
 ctx.clearRect(0,0,256,256);
 sides.forEach(({f,x,y,a,blink,expression},r)=>drawSide(ctx,f,r,x,y,a,blink,expression));
 if(meet>=390&&meet<995){
   const u=(meet-390)/605;
   for(const dir of [-1,1])spark(ctx,128+dir*10*u,130+dir*(10+25*ease(u)),9*(1-u),1-u);
 }
 if(id===1)for(let r=0;r<2;r++){
   const k=age-400-255*r;
   if(k>=0&&k<540)spark(ctx,r?223:23,103-k*.05,9*(1-k/540),1-k/540);
 }
 return sides[0].f;
}

// The shared mascot clock owns playback. The visible canvas also supplies
// the exact drawing for the question screen's frozen slide-out copy.
export function createTeamMonkeys(el,pose){
 const final=!!el.closest('.tw-space--final');
 const canvas=el.ownerDocument.createElement('canvas');
 canvas.width=canvas.height=512;
 canvas.className='mp-pose-idle';
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
 const ctx=canvas.getContext('2d');
 const background=el.style.backgroundImage;
 let ready=false,dead=false,elapsed=0;
 function paint(time,entrance=false){
   elapsed=time;
   if(!ready||dead)return;
   let frame;
   if(entrance&&time<1530){
     ctx.clearRect(0,0,256,256);
     for(let r=0;r<2;r++){
       const t=time-r*145;
       if(t<0)continue;
       const f=at([[0,0],[175,7],[275,8],[390,9],[510,10],[610,1],[871,10],[980,9],[1090,8],[1190,7],[1300,0]],t);
       const s=1-ease(t/530),d=r?-1:1, b=bump(t,300,900);
       ctx.save();ctx.globalAlpha=ease(t/255);
       drawSide(ctx,f,r,0,18*s-10*b,-d*(.06*s+.09*b),false,-1);
       ctx.restore();
     }
     frame='orbit';
   }else frame=String(draw(ctx,pose,entrance?time-1530:time,final));
   if(el.dataset.pose!==frame)el.dataset.pose=frame;
 }
 if(ctx){
   ctx.scale(2,2);
   loadDrawings().then(()=>{
     if(dead||!el.isConnected)return;
     ready=true;
     paint(elapsed,el.dataset.mascotVariant==='lock-in');
     el.style.backgroundImage='none';
     el.append(canvas);
   }).catch(()=>{
     // Leave the original sprite visible if the device can't decode the art.
     if(!dead)el.style.backgroundPosition=pose/31*100+'% 0';
   });
 }
 return {paint,destroy(){
   dead=true;
   canvas.remove();
   if(ready&&el.style.backgroundImage==='none')el.style.backgroundImage=background;
 }};
}
