import {chooseRigReaction} from './rig-reaction-variety.mjs';
// Animate the registered drawing with a continuous mesh: no swapped sizes, cut joints or duplicate limbs.
let basePromise;
function baseArt(){return basePromise||=new Promise(resolve=>{const image=new Image();image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=350;canvas.height=410;const ctx=canvas.getContext('2d'),scale=Math.min(350/image.width,410/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(350-w)/2,410-h,w,h);const data=ctx.getImageData(0,0,350,410),indices=[];for(let i=0;i<data.data.length;i+=4)if(data.data[i+3]&&data.data[i+1]>data.data[i]*1.1&&data.data[i+1]>data.data[i+2]*1.05)indices.push(i);resolve({data,indices});};image.onerror=()=>resolve(null);image.src='icons/mayhem/chameleon.webp';});}
const smooth=(a,b,x)=>{const p=Math.max(0,Math.min(1,(x-a)/(b-a)));return p*p*(3-2*p);};
export function mayhemChameleonPose(t,reactionAge=Infinity,kind='tap',scene='idle',variant=0){
 const r=Number.isFinite(reactionAge)?reactionAge:0,beat=t%9,play=beat>4&&beat<5.6?Math.sin((beat-4)/1.6*Math.PI):0,tap=reactionAge>=0&&reactionAge<1.6?Math.sin(reactionAge/1.6*Math.PI):0;
 const pose={head:Math.sin(t*1.5)*.025+play*.05,
   arm:play*Math.sin(t*12)*.15,tail:Math.sin(t*2)*.035,
   hop:-play*Math.abs(Math.sin(t*7))*5,
   blink:Math.max(0,1-Math.abs((t%4.7)-4.35)/.13),wink:tap>.2?Math.max(0,1-Math.abs(reactionAge-.85)/.3):0};
 if(scene==='watch'){pose.head=-.055+Math.sin(t*3)*.012;pose.arm=Math.sin(t*5)*.035;pose.tail=Math.sin(t*2.7)*.05;}
 if(scene==='think'){pose.head+=Math.sin(t*1.1)*.035;pose.arm+=Math.max(0,Math.sin(t*.8))*.055;}
 if(tap>0&&kind==='tap'){pose.head+=tap*Math.sin(r*7)*.065;pose.arm+=tap*Math.sin(r*16)*.24;pose.tail+=tap*Math.sin(r*9)*.09;pose.hop-=tap*Math.abs(Math.sin(r*7))*8;}
 if(tap>0&&kind==='land'){pose.arm+=tap*Math.sin(r*14)*.21;pose.hop-=Math.abs(Math.sin(r*8))*tap*7;pose.wink=Math.max(0,1-Math.abs(r-.9)/.3);}
 if(tap>0&&kind==='win'){pose.arm+=tap*(.16+Math.sin(r*13)*.14);pose.hop-=Math.abs(Math.sin(r*7))*tap*10;pose.tail+=tap*Math.sin(r*11)*.1;pose.head+=tap*Math.sin(r*8)*.045;}
 if(tap>0&&kind==='lose'){pose.head+=tap*.08;pose.arm-=tap*.09;pose.hop*=1-tap;pose.blink=Math.max(pose.blink,tap*.65);pose.wink=0;}
 if(tap>0&&variant>0){
  // Alternate reactions blend out to the current idle, without a pose snap.
  if(kind==='win'){pose.head+=tap*.065;pose.arm+=tap*.15;pose.hop+=tap*3;pose.tail-=tap*.09;}
  if(kind==='lose'){pose.head+=tap*Math.sin(r*9)*.05;pose.arm+=tap*.16;pose.tail-=tap*.045;}
  if(kind==='land'){pose.head+=tap*Math.sin(r*7)*.055;pose.arm-=tap*.12;pose.hop+=tap*3;}
  if(kind==='tap'&&variant===1){pose.head+=tap*.06;pose.arm+=tap*.2;pose.hop+=tap*4;pose.tail-=tap*.08;}
  if(kind==='tap'&&variant===2){pose.head-=tap*.06;pose.arm-=tap*.15;pose.hop-=tap*4;pose.tail+=tap*.1;}
 }
 return pose;
}
function point(x,y,p){
 let dx=0,dy=0;
 function turn(cx,cy,angle,weight){const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;}
 const head=(1-smooth(226,251,y))*smooth(y<200?52:85,y<200?72:114,x);
 turn(141,240,p.head,head);
 turn(119,252,p.arm,(1-smooth(90,123,x))*smooth(195,214,y)*(1-smooth(259,282,y)));
 turn(197,333,p.tail,smooth(192,231,x)*smooth(217,241,y)*(1-smooth(359,382,y)));
 // A hop translates the whole drawing, including feet; it never stretches legs.
 return {x:x+dx,y:y+dy+p.hop};
}
function meshRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 canvas.dataset.renderer=gl?'mesh':'canvas';
 if(!gl){const ctx=canvas.getContext('2d');return (texture,p)=>{ctx.clearRect(0,0,350,410);ctx.save();ctx.translate(175,390+p.hop);ctx.rotate(p.head*.4);ctx.drawImage(texture,-175,-390);ctx.restore();};}
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 position;attribute vec2 uv;varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position/vec2(350.,410.)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D image;varying vec2 tex;void main(){gl_FragColor=texture2D(image,tex);}'));gl.linkProgram(program);gl.useProgram(program);
 const coords=[];for(let y=0;y<410;y+=22)for(let x=0;x<350;x+=22){const w=Math.min(22,350-x),h=Math.min(22,410-y);coords.push([x,y],[x+w,y],[x,y+h],[x+w,y+h],[x,y+h],[x+w,y]);}
 const vertices=new Float32Array(coords.length*4);coords.forEach(([x,y],i)=>{vertices[i*4+2]=x/350;vertices[i*4+3]=y/410;});
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
 for(const [name,offset]of [['position',0],['uv',8]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.clearColor(0,0,0,0);gl.viewport(0,0,350,410);
 // One textured draw shares the mesh edges; separate clipped triangles leave hairline seams.
 const render=(texture,p)=>{coords.forEach(([x,y],i)=>{const d=point(x,y,p);vertices[i*4]=d.x;vertices[i*4+1]=d.y;});gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,coords.length);};
 render.dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();return render;
}
function eyelid(ctx,x,y,rx,ry,angle,close,rgb){
 if(close<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.clip();
 const grad=ctx.createLinearGradient(0,-ry,0,ry);grad.addColorStop(0,`rgb(${rgb.map(v=>Math.min(255,v*1.3)).join(',')})`);grad.addColorStop(1,`rgb(${rgb.map(v=>v*.8).join(',')})`);ctx.fillStyle=grad;const lidY=-ry+(ry*2+4)*close;ctx.beginPath();ctx.moveTo(-rx-2,-ry-2);ctx.lineTo(rx+2,-ry-2);ctx.lineTo(rx+2,lidY);ctx.quadraticCurveTo(0,lidY+ry*.25,-rx-2,lidY);ctx.closePath();ctx.fill();
 if(close>.45){const lineY=Math.min(ry*.1,lidY);ctx.strokeStyle='#513215';ctx.lineWidth=2.3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-rx*.8,lineY);ctx.quadraticCurveTo(0,lineY+ry*.3,rx*.8,lineY);ctx.stroke();}ctx.restore();
}
export const MAYHEM_CHAMELEON_FADE_MS=650;
const hexRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
// The chameleon remembers the colour it is wearing, so a repaint on a new canvas carries on from it and a new colour fades in over the old one.
export function createMayhemChameleon(){
 let generation=0,raf=0,reactionAt=-Infinity,reactionKind='tap',reactionVariant=0,scene='idle',reactionKey=null,release=null,from=null,to=[hexRgb('#9fc959')],fadeAt=-Infinity;
 const stop=()=>{generation++;cancelAnimationFrame(raf);release?.();release=null;};
 const pair=list=>[list[0],list[1]||list[0]];
 const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 const palette=at=>{const k=Math.max(0,Math.min(1,(at-fadeAt)/MAYHEM_CHAMELEON_FADE_MS)),e=k*k*(3-2*k),a=pair(from||to),b=pair(to);return {k,rgbs:[mix(a[0],b[0],e),mix(a[1],b[1],e)]};};
 async function paint(canvas,colors,reduced,active=()=>true){
  stop();const token=generation,base=await baseArt();if(!base||token!==generation||!canvas.isConnected)return;
  if(colors){const next=colors.map(hexRgb);if(JSON.stringify(next)!==JSON.stringify(to)){from=reduced?null:palette(performance.now()).rgbs;to=next;fadeAt=performance.now();}}
  const pixels=new Uint8ClampedArray(base.data.data);
  const recolor=rgbs=>{for(const i of base.indices){const rgb=rgbs[(Math.floor((i/4%350)/21)+Math.floor(i/4/350/21))%2?1:0],light=(base.data.data[i]+base.data.data[i+1]+base.data.data[i+2])/420;for(let c=0;c<3;c++)pixels[i+c]=Math.min(255,rgb[c]*light);}};
  const texture=document.createElement('canvas');texture.width=350;texture.height=410;const tx=texture.getContext('2d'),frame=new ImageData(pixels,350,410),render=meshRenderer(canvas);let last=-Infinity,settled=false;
  release=render.dispose;
  function draw(at){
   if(token!==generation||!canvas.isConnected)return;
   if(at-last<1000/24){raf=requestAnimationFrame(draw);return;}last=at;
   canvas.dataset.rigVariant=String(reactionVariant);canvas.dataset.reactionKind=reactionKind;
   const on=active(),p=reduced||!on?{head:0,arm:0,tail:0,hop:0,blink:0,wink:0}:mayhemChameleonPose(at/1000,(at-reactionAt)/1000,reactionKind,scene,reactionVariant),pal=palette(performance.now());
   if(!settled){recolor(pal.rgbs);settled=pal.k>=1||reduced;}
   tx.putImageData(frame,0,0);eyelid(tx,96,146,19,25,.36,p.blink,pal.rgbs[0]);eyelid(tx,169,162,30,29,.2,Math.max(p.blink,p.wink),pal.rgbs[0]);render(texture,p);
   if(!reduced&&(on||!settled))raf=requestAnimationFrame(draw);
  }
  draw(performance.now());
 }
 paint.react=(kind='tap',key=null)=>{if(key&&reactionKey===key)return;if(key)reactionKey=key;reactionKind=kind;reactionVariant=chooseRigReaction('chameleon',kind,key||'');reactionAt=performance.now();};
 paint.scene=value=>{scene=value;};paint.stop=stop;return paint;
}
