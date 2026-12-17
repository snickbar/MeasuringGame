import {WB_DRAWN_POSES,wbDrawnImage,wbTransitionFrames,wbStaticFrame} from './wb-drawings.mjs';
export * from './wb-drawings.mjs';

const N=352;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x));
function beat(t,start,up,hold,down){
  return ease((t-start)/up)-ease((t-start-up-hold)/down);
}
function arc(t,start,length,strength){
  return strength*beat(t,start,length*.44,0,length*.56);
}
function rotate(ctx,x,y,degrees){
  ctx.translate(x,y);
  ctx.rotate(degrees*Math.PI/180);
  ctx.translate(-x,-y);
}
function layer(ctx,path,render){
  ctx.save();
  ctx.clip(new Path2D(path));
  render();
  ctx.restore();
}

// Extract the silhouette of the visible ear at its hinge. The fixed cheek
// is painted over the root again after the flick.
const geometry={
  elephant:{
    ear:'M26 58 H130 V120 Q123 142 151 159 Q140 182 115 190 H27Z',
    cut:'M25 51 H125 L127 119 Q124 142 148 162 Q138 182 117 189 H25Z',
    hinge:[110,164],
    eyes:'M151 90 Q177 81 192 95 L190 126 H151Z',
    farEye:'M199 84 Q217 77 225 107 L204 107Z'
  },
  mouse:{
    ear:'M215 142 Q229 176 209 202 L214 232 H294 V134Z',
    cut:'M224 141 Q233 174 216 209 L221 235 H294 V133Z',
    hinge:[215,209],
    eyes:'M165 162 Q178 140 191 144 L205 157 L201 189 L165 179Z',
    farEye:'M143 156 Q153 136 169 141 L161 166Z'
  }
};
const foot='M103 308 L128 310 L149 315 L166 317 L178 337 V347 H103Z';
const heelCut='M103 312 L128 312 L144 318 L180 319 L177 339 V349 H103Z';
const face='M144 152 L169 134 L198 133 L216 158 L215 198 L187 203 L135 198 L133 170Z';
const inverse=path=>new Path2D('M0 0H352V352H0Z '+path);
function actor(el,animal,atlas){
  const isMouse=animal==='mouse';
  const g=geometry[animal];
  const canvas=el.ownerDocument.createElement('canvas');
  canvas.style.cssText='display:block;width:100%;height:100%';
  canvas.width=canvas.height=N;
  el.style.backgroundImage='none';
  el.append(canvas);
  const ctx=canvas.getContext('2d');
  const draw=f=>ctx.drawImage(atlas,N*f,0,N,N,0,0,N,N);
  let last;
  function render({frame,tilt=0,ear=0,tap=0,blink=false,think=false}){
    if(last&&last.frame===frame&&last.tilt===tilt&&last.ear===ear&&last.tap===tap&&last.blink===blink&&last.think===think)return;
    last={frame,tilt,ear,tap,blink,think};
    const exposure=String(blink&&frame===0?31:frame);
    if(el.dataset.wbFrame!==exposure)el.dataset.wbFrame=exposure;
    ctx.clearRect(0,0,N,N);
    if(!ear&&!tap&&!tilt&&!think&&!blink){draw(frame);return;}
    // The gesture pivots at the ankles. Never stretch or resize a drawing.
    ctx.save();
    if(tilt)rotate(ctx,175,334,tilt);
    if(ear){

      ctx.save();
      rotate(ctx,...g.hinge,ear);
      layer(ctx,g.ear,()=>draw(frame));
      ctx.restore();
    }
    if(tap){
      ctx.save();
      rotate(ctx,165,320,tap);
      layer(ctx,foot,()=>draw(frame));
      ctx.restore();
    }
    ctx.save();
    if(ear)ctx.clip(inverse(g.cut),'evenodd');
    if(tap)ctx.clip(inverse(heelCut),'evenodd');
    draw(frame);
    ctx.restore();
    if(think&&[5,25,26].includes(frame))layer(ctx,face,()=>draw(0));
    if(blink&&frame!==4&&(isMouse||frame!==3)){
      if(isMouse&&frame===5&&!think){
        layer(ctx,'M143 157 L158 134 H185 L204 158 L200 191 L167 181Z',()=>draw(31));
      }else{
        layer(ctx,g.eyes,()=>draw(31));
        layer(ctx,g.farEye,()=>draw(31));
      }
    }
    ctx.restore();
  }
  return render;
}

// Each movement uses the original full-body drawings to approach and leave
// the pose. Stop a gesture at any exposure and walk back from that drawing.
function poseTrack(from,target,ms=72){
  return wbTransitionFrames(from,target).map((frame,i)=>[i*ms,frame]);
}
function at(track,t,initial){
  return track.findLast(([start])=>t>=start)?.[1]??initial;
}
const elephantCurl=[[0,15],[75,16],[155,17],[237,18],[330,3],[955,18],[1060,17],[1155,16],[1235,15],[1320,0]];
const mouseThink=[[0,7],[75,8],[160,25],[255,26],[360,5],[1120,26],[1220,25],[1310,8],[1400,7],[1490,0]];
const gestures={
  elephant:['proud','focused','waiting','breath'],
  mouse:['think','waiting','focused','proud']
};
function gesture(animal,base,index){
  const mouse=animal==='mouse';
  if(base==='nervous')return (mouse?['breath','nervous','focused']:['nervous','breath','focused'])[index%3];
  if(base==='focused')return (mouse?['focused','think','waiting']:['focused','waiting','proud'])[index%3];
  if(base==='proud')return (mouse?['think','focused','proud']:['proud','focused','breath'])[index%3];
  const menu=gestures[animal].filter(p=>p!==base);
  return menu[index%menu.length];
}
function sequence(animal,base,index){
  const target=gesture(animal,base,index);
  const start=wbStaticFrame(base);
  if(target===base&&['focused','nervous','proud'].includes(base)){
    return {target,track:[],enter:0,leave:1480};
  }
  const out=poseTrack(start,'');
  const enter=out.length?out.length*72+140:0;
  const route=target==='think'?mouseThink:animal==='elephant'&&target==='proud'?elephantCurl:null;
  const moves=route||poseTrack(0,target,78);
  const exit=route?moves.at(-1)[0]+80:1450;
  const back=route?[]:poseTrack(wbStaticFrame(target),'',78);
  const leave=enter+exit+back.length*78;
  const track=[...out,...moves.map(([t,f])=>[t+enter,f]),...back.map(([t,f])=>[t+enter+exit,f])];
  if(start)track.push(...poseTrack(0,base,78).map(([t,f])=>[t+leave+130,f]));
  return {target,track,enter,leave};
}

export function choiceTimeline(animal,render){
  const mouse=animal==='mouse';
  let resting=0,frame=0,base='',entered=0,bridge=[],motionStart=0;
  let index=-1,action,gestureStart,selection=false;
  let gestureState={},carry={},returning=false;
  function setPose(pose,now,picked){
    base=pose;
    resting=['breath','relaxed'].includes(pose)?wbStaticFrame(pose):0;
    selection=picked;
    entered=now;
    carry=gestureState;
    returning=!!carry.think;
    const settle=(carry.tilt||carry.ear||carry.tap)?110:0;
    if(returning){
      const home={5:[26,25,8,7,0],26:[25,8,7,0],25:[8,7,0],8:[7,0],7:[0]}[frame]||[];
      bridge=[...home,...wbTransitionFrames(0,base)].map((f,i)=>[settle+i*67,f,i<home.length]);
    }else bridge=poseTrack(frame,base,67).map(([t,f])=>[t+settle,f,false]);
    motionStart=now+settle+bridge.length*67;
    index=-1;
    gestureStart=motionStart+(mouse?1370:580);
  }
  function update(now){
    const elapsed=now-motionStart;
    if(elapsed<0){
      const entry=bridge.findLast(([t])=>t<=now-entered);
      const k=1-ease((now-entered)/110);
      if(entry)frame=entry[1];
      gestureState=entry?{frame,think:entry[2]}:{frame,tilt:(carry.tilt||0)*k,ear:(carry.ear||0)*k,tap:(carry.tap||0)*k,think:returning};
      render(gestureState);
      return;
    }
    // A breath is a gesture, not an instruction to stand with eyes shut.
    if(resting&&now>=gestureStart){
      base='';
      bridge=poseTrack(resting,base,75);
      resting=0;
      entered=now;
      motionStart=now+bridge.length*75;
      gestureStart=motionStart+(mouse?650:540);
      carry={};returning=false;
      return update(now);
    }
    const period=mouse?4450:4830;
    const firstHold=base&&gesture(animal,base,0)===base;
    const firstLength=firstHold?(mouse?1910:1680):period;
    const delta=now-gestureStart;
    const cycle=delta<0?-1:delta<firstLength?0:1+Math.floor((delta-firstLength)/period);
    if(cycle!==index){
      index=cycle;
      action=sequence(animal,base,index);
    }
    const t=index<1?delta:delta-firstLength-(index-1)*period;
    const home=wbStaticFrame(base);
    frame=index<0?home:at(action.track,t,home);
    const local=index<0?-1:t-action.enter;
    const think=index>=0&&action.target==='think'&&local>=0&&local<1490;
    const rest=frame<=6||think;
    const state=think?0:frame;

    const earTime=elapsed%(mouse?3100:3730);
    const flick=mouse?arc(earTime,330,315,-13)+arc(earTime,605,225,-7):arc(earTime,50,515,8)+arc(earTime,595,420,5);
    // Fade the small joints to their registered positions at each drawing change.
    let weight=1;
    if(index>=0){
      if(firstHold&&index===0)weight=ease((firstLength-t)/130);
      const a=action.track.findLast(([time])=>time<=t);
      const b=action.track.find(([time])=>time>t);
      if(a)weight*=ease((t-a[0])/125);
      if(b)weight*=ease((b[0]-t)/125);
    }else if(base!==gesture(animal,base,0))weight=ease((gestureStart-now)/130);
    let ear=rest?flick*weight:0;
    let tilt=0,tap=0;
    if(mouse){
      if(think)tilt=beat(local,255,360,285,355)*-2.6;
      if(rest&&!think){
        const tapTime=elapsed%3860;
        tap=arc(tapTime,selection?700:3020,310,11)+arc(tapTime,selection?1050:3370,255,9);
      }
    }else if(rest&&state===3){
      tilt=arc(local,340,550,-2.15);
    }
    if(index>=0&&action.target==='focused'&&state===4){
      tilt=arc(local,390,840,mouse?-2.6:2.4);
    }
    const lidTime=elapsed%(mouse?3380:2930);
    const blink=(frame<=6)&&state!==2&&state!==6&&(
      (lidTime>=(mouse?880:355)&&lidTime<(mouse?1010:480))||
      (think&&local>=750&&local<865)||
      (state===5&&local>690&&local<820)
    );
    gestureState={frame,tilt,ear,tap:tap*weight,blink,think};
    render(gestureState);
  }
  function hold(pose){
    base=pose;
    frame=wbStaticFrame(base);
    gestureState={frame};
    render(gestureState);
  }
  return {setPose,update,hold,get frame(){return frame}};
}

// Use one clock for a character's drawings, blinks and small joint movements.
// Stop it entirely while off screen, in the background or in reduced motion.
export function createWbPoseMotion({
  el,animal,screen,image=wbDrawnImage(animal),waiting=()=>true,reduced=()=>false,
  paint,request=requestAnimationFrame,cancel=cancelAnimationFrame,clock=()=>performance.now()
}){
  const doc=el.ownerDocument;
  let target='',timeline,handle=null,dead=false,active=false;
  const group=el.closest?.('#wb-mascots');
  const visible=()=>screen.classList.contains('active')&&!group?.hidden&&!doc.hidden&&!reduced();
  function tick(){
    handle=null;
    if(!el.isConnected)return destroy();
    if(!visible())return sync();
    timeline.update(clock());
    handle=request(tick);
  }
  function pose(next){
    if(dead)return;
    target=WB_DRAWN_POSES.includes(next)?next:'';
    el.parentElement.dataset.art=target;
    if(!timeline)return;
    if(!visible()){
      timeline.hold(target);
      return;
    }
    active=true;
    timeline.setPose(target,clock(),!waiting());
    if(handle===null)tick();
  }
  function sync(){
    if(dead)return;
    if(!el.isConnected)return destroy();
    if(!timeline)return;
    const on=visible();
    if(on===active)return;
    active=on;
    if(on)pose(target);
    else{
      if(handle!==null)cancel(handle);
      handle=null;
      if(screen.classList.contains('active')&&!doc.hidden)timeline.hold(target);
    }
  }
  function destroy(){
    if(dead)return;
    dead=true;
    if(handle!==null)cancel(handle);
    observer.disconnect();
    doc.removeEventListener('visibilitychange',sync);
  }
  const observer=new MutationObserver(sync);
  observer.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-motion']});
  doc.addEventListener('visibilitychange',sync);
  image.decode().then(()=>{
    if(dead||!el.isConnected)return destroy();
    timeline=choiceTimeline(animal,paint||actor(el,animal,image));
    if(visible())sync();
    else timeline.hold(target);
  },()=>{
    if(dead)return;
    el.style.backgroundImage=`url('icons/mascot-${animal}-body.webp')`;
    el.style.backgroundSize='contain';
    el.style.backgroundRepeat='no-repeat';
    el.style.backgroundPosition='center bottom';
    destroy();
  });
  return {pose,destroy,get frame(){return timeline?.frame??0}};
}
