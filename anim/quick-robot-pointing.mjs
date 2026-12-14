// Keep the original pointing silhouette. Only replace visor pixels and give
// the entire drawing a small, foot-anchored weight shift while he waits.
const source=new URL('./mode-mascots/quick-robot-tutorial.webp',import.meta.url).href;
const width=352,height=420;
const fingerHinge={x:115,y:217};
let loaded;
function art() {
  return loaded ||= (async()=>{
    const image=new Image();image.src=source;await image.decode();
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
    const closed=document.createElement('canvas');closed.width=width;closed.height=height;
    const eyes=closed.getContext('2d');eyes.drawImage(image,0,0);
    for(const [x,y] of [[139,127],[208,138]]) {
      const skin=eyes.createRadialGradient(x,y,12,x,y,24);
      const [r,g,b]=ctx.getImageData(x,y+17,1,1).data;
      skin.addColorStop(0,`rgb(${r} ${g} ${b})`);skin.addColorStop(.72,`rgb(${r} ${g} ${b})`);
      skin.addColorStop(1,`rgb(${r} ${g} ${b} / 0)`);
      eyes.fillStyle=skin;eyes.fillRect(x-23,y-23,46,46);
      eyes.beginPath();eyes.moveTo(x-13,y+8);eyes.quadraticCurveTo(x,y+11,x+13,y+8);
      eyes.strokeStyle='#f4fa42';eyes.lineWidth=6;eyes.lineCap='round';
      eyes.shadowColor='#d3e83d';eyes.shadowBlur=4;eyes.stroke();eyes.shadowBlur=0;
    }
    const arm=document.createElement('canvas');arm.width=width;arm.height=height;
    const armCtx=arm.getContext('2d');
    function armPath(c) {
      c.beginPath();c.moveTo(0,128);c.lineTo(48,130);c.lineTo(63,163);
      c.lineTo(85,187);c.lineTo(110,200);c.lineTo(116,202);
      c.quadraticCurveTo(132,216,118,234);c.lineTo(91,250);c.lineTo(0,244);c.closePath();
    }
    armPath(armCtx);armCtx.clip();armCtx.drawImage(image,0,0);
    for(const frame of [c,closed]){
      const base=frame.getContext('2d');base.save();base.globalCompositeOperation='destination-out';
      armPath(base);base.fill();base.restore();
    }
    return {image,open:c,closed,arm};
  })().catch(()=>{loaded=null;});
}

export function mountPointingRobot(host,reduced,active) {
  const sprite=host.ownerDocument.createElement('span');
  const canvas=host.ownerDocument.createElement('canvas');
  sprite.className='qw-robot-pointing';sprite.style.backgroundImage=`url("${source}")`;
  sprite.append(canvas);host.replaceChildren(sprite);
  canvas.width=width;canvas.height=height;canvas.hidden=true;
  let dead=false,timer=0;
  const start=performance.now();
  art().then(parts=>{
    if(!parts||dead||!sprite.isConnected)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    function tick() {
      if(dead||!sprite.isConnected||!active())return;
      const t=performance.now()-start;
      const quiet=reduced(),phase=(t%3650)/3650;
      const blinkTime=t%3180;
      ctx.clearRect(0,0,width,height);
      const blinking=!quiet&&blinkTime>=1110&&blinkTime<1250;
      const wave=Math.max(0,(t%4230-1980)/640);
      const reach=quiet||wave>=1?0:5.5*Math.sin(wave*Math.PI)**2*Math.cos(wave*Math.PI*4);
      if(!blinking&&Math.abs(reach)<.08)ctx.drawImage(parts.image,0,0);
      else{
        ctx.drawImage(blinking?parts.closed:parts.open,0,0);
        ctx.save();ctx.translate(fingerHinge.x,fingerHinge.y);ctx.rotate(reach*Math.PI/180);
        ctx.drawImage(parts.arm,-fingerHinge.x,-fingerHinge.y);ctx.restore();
      }
      canvas.hidden=false;sprite.style.backgroundImage='none';
      sprite.style.rotate=quiet?'none':`${1.45*Math.sin(phase*Math.PI*2)}deg`;
      sprite.dataset.pose=blinking?'blink':Math.abs(reach)>.5?'gesture':'point';
      timer=setTimeout(tick,quiet?250:55);
    }
    tick();
  });
  return ()=>{dead=true;clearTimeout(timer);};
}
