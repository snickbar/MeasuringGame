import {chooseRigReaction} from './rig-reaction-variety.mjs';

const CELL_WIDTH=176, CELL_HEIGHT=204, COLUMNS=6;
const GREEN='#9fc959';
export const MAYHEM_CHAMELEON_FADE_MS=650;

const idle=[[0,1260],[1,90],[12,130],[2,680],[3,100],[2,520],[12,120],[1,100],[0,550]];
const think=[[2,1200],[3,110],[2,800],[12,150],[1,170],[12,150],[2,610]];
const watch=[[2,200],[12,160],[1,150],[12,170],[2,680],[3,100],[2,480]];
const winHold=[[8,760],[9,120],[8,1420]];
const missHold=[[10,1250],[11,120],[10,1520]];
const land=[[2,80],[12,90],[4,105],[13,100],[5,140],[13,95],[4,120],[13,110],[5,170],[6,360],[7,110],[6,240],[14,105],[0,160]];
const nod=[[2,75],[4,140],[13,105],[5,230],[6,360],[7,110],[6,280],[14,130],[0,160]];
const win=[[1,90],[15,110],[8,140],[16,160],[9,180],[16,140],[8,180]];
const miss=[[1,110],[12,130],[17,150],[10,260],[11,130],[10,200]];
const actions={
  // Hold the open mouth through both halves of the tongue flick.
  snack:[[[2,100],[12,80],[4,70],[13,50],[5,510],[13,90],[6,230],[7,110],[6,430],[14,110],[0,100]]],
  tap:[
    [[1,85],[13,110],[14,95],[6,380],[7,170],[6,290],[14,120],[0,120]],
    [[1,85],[15,120],[8,220],[9,145],[8,200],[15,105],[1,110],[0,120]],
    [[1,75],[4,155],[13,95],[5,135],[6,240],[7,130],[6,230],[14,115],[0,120]],
  ],
  land:[land,nod],
  win:[win,[[1,90],[15,110],[8,290],[9,110],[8,180],[16,125],[8,150]]],
  lose:[miss,[[1,95],[12,110],[2,150],[12,110],[17,140],[10,180],[11,100],[10,150]]],
};

const length=steps=>steps.reduce((n,[,ms])=>n+ms,0);
function frameAt(steps,age){
  for(const [frame,ms] of steps){
    if(age<ms)return frame;
    age-=ms;
  }
  return steps.at(-1)[0];
}
const loop=(steps,age)=>frameAt(steps,Math.max(0,age)%length(steps));

export function mayhemChameleonFrame(scene,sceneAge,kind,age,variant=0,still=false){
  const outcome=kind==='win'?winHold:kind==='lose'?missHold:null;
  if(still)return outcome?.[0][0]??(scene==='watch'||scene==='think'?2:0);
  const action=actions[kind]?.[variant];
  if(action&&age>=0){
    const end=length(action);
    if(age<end)return frameAt(action,age);
    if(outcome)return loop(outcome,age-end);
    if(scene==='idle')return loop(idle,age-end);
  }
  return loop(scene==='watch'?watch:scene==='think'?think:idle,sceneAge);
}

const hexRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const pair=colors=>[colors[0],colors[1]||colors[0]];
const sameColors=(a,b)=>a.length===b.length&&a.every((value,i)=>value===b[i]);

let artPromise;
function loadImage(src){
  const image=new Image();
  image.src=src;
  return image.decode().then(()=>image);
}

function loadArt(){
  return artPromise||=loadImage(new URL('../icons/mayhem/chameleon-drawn.webp',import.meta.url))
    .then(sheet=>{
      const buffer=document.createElement('canvas');
      buffer.width=CELL_WIDTH;
      buffer.height=CELL_HEIGHT;
      const ctx=buffer.getContext('2d',{willReadFrequently:true});
      return Array.from({length:18},(_,i)=>{
        ctx.clearRect(0,0,CELL_WIDTH,CELL_HEIGHT);
        ctx.drawImage(sheet,i%COLUMNS*CELL_WIDTH,Math.floor(i/COLUMNS)*CELL_HEIGHT,CELL_WIDTH,CELL_HEIGHT,0,0,CELL_WIDTH,CELL_HEIGHT);
        const pixels=ctx.getImageData(0,0,CELL_WIDTH,CELL_HEIGHT);
        const skin=[];
        for(let p=0;p<pixels.data.length;p+=4){
          const [r,g,b,a]=pixels.data.subarray(p,p+4);
          if(a&&g>r*1.07&&g>b*1.07)skin.push(p);
        }
        return {pixels,skin};
      });
    }).catch(()=>null);
}

function recolor({pixels,skin},colors){
  const tint=pair(colors);
  const output=new ImageData(new Uint8ClampedArray(pixels.data),CELL_WIDTH,CELL_HEIGHT);
  for(const i of skin){
    const x=i/4%CELL_WIDTH;
    const weight=Math.min(1,Math.max(0,(x-CELL_WIDTH*.42)/(CELL_WIDTH*.18)));
    const light=(pixels.data[i]*.2+pixels.data[i+1]*.8)/212;
    for(let c=0;c<3;c++)output.data[i+c]=(tint[0][c]+(tint[1][c]-tint[0][c])*weight)*light;
  }
  return output;
}

export function createMayhemChameleon(){
  let generation=0,raf=0,scene='idle',sceneAt=0,reactionAt=-Infinity,kind,variant=0,reactionKey;
  let wanted=[GREEN],from=pair(wanted.map(hexRgb)),fadeAt=-Infinity;
  function palette(at){
    const t=Math.min(1,Math.max(0,(at-fadeAt)/MAYHEM_CHAMELEON_FADE_MS));
    const ease=t*t*(3-2*t),target=pair(wanted.map(hexRgb));
    return from.map((rgb,i)=>rgb.map((value,c)=>value+(target[i][c]-value)*ease));
  }
  function stop(){
    generation++;
    cancelAnimationFrame(raf);
  }
  function colors(next,reduced){
    if(!next?.length||sameColors(next,wanted))return;
    const at=performance.now();
    from=palette(at);
    wanted=next;
    fadeAt=reduced?-Infinity:at;
  }
  async function paint(canvas,next,reduced,active=()=>true){
    stop();
    const token=generation;
    colors(next,reduced);
    const art=await loadArt();
    if(token!==generation||!canvas.isConnected)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const still=await (art?null:loadImage(new URL('../icons/mayhem/chameleon.webp',import.meta.url)).catch(()=>null));
    if(token!==generation||!canvas.isConnected)return;
    const buffer=document.createElement('canvas');
    buffer.width=CELL_WIDTH;
    buffer.height=CELL_HEIGHT;
    const bufferCtx=buffer.getContext('2d');
    const cache=new Map();
    const scale=Math.min(canvas.width/CELL_WIDTH,canvas.height/CELL_HEIGHT);
    const width=CELL_WIDTH*scale,height=CELL_HEIGHT*scale;
    let lastFrame,lastFade=-1,cachedColor;
    canvas.dataset.renderer=art?'drawn':'still';
    function draw(at){
      if(token!==generation||!canvas.isConnected)return;
      const on=active();
      const frame=mayhemChameleonFrame(scene,at-sceneAt,kind,at-reactionAt,variant,reduced);
      const fade=reduced?0:Math.max(0,Math.ceil((fadeAt+MAYHEM_CHAMELEON_FADE_MS-at)/42));
      if(wanted!==cachedColor){cache.clear();cachedColor=wanted;}
      if(on||lastFrame===undefined){
        canvas.dataset.rigVariant=String(variant);
        canvas.dataset.reactionKind=kind||'idle';
        canvas.dataset.frame=String(frame);
        if(lastFrame!==frame||lastFade!==fade||!cache.has(frame)&&fade===0){
          ctx.clearRect(0,0,canvas.width,canvas.height);
          if(art){
            let pixels=fade===0?cache.get(frame):null;
            if(!pixels){
              pixels=wanted.length===1&&wanted[0]===GREEN&&fade===0?art[frame].pixels:recolor(art[frame],palette(fade===0?Infinity:at));
              if(fade===0)cache.set(frame,pixels);
            }
            bufferCtx.putImageData(pixels,0,0);
            ctx.drawImage(buffer,(canvas.width-width)/2,canvas.height-height,width,height);
          }else if(still){
            const size=Math.min(canvas.width,canvas.height);
            ctx.drawImage(still,(canvas.width-size)/2,canvas.height-size,size,size);
          }
          lastFrame=frame;
          lastFade=fade;
        }
      }
      if(!reduced&&art&&on)raf=requestAnimationFrame(draw);
    }
    draw(performance.now());
  }
  paint.react=(next,key)=>{
    if(key&&reactionKey===key)return;
    reactionKey=key;
    kind=next||'tap';
    reactionAt=performance.now();
    variant=kind==='snack'?0:chooseRigReaction('chameleon',kind,key||'');
  };
  paint.scene=value=>{
    if(scene===value)return;
    scene=value;
    sceneAt=performance.now();
    kind=undefined;
  };
  paint.reset=()=>{
    wanted=[GREEN];
    from=pair(wanted.map(hexRgb));
    fadeAt=-Infinity;
    kind=undefined;
    reactionKey=undefined;
    sceneAt=performance.now();
  };
  paint.stop=stop;
  paint.colors=colors;
  return paint;
}
