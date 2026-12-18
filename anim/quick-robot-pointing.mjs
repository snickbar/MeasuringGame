const original=new URL('./mode-mascots/quick-robot-tutorial.webp',import.meta.url).href;
const drawing=new URL('./mode-mascots/quick-robot-drawn-pointing.webp',import.meta.url).href;
const columns=6;
const pointLoop=[
  [0,780],[1,150],[2,445],[1,140],[0,570],
  [3,145],[4,280],[3,140],[0,625],[5,140],[0,460]
];
const cycle=pointLoop.reduce((sum,[,duration])=>sum+duration,0);
const checkClipboard=[[3,115],[4,182],[3,115],[0,128],[1,120],[2,238],[1,100],[0,102],[3,110],[4,280],[3,140],[0,10]];
let ready;

function loadDrawing() {
  if(!ready) {
    const image=new Image();
    image.src=drawing;
    ready=image.decode().then(()=>true).catch(()=>{ready=null;return false;});
  }
  return ready;
}

export function mountPointingRobot(host,reduced,active,enter=false) {
  const sprite=host.ownerDocument.createElement('span');
  sprite.className='qw-robot-pointing';
  sprite.style.backgroundImage=`url("${original}")`;
  host.replaceChildren(sprite);

  let dead=false,timer;
  loadDrawing().then(loaded=>{
    if(!loaded||dead||!sprite.isConnected||!active())return;
    const start=performance.now();
    sprite.style.backgroundImage=`url("${drawing}")`;
    sprite.style.backgroundSize=`${columns*100}% 100%`;

    function tick() {
      if(dead||!sprite.isConnected||!active())return;
      const age=performance.now()-start;
      const reading=enter && age<1640;
      let time=reading?age:(age-(enter?1640:0))%cycle;
      let frame=0;
      let delay=200;
      if(!reduced()){
        for(const [pose,duration] of reading?checkClipboard:pointLoop){
          if(time<duration){frame=pose;delay=duration-time;break;}
          time-=duration;
        }
      }
      if(sprite.dataset.pose!==String(frame)){
        sprite.style.backgroundPosition=`${frame*100/(columns-1)}% 0`;
        sprite.dataset.pose=String(frame);
      }
      timer=setTimeout(tick,delay);
    }
    tick();
  });
  return ()=>{dead=true;clearTimeout(timer);};
}
