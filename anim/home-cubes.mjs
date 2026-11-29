// Preserve the existing Beach cube artwork and rotating top when moving it.
import {HOME_RIG} from './home-art-rig.mjs';
export function makeCubeSlice(style){
    // A real five-sided cuboid: side faces rotate into view rather than
    // squashing a flat illustration. Stickers retain the game's bright palette.
    const frame = document.createElement("div"); frame.className = "hs-rig hs-cube-slice"; frame.style.cssText = style;
    const camera = document.createElement("div"); camera.className = "hs-cube-camera";
    const rotor = document.createElement("div"); rotor.className = "hs-cube-rotor";
    const colors = ["#ffe12d","#1687ff","#ffe12d","#2cdb48","#2586ff","#ffe12d","#ff4436","#f7f9ff","#ff503c"];
    for (const [i, side] of ["top","front","right","back","left"].entries()) {
      const face = document.createElement("div"); face.className = "hs-cube-face hs-cube-" + side;
      for (let n=0;n<(i?3:9);n++) {
        const tile=document.createElement("i");tile.style.setProperty("--tile",colors[(n+i*2)%colors.length]);
        if (side === "front" && n === 1) { tile.className="hs-cube-smile";tile.style.setProperty("--tile","#ffe12d"); }
        face.appendChild(tile);
      }
      rotor.appendChild(face);
    }
    camera.appendChild(rotor); frame.appendChild(camera); return frame;
}

export function decorateToyCubes({hop,img,spec,extras}){
 img.hidden=true;img.style.display='none';
 const source=HOME_RIG.games,scale=.91,center=440,foot=source.base.y+source.base.h;
 const position=q=>{const x=center+(q.x-center)*scale,y=1758+(q.y-foot)*scale;return `left:${x/spec.sw*100}%;top:${y/spec.sh*100}%;width:${q.w*scale/spec.sw*100}%;height:${q.h*scale/spec.sh*100}%`;};
 const removed=240*source.base.h/1674;
 const baseBox={...source.base,y:source.base.y+removed,h:source.base.h-removed};
 const base=extras.get('stories/toy-cubes-short-v2.webp').cloneNode();base.alt='';base.className='hs-toy-cube-stack';base.style.cssText=position(baseBox);hop.appendChild(base);
 const top=makeCubeSlice(position({...source.parts[0],y:source.parts[0].y+removed}));top.classList.add('hs-toy-cube-top');hop.appendChild(top);
 return {top,tapBounds:{x:245,y:125+removed*scale,width:385,height:1635-removed*scale}};
}
