import {mascotNoise} from './mascot-natural-timing.mjs';

// Entries give the drawing, beat length, and rigid offset
// from the existing slot. Frames 38–42 are the broad cheer, calm smile,
// calm blink, and two acting poses. Positive x moves toward the bottle.
const acting = {
  bird: {
    win: [
      {name:'Double flutter', rest:39, encore:'flutter', beats:[[39,90],[11,70,0,1],[13,68,0,3],[42,95,1,3,4],[13,64,2,-2],[10,66,3,-6,-3],[41,85,5,-12,-7],[38,300,5,-15,-9],[41,77,4,-10,-5],[42,106,2,-1,4],[13,73,2,-4],[41,88,3,-8,-4],[38,360,2,-10,-5],[41,100,1,-5,-2],[1,110,0,-2],[39,160]]},
      {name:'Wings-up salute', rest:39, encore:'salute', beats:[[39,140],[15,88,-1,3,5],[16,72,0,2,2],[17,72,1,-1,-3],[1,125,2,-5,-7],[41,100,3,-8,-9],[38,660,4,-9,-7],[41,115,2,-6,-4],[1,105,1,-2,-1],[39,200]]},
      {name:'Glide and chirp', rest:39, encore:'chirp', beats:[[39,96],[11,70,-2,2,4],[13,76,-2,4,4],[14,99,2,4,6],[2,150,6,0,3],[42,210,10,-6,-3],[41,105,13,-9,-7],[38,500,13,-11,-9],[41,100,10,-9,-5],[12,77,7,-6,-2],[11,98,4,-3],[39,170]]},
    ],
    support: [
      {name:'Look to the shark', rest:4, beats:[[39,160],[19,82],[20,95,0,-2],[21,105,1,-3,-4],[22,125,3,-2,-7],[4,430,5,-2,-8],[35,145,5,-2,-8],[4,220,2,-1,-3],[4,120]]},
      {name:'Reassuring nod', rest:39, beats:[[39,105],[15,82],[16,77],[17,75],[18,103,1,1,3],[3,205,1,5,9],[34,145,2,5,11],[3,145,2,2,4],[39,270,1,0]]},
      {name:'One encouraging flap', rest:4, beats:[[39,100],[13,70,0,2,5],[3,215,1,4,5],[18,76,1,2,1],[16,70,2,0,-3],[2,155,3,-5,-7],[40,120,3,-2,-3],[39,220,2,0],[22,100,1,0],[4,170]]},
    ],
    lose: [
      {name:'Feathers droop', rest:5, beats:[[39,105],[23,73],[24,95,0,1],[25,125,0,2,2],[26,136,0,4,4],[5,430,0,6,8],[36,155,0,6,7],[5,220,0,4,4]], water:[[0,165],[0,195,-2,1,-9],[1,155,-1,3,-5],[3,185,0,6,6],[2,420,0,6,7],[2,220,0,4,4]]},
      {name:'Little head bow', rest:6, beats:[[39,110],[27,80],[28,99],[29,110,0,1,2],[30,113,0,3,6],[6,200,0,4,9],[37,245,1,7,14],[6,160,1,4,7],[6,260,0,3,4]], water:[[0,176],[0,147,0,2,4],[1,140,1,5,9],[3,245,1,8,14],[2,355,1,5,6],[2,250,0,3,3]]},
      {name:'Ruffle and settle', rest:5, beats:[[39,95],[15,65,-2,-1,-6],[16,64,1,1,2],[24,90,2,2,7],[25,95,-1,1,-4],[26,115,0,4,3],[36,155,0,4,5],[5,350,0,4,4],[5,190]], water:[[0,150],[1,87,-2,1,-13],[1,90,3,1,12],[1,100,-2,3,-8],[3,150,1,4,6],[2,370,0,5,5],[2,215,0,3,3]]},
    ],
    saved: [
      {name:'Relieved exhale', rest:39, beats:[[3,155],[18,100,0,-2,-3],[20,106,0,-2],[22,115,1,1],[4,170,1,3,4],[40,235,1,4,5],[39,430,1,1,1],[39,190]]},
      {name:'Second look', rest:4, beats:[[3,120],[18,95,-1,-1,-5],[3,180,-3,1,-7],[18,90,0,0],[20,95,1,-1,4],[22,130,3,-2,6],[4,240,3,-2,4],[35,145,2,-1,2],[39,180],[4,180]]},
      {name:'Steadying flap', rest:39, beats:[[3,135],[13,72,0,1],[14,76,0,3],[2,164,0,5,4],[14,78,1,3,2],[12,84,1,-1,-3],[15,85,2,-4,-5],[20,93,2,-3,-3],[40,150,1,-1],[39,360]]},
    ],
  },
  shark: {
    win: [
      {name:'Fin pump', rest:39, encore:'pump', beats:[[39,95],[7,80,-2,2,3],[8,81,-2,2,2],[9,84,0,1,-1],[10,92,3,-1,-3],[42,125,4,-5,-6],[38,350,5,-7,-8],[42,92,4,-2,-3],[41,121,4,-5,-7],[38,340,5,-8,-9],[42,140,2,-5,-3],[1,117,1,-2],[39,190]]},
      {name:'Big laugh', rest:39, encore:'laugh', beats:[[39,130],[11,85],[12,85,1,1,3],[13,88,1,0],[14,100,0,-2,-4],[42,160,0,-4,-8],[41,160,0,-4,-7],[38,290,0,-8,-11],[41,138,0,-3,-3],[42,113,0,-1,-1],[38,265,0,-4,-5],[42,116,0,-3,-2],[0,100],[39,190]]},
      {name:'Tail kick and glide', rest:39, encore:'glide', beats:[[39,110],[7,91,-3,3,6],[8,95,-5,5,9],[9,95,-2,4,4],[10,90,4,2,-2],[42,127,10,0,-5],[41,131,16,-4,-7],[38,630,25,-7,-9],[41,115,22,-7,-7],[42,140,16,-5,-4],[10,97,10,-3,-1],[7,115,5,-2],[39,210]]},
    ],
    support: [
      {name:'Easy fin wave', rest:39, beats:[[39,106],[19,83],[20,88,1,0],[21,108,2,-1,-3],[22,118,3,-2,-6],[4,229,5,-3,-8],[40,142,5,-2,-5],[39,330,3,-2,-3],[39,160]]},
      {name:'Nod to the bird', rest:4, beats:[[39,105],[19,88],[20,90],[21,92],[22,114],[4,170,1,3,9],[35,156,2,5,12],[4,160,1,2,3],[39,225,0,-1,-3],[4,194]]},
      {name:'Closer look', rest:39, beats:[[39,110],[15,85,-1,2,2],[16,93,1,1],[17,101,4,-1,-4],[18,120,7,-3,-7],[3,300,7,-3,-7],[20,100,4,-3,-4],[22,110,2,-2,-2],[40,145,1,-1],[39,215]]},
    ],
    lose: [
      {name:'Tail droop', rest:5, beats:[[39,105],[23,95],[24,91,-1,1],[25,105,-2,2,4],[26,122,-2,4,7],[5,405,-3,7,10],[36,175,-3,7,9],[5,235,-1,4,5]], water:[[0,180],[0,180,-2,-2,-7],[1,160,-1,2,3],[3,180,-1,6,9],[2,395,-2,7,10],[2,230,-1,4,6]]},
      {name:'Half-lidded wince', rest:6, beats:[[39,108],[27,90],[28,108],[29,112,0,-1,-2],[30,117,0,0,-4],[6,190,-2,2,-7],[37,240,-3,4,-12],[6,225,-1,2,-3],[6,220]], water:[[0,160],[0,140,-4,-3,-10],[1,165,-5,-1,-12],[3,245,-4,3,-6],[2,360,-2,4,2],[2,240,0,3,3]]},
      {name:'Drop and regroup', rest:5, beats:[[39,115],[23,95,-2,-1,-5],[24,95,-3,1,2],[25,100,-1,5,9],[26,120,2,8,12],[5,265,2,7,8],[36,158,1,5,6],[5,290,0,3,3]], water:[[0,155],[0,150,-3,-4,-9],[1,145,0,-2,-3],[3,180,2,7,12],[2,265,2,8,10],[2,260,0,5,5]]},
    ],
    saved: [
      {name:'Slow fin sweep', rest:39, beats:[[6,130],[29,100,-1,1,3],[21,110,-1,2,5],[22,125,-1,4,8],[4,200,-1,4,6],[40,215,-1,3,3],[39,420,0,1,1],[39,215]]},
      {name:'Double take', rest:4, beats:[[6,145],[29,95,-3,-1,-5],[18,130,-4,-2,-9],[3,200,-5,-2,-8],[20,110,1,0,3],[21,115,4,1,7],[22,133,3,1,4],[4,225,2,0,2],[40,145,1,0],[4,190]]},
      {name:'Easy recovery glide', rest:39, beats:[[6,150],[29,105,-1,2,4],[23,100,-2,4,6],[9,95,0,4,2],[10,111,4,2,-3],[19,97,8,0,-6],[20,105,10,-2,-5],[21,120,8,-1,-2],[22,123,4,0],[40,145,2,0],[39,275]]},
    ],
  },
};

const happyReturns = {
  flutter:[[39,80],[13,74,0,2],[42,115,1,1,3],[41,95,1,-3,-3],[38,410,1,-6,-5],[41,110,0,-4,-2],[1,85,0,-1],[39,160]],
  salute:[[39,75],[16,83,0,1],[41,115,1,-3,-4],[38,490,1,-5,-6],[41,114,0,-2,-2],[39,190]],
  chirp:[[39,80],[12,83,1,1],[42,149,2,0,2],[41,112,4,-3,-3],[38,495,5,-5,-5],[41,120,3,-3,-2],[1,100,1,-1],[39,150]],
  pump:[[39,90],[10,91,0,1],[42,138,1,-1,-3],[38,460,2,-4,-6],[42,127,1,-3,-3],[1,109,0,-1],[39,150]],
  laugh:[[39,95],[14,85,0,1],[42,112,0,-1,-2],[41,125,0,-2,-4],[38,470,0,-5,-7],[41,120,0,-3,-2],[0,93],[39,155]],
  glide:[[39,92],[8,105,-2,1,4],[10,93,0,1,2],[42,121,4,0,-4],[38,520,8,-4,-6],[42,130,5,-3,-2],[10,95,2,-1],[39,150]],
};

const waterBursts = {
  bird:{win:[['flutter',550,1],['bank',627,1],['bank',808,1]],support:[['flutter',390,.48],['flutter',430,.45],['flutter',520,.7]],lose:[['splash',325,1],['splash',445,.8],['shake',155,1]],saved:[['flutter',540,.55],['bank',530,.48],['flutter',388,.65]]},
  shark:{win:[['bubbles',560,1],['bubbles',772,.9],['wake',618,1]],support:[['bubbles',515,.55],['bubbles',542,.54],['wake',420,.58]],lose:[['spray',350,1],['spray',295,.8],['splash',485,1]],saved:[['bubbles',600,.52],['bubbles',617,.75],['wake',506,.74]]},
};

function atBeat(steps, time) {
  let prev = steps[0];
  for (const [index,next] of steps.entries()) {
    const [frame, duration, x = 0, y = 0, turn = 0] = next;
    if (time < duration) {
      const t = Math.max(0,time / duration), t2=t*t, t3=t2*t;
      const prior=steps[index-2] ?? prev, after=steps[index+1] ?? next;
      const toward = (value, i) => {
        const p=prev[i]??0, delta=value-p;
        if(delta===0)return p;
        const tangent=(step,adjacent)=>step*delta>0?2*step*delta/(step+delta)*duration/(duration+adjacent):0;
        const a=tangent(p-(prior[i]??0),prev[1]),b=tangent((after[i]??0)-value,after[1]);
        return p + delta*(3*t2-2*t3) + a*(t3-2*t2+t)+b*(t3-t2);
      };
      return {frame, x:toward(x,2), y:toward(y,3), turn:toward(turn,4)};
    }
    time -= duration;
    prev = next;
  }
  const [frame,,x=0,y=0,turn=0] = prev;
  return {frame,x,y,turn};
}

function blinkAt(age, first, period, duration) {
  return age >= first && (age-first)%period < duration;
}

export function highLowTake(id,mood,key) {
  const separator=key.lastIndexOf(':'), round=Number(key.slice(separator+1)) || 0;
  const game=separator<0?key:key.slice(0,separator);
  return (Math.floor(mascotNoise(`${id}:${mood}:${game}`)*3)+round)%3;
}

export function highLowStill(id,mood,wet=false) {
  return {frame:wet?2:mood==='win'?38:acting[id][mood][0].rest,bank:wet?'water':'proposed',x:0,y:0,turn:0};
}

export function highLowPose(id, mood, take, time, key, spot, wet=false, settled=false) {
  const bird = id === 'bird', reaction = acting[id][mood][take];
  const salt = mascotNoise(`${id}:${mood}:${take}:${spot}:${key}`);
  const delay = (bird ? 160 : 695) + salt * (bird ? 165 : 220);
  const steps = wet && reaction.water ? reaction.water : reaction.beats;
  const length = steps.reduce((sum, [, ms]) => sum+ms, 0);
  const t = settled ? time+length : time-delay;
  const canSpray = !settled && spot==='reveal' && (wet || mood!=='lose' || !bird);
  const [effect, cue, strength] = waterBursts[id][mood][take];
  const fx = canSpray ? {effect:!wet&&mood==='lose'?'bubbles':effect,age:t-cue,strength} : null;
  if (t < length) {
    const pose = atBeat(steps,t);
    if (t < 0 && blinkAt(time,bird ? 60 : 430,1500,bird ? 105 : 135)) {
      pose.frame = ({0:31,39:40,3:34,6:37})[pose.frame] ?? pose.frame;
      if(wet)pose.frame=1;
    }
    return {...pose,bank:wet?'water':'proposed',fx};
  }
  const idle = t-length;
  const first = (bird ? 490 : 1050) + salt*285, interval = (bird ? 2860 : 3470) + salt*540;
  const blink = blinkAt(idle,first,interval,bird?130:165);
  const scale = Math.min(1,idle/520);
  const drift = scale*Math.sin(idle*2*Math.PI/(bird?2175:3320));
  const release = settled ? 0 : (1-scale)**2;
  const [, , lastX=0, lastY=0, lastTurn=0] = steps.at(-1);
  const base = reaction.rest;
  let frame = wet ? 2+Number(blink) : blink ? (base===39?40:base+31) : base;
  if (!wet && !blink) {
    const gentle = idle-(bird?940:1500)-salt*250;
    const beat = gentle % (bird?2320:3090);
    const flicks = {0:bird?15:7,1:10,3:18,4:22,5:26,6:30};
    if (gentle>=0 && beat>=0 && beat<(bird?125:175)) frame=flicks[base] ?? base;
  }
  const shift = {x:lastX*release+drift*(bird?.7:2.9),y:lastY*release+drift*(bird?2.4:1.35),turn:lastTurn*release+drift*(bird?2.3:1.4)};
  if(!settled && reaction.encore) {
    const wait = (bird?1800:2620) + salt*355;
    const encore = idle-wait;
    const second = (bird?4080:4150)+salt*460;
    const local = encore<second?encore:encore-second;
    const marks=happyReturns[reaction.encore];
    const end=marks.reduce((sum,[,ms])=>sum+ms,0);
    if(local>=0 && local<end && encore<second+end) {
      const pose=atBeat(marks,local);
      const repeatFx=spot==='reveal'&&!bird?{effect:take===2?'wake':'bubbles',age:local-390,strength:.54}:null;
      return {...pose,bank:'proposed',fx:repeatFx};
    }
  }
  return {frame,bank:wet?'water':'proposed',fx,...shift};
}

export function bottleWater(scenario,t) {
  // The response belongs to the bottle, not to either actor's clock.
  if(scenario==='safe')return [{effect:'landing',age:t-90,strength:1}];
  return [{effect:'landing',age:t-18,strength:scenario==='saved'?.65:1.15},{effect:'sink',age:t-185,strength:scenario==='saved'?.62:1}];
}
