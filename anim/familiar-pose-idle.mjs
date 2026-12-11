import {mascotNoise} from './mascot-natural-timing.mjs';
import {bluffExtraIdle,bluffExtraFrame} from './bluff-reactions.mjs';
import {monthlyExtraIdle,monthlyExtraFrame} from './monthly-reactions.mjs';
import {extraMascotIdle,extraMascotFrame} from './extra-mascot-reactions.mjs';

const poses={rooster:[8,9,10],cats:[9,10,11],dogs:[9,10,11],hlbird:[1,2,3,4,5,6],hlshark:[1,2,3,4,5,6],pig:[0,1,2,5,25],teamworlds:[0,1,2,3,4,5,6],bluffrefined:[0,1,2,3],monthlyrefined:[0,1,3,4,6,7]};
export const hasFamiliarIdle=(id,frame)=>!!extraMascotIdle(id,frame)||!!(id==='bluffrefined'?bluffExtraIdle(frame):id==='monthlyrefined'?monthlyExtraIdle(frame):false)||(poses[id]?.includes(frame)??false);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

// Rotations only: no pose fitting, scaling, body bob or moving planted feet.
export function familiarIdleMotion(id,frame,age,key=''){
 const t=Math.max(0,age)/1000,ramp=smooth(0,.85,t),seed=n=>mascotNoise(id+frame+key+n);
 const breath=Math.sin(t*Math.PI*2/(3.7+seed('breath')*1.8)),period=6.8+seed('sigh')*2.2;
 const beat=(t+period-2.4-seed('first')*1.1)%period;
 const sigh=beat<1.7?Math.sin(beat/1.7*Math.PI)**2:0;
 const blinkPeriod=3.7+seed('blink')*2,bt=(t+blinkPeriod-1.4-seed('blink-first')*.8)%blinkPeriod;
 const blink=bt<.09?smooth(0,.09,bt):bt<.14?1:bt<.27?1-smooth(.14,.27,bt):0;
 if(id==='worlds')return{head:ramp*(breath*.016+sigh*.018),friend:0,tail:0,blink:ramp*blink};
 if(id==='monthlyrefined')return{head:ramp*(breath*.014+sigh*([4,6].includes(frame)?.022:.014)),tail:ramp*Math.sin(t*1.2+seed('tail'))*.018,blink:ramp*blink};
 if(id==='bluffrefined')return{head:ramp*(breath*.032+sigh*(frame===3?.028:.045)),friend:ramp*Math.sin(t*1.9+seed('ears'))*.05,tail:ramp*Math.sin(t*1.15+seed('tail'))*.06,blink:ramp*blink};
 if(id==='teamworlds'){
  const otherPeriod=4.3+seed('friend-blink')*1.7,otherTime=(t+otherPeriod-2.2-seed('friend-first')*.7)%otherPeriod,otherBlink=otherTime<.09?smooth(0,.09,otherTime):otherTime<.14?1:otherTime<.28?1-smooth(.14,.28,otherTime):0;
  return{head:ramp*(breath*.015+sigh*.012),friend:ramp*(Math.sin(t*Math.PI*2/(4.6+seed('friend'))+.7)*.013-sigh*.008),tail:ramp*Math.sin(t*1.3+seed('tail'))*.025,otherTail:ramp*Math.sin(t*1.05+seed('other-tail'))*.025,blink:ramp*blink,friendBlink:ramp*otherBlink,...(frame===0?{float:ramp*Math.sin(t*Math.PI*2/(4.1+seed('float')))*1.4,friendFloat:ramp*Math.sin(t*Math.PI*2/(5.1+seed('friend-float'))+.8)*1.6}:{})};
 }
 if(id==='hlbird')return {head:ramp*(breath*.018+sigh*.022),friend:ramp*Math.sin(t*Math.PI*2/(2.9+seed('wing')))*.044,tail:ramp*Math.sin(t*1.5+seed('tail'))*.03,blink:ramp*blink,float:0};
 if(id==='hlshark')return {head:0,friend:ramp*Math.sin(t*Math.PI*2/(4.1+seed('fin')))*.04,tail:ramp*Math.sin(t*Math.PI*2/(4.7+seed('tail')))*.055,blink:ramp*blink,float:ramp*Math.sin(t*Math.PI*2/(5.2+seed('float')))*1.2};
 if(id==='pig'){
  const earBeat=(t+(seed('ear')*2))%(4.9+seed('ear-period')*1.5),ear=earBeat<.75?Math.sin(earBeat/.75*Math.PI)**2*Math.sin(earBeat*11)*.06:0;
  return {head:ramp*(breath*.012+sigh*(frame===5?.025:.014)),friend:ramp*ear,tail:ramp*Math.sin(t*1.5+seed('tail'))*.035,blink:ramp*blink,hoof:frame===25?ramp*Math.sin(t*1.1)*.028:0};
 }
 return {head:ramp*(breath*.019+sigh*.035),friend:ramp*(Math.sin(t*Math.PI*2/(4.6+seed('friend'))+.7)*.016+sigh*.023),tail:ramp*Math.sin(t*1.2+seed('tail'))*.025,blink:ramp*blink};
}

// These anchors are in the original 256 px cell. Each head stays rigid above
// its neck; only the neck connection blends. Feather / feet never move.
const joints={
 rooster:{8:[[174,144,118,154,0,0,0],[79,149,102,188,0,0,2]],9:[[173,146,119,156,0,0,0],[78,147,99,187,0,0,2]],10:[[174,145,116,155,0,0,0],[79,149,104,189,0,0,2]]},
 cats:{9:[[92,181,157,183,118,138,0],[178,181,157,183,118,138,1]],10:[[72,144,122,147,115,137,0],[176,145,123,148,115,137,1]],11:[[92,186,159,187,113,136,0],[172,139,118,143,113,136,1]]},
 dogs:{9:[[72,177,152,180,118,138,0],[179,181,154,184,118,138,1]],10:[[76,143,119,147,114,137,0],[184,157,134,160,114,137,1]],11:[[78,147,125,151,113,136,0],[145,183,160,187,113,136,1]]}
};
export function familiarIdlePoint(id,frame,x,y,p){
 let dx=0,dy=0;
 if(id==='worlds'){
  // Confine motion to the fox's face. Balloon, ropes, rim and basket remain rigid.
  const weight=smooth(108,116,x)*(1-smooth(140,148,x))*smooth(149,157,y)*(1-smooth(177,185,y)),a=p.head*weight,c=Math.cos(a),s=Math.sin(a),xx=x-126,yy=y-190;
  return{x:126+xx*c-yy*s,y:190+xx*s+yy*c};
 }
 if(id==='monthlyrefined'){
  const turn=(cx,cy,angle,weight)=>{const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;};
  const sad=frame===4||frame===6,top=sad?147:frame===7?124:116,bottom=sad?164:frame===7?140:132;
  turn(174,bottom,p.head,smooth(110,132,x)*(1-smooth(top,bottom,y)));
  turn(106,207,p.tail,(1-smooth(96,114,x))*(1-smooth(182,207,y))); // Tail hinges behind the hip; legs below remain fixed.
  return{x:x+dx,y:y+dy};
 }
 if(id==='bluffrefined'){
  const turn=(cx,cy,angle,weight)=>{const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;};
  turn(120,124,p.head,1-smooth(114,126,y));
  turn(73,65,p.friend,(1-smooth(76,91,x))*(1-smooth(66,81,y)));
  turn(164,65,-p.friend*.8,smooth(153,167,x)*(1-smooth(185,194,x))*(1-smooth(66,81,y)));
  turn(190,205,p.tail,smooth(204,216,x)*smooth(165,180,y)*(1-smooth(220,234,y)));
  return{x:x+dx,y:y+dy};
 }
 if(id==='teamworlds'){
  const turn=(cx,cy,angle,weight)=>{const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;};
  turn(75,147,p.head,(1-smooth(126,130,x))*(1-smooth(139,157,y)));
  turn(178,147,p.friend,smooth(126,130,x)*(1-smooth(139,157,y)));
  turn(53,178,p.tail,(1-smooth(48,65,x))*smooth(152,168,y)*(1-smooth(199,213,y)));
  turn(205,178,p.otherTail,smooth(201,217,x)*smooth(152,168,y)*(1-smooth(199,213,y)));
  if(frame===0){const right=smooth(126,130,x);dy+=p.float*(1-right)+p.friendFloat*right;}
  return{x:x+dx,y:y+dy};
 }
 if(id==='pig'){
  const turn=(cx,cy,angle,weight)=>{const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;};
  turn(132,169,p.head,1-smooth(frame===5?174:169,frame===5?202:195,y));
  turn(102,112,p.friend,(1-smooth(89,107,x))*smooth(78,91,y)*(1-smooth(110,127,y)));
  turn(171,111,-p.friend*.8,smooth(165,180,x)*(1-smooth(193,203,x))*smooth(79,92,y)*(1-smooth(111,127,y)));
  turn(187,170,p.tail,smooth(184,198,x)*smooth(141,157,y)*(1-smooth(186,204,y)));
  if(frame===25)turn(103,184,p.hoof,(1-smooth(89,109,x))*smooth(165,179,y)*(1-smooth(198,212,y)));
  return {x:x+dx,y:y+dy};
 }
 if(id==='hlbird'||id==='hlshark'){
  const turn=(cx,cy,angle,weight)=>{const a=angle*weight,c=Math.cos(a),s=Math.sin(a),xx=x-cx,yy=y-cy;dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;};
  if(id==='hlbird'){
   turn(156,145,p.head,smooth(110,132,x)*(1-smooth(128,154,y)));
   turn(114,150,p.friend,(1-smooth(108,132,x))*(1-smooth(182,204,y)));
   turn(188,151,-p.friend*.75,smooth(184,207,x)*smooth(130,149,y)*(1-smooth(184,204,y)));
   turn(89,174,p.tail,(1-smooth(84,108,x))*smooth(151,173,y)*(1-smooth(181,204,y)));
  }else{
   turn(88,154,p.tail,1-smooth(72,106,x));
   turn(135,175,p.friend,smooth(96,113,x)*(1-smooth(153,174,x))*smooth(164,181,y)*(1-smooth(208,225,y)));
   dy+=p.float;
  }
  return {x:x+dx,y:y+dy};
 }
 for(const [cx,cy,top,bottom,left,right,kind]of joints[id]?.[frame]||[]){
  let weight=1-smooth(top,bottom,y);
  if(id==='rooster')weight*=kind===2?1-smooth(105,128,x):smooth(118,144,x);
  else weight*=kind===0?1-smooth(left,right,x):smooth(left,right,x);
  const angle=(kind===2?p.tail:kind===1?p.friend:p.head)*weight,c=Math.cos(angle),s=Math.sin(angle),xx=x-cx,yy=y-cy;
  dx+=xx*c-yy*s-xx;dy+=xx*s+yy*c-yy;
 }
 return {x:x+dx,y:y+dy};
}

const images=new Map();
function load(src){if(!images.has(src))images.set(src,(async()=>{const im=new Image();im.src=src;await im.decode();return im;})().catch(error=>{images.delete(src);throw error;}));return images.get(src);}
function cell(doc,image,frame){const c=doc.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(image,frame*256,0,256,256,0,0,256,256);return c;}

function renderer(canvas,base,eyes,id,frame){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl){
  const ctx=canvas.getContext('2d'),a=base.getContext('2d').getImageData(0,0,256,256),b=eyes.getContext('2d').getImageData(0,0,256,256),out=ctx.createImageData(256,256);
  // Low-cost inverse warp on a shared grid also animates devices without WebGL.
  return {draw:p=>{
   const grid=new Float32Array(33*33*2);let vertex=0;for(let y=0;y<=256;y+=8)for(let x=0;x<=256;x+=8){const d=familiarIdlePoint(id,frame,x,y,p);grid[vertex++]=d.x-x;grid[vertex++]=d.y-y;}
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const gx=x>>3,gy=y>>3,fx=(x%8)/8,fy=(y%8)/8,n=(gy*33+gx)*2,w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
    const sx=x-grid[n]*w0-grid[n+2]*w1-grid[n+66]*w2-grid[n+68]*w3,sy=y-grid[n+1]*w0-grid[n+3]*w1-grid[n+67]*w2-grid[n+69]*w3,ix=Math.floor(sx),iy=Math.floor(sy),tx=sx-ix,ty=sy-iy,k=(y*256+x)*4;
    let alpha=0,red=0,green=0,blue=0;const blend=id==='teamworlds'?p.blink+(p.friendBlink-p.blink)*smooth(124,132,sx):p.blink;
    for(let i=0;i<4;i++){const xx=ix+(i&1),yy=iy+(i>>1);if(xx<0||yy<0||xx>255||yy>255)continue;const weight=(i&1?tx:1-tx)*(i&2?ty:1-ty),z=(yy*256+xx)*4,aa=(a.data[z+3]+(b.data[z+3]-a.data[z+3])*blend)*weight;alpha+=aa;red+=(a.data[z]+(b.data[z]-a.data[z])*blend)*aa;green+=(a.data[z+1]+(b.data[z+1]-a.data[z+1])*blend)*aa;blue+=(a.data[z+2]+(b.data[z+2]-a.data[z+2])*blend)*aa;}
    out.data[k+3]=alpha;out.data[k]=alpha?red/alpha:0;out.data[k+1]=alpha?green/alpha:0;out.data[k+2]=alpha?blue/alpha:0;
   }
   ctx.putImageData(out,0,0);
  },destroy(){}};
 }
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Idle shader');return s;};
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 pos;attribute vec2 uv;varying vec2 tex;void main(){tex=uv;gl_Position=vec4(pos/256.*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D base;uniform sampler2D eyes;uniform float blink;uniform float blinkRight;uniform float split;varying vec2 tex;void main(){float amount=mix(blink,mix(blink,blinkRight,smoothstep(.484375,.515625,tex.x)),split);vec4 rest=texture2D(base,tex);gl_FragColor=rest+(texture2D(eyes,tex)-rest)*amount;}'));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Idle shader link');gl.useProgram(program);
 const coords=[];for(let y=0;y<256;y+=8)for(let x=0;x<256;x+=8)coords.push([x,y],[x+8,y],[x,y+8],[x+8,y+8],[x,y+8],[x+8,y]);
 const vertices=new Float32Array(coords.length*4);coords.forEach(([x,y],i)=>{vertices[i*4+2]=x/256;vertices[i*4+3]=y/256;});
 const grid=new Float32Array(33*33*2),indices=coords.map(([x,y])=>((y/8)*33+x/8)*2);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
 for(const [name,offset]of [['pos',0],['uv',8]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
 const textures=[base,eyes].map((source,i)=>{const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.uniform1i(gl.getUniformLocation(program,i?'eyes':'base'),i);return tex;});
 const blink=gl.getUniformLocation(program,'blink'),blinkRight=gl.getUniformLocation(program,'blinkRight');gl.uniform1f(gl.getUniformLocation(program,'split'),id==='teamworlds'?1:0);gl.clearColor(0,0,0,0);gl.viewport(0,0,256,256);
 return {draw:p=>{let k=0;for(let y=0;y<=256;y+=8)for(let x=0;x<=256;x+=8){const d=familiarIdlePoint(id,frame,x,y,p);grid[k++]=d.x;grid[k++]=d.y;}indices.forEach((source,i)=>{vertices[i*4]=grid[source];vertices[i*4+1]=grid[source+1];});gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);gl.uniform1f(blink,p.blink);gl.uniform1f(blinkRight,p.friendBlink??p.blink);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,coords.length);},destroy(){textures.forEach(tex=>gl.deleteTexture(tex));gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}

export function createFamiliarIdle(el,id,frame,key,src){
 const doc=el.ownerDocument,canvas=doc.createElement('canvas');canvas.width=canvas.height=256;canvas.className='mp-pose-idle';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
 const background=el.style.backgroundImage;let dead=false,draw=null,age=0;
 const bank=name=>new URL(`../icons/mascot-poses/${name}.webp`,import.meta.url).href,monthly=id==='monthlyrefined',happy=monthly&&(frame===1||frame===3);
 const extra=extraMascotIdle(id,frame)||(id==='bluffrefined'?bluffExtraIdle(frame):monthly?monthlyExtraIdle(frame):null),frameArt=f=>extraMascotFrame(id,f)||(monthly?monthlyExtraFrame(f):id==='bluffrefined'?bluffExtraFrame(f):null),extraArt=extra&&frameArt(frame),eyeArt=extra&&frameArt(extra.blink);
 const baseSrc=extraArt?extraArt.src:happy?bank('monthlyrefined-eyes-v9'):src,baseFrame=extraArt?extraArt.frame:happy?(frame===1?0:1):frame;
 const eyeSrc=eyeArt?eyeArt.src:monthly?([4,6].includes(frame)?bank('monthly-grounded-eyes-v24'):happy?src:bank(frame===0?'monthlyrefined-idle-eyes-v16':'monthlyrefined-eyes-v9')):id==='bluffrefined'?bank(`bluffrefined-${frame===0?'idle-eyes-v15':'eyes-v9'}`):bank(`${id}-idle-eyes-${id==='teamworlds'?(frame===0?'v17':'v14'):id==='pig'?'v13':id==='hlbird'||id==='hlshark'?'v12':'v11'}`);
 const eyeFrame=eyeArt?eyeArt.frame:monthly?([4,6].includes(frame)?(frame===4?0:1):happy?frame:frame===0?0:3):id==='bluffrefined'||id==='teamworlds'?Math.max(0,frame-1):poses[id].indexOf(frame);
 Promise.all([load(baseSrc),load(eyeSrc).catch(()=>null)]).then(([image,eye])=>{
  if(dead||!el.isConnected)return;
  const base=cell(doc,image,baseFrame),blink=eye?cell(doc,eye,eyeFrame):base;
  if((extra||monthly)&&eye){
   // WebP can decode repeated torso pixels a shade apart. Reuse the decoded
   // endpoint everywhere outside the eyelids, not another compressed body.
   const rect=extra?.rect||(monthly?[120,65,110,100]:[65,68,120,64]),ctx=blink.getContext('2d'),eyes=ctx.getImageData(...rect);
   ctx.clearRect(0,0,256,256);ctx.drawImage(base,0,0);ctx.putImageData(eyes,rect[0],rect[1]);
  }
  try{draw=renderer(canvas,base,blink,id,frame);}catch{canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();return;}
  draw.draw(familiarIdleMotion(id,frame,age,key));el.style.backgroundImage='none';el.append(canvas);el.dataset.familiarIdle='true';
 }).catch(()=>{});
 return {paint(value){age=value;draw?.draw(familiarIdleMotion(id,frame,age,key));},destroy(){dead=true;draw?.destroy();canvas.remove();if(el.dataset.familiarIdle==='true')el.style.backgroundImage=background;delete el.dataset.familiarIdle;}};
}
