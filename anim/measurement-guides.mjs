import {ORIENT} from './orient-data.js';

const VERTICAL_LENGTH = new Set('bagpipes dragonfly butterfly soup-ladle acorn tooth shark-tooth baseball-glove winter-gloves kids-meal-toy octopus mistletoe sock cheer-pom-pom black-widow-spider chocolate-drop whiskey-glass jack-in-the-box pigeon owl teddy-bear candy-corn easter-egg plastic-egg mothers-day-card valentines-card tie-dye-shirt serape vampire-cape school-desk sunflower-bouquet fall-leaf horseshoe confetti pizza-slice seashell stingray textbook'.split(' '));
const HORIZONTAL_LENGTH = new Set(['ice-skates','roller-skate']);
// Round faces and equivalent cube edges can be measured upright without tipping the art.
const UPRIGHT_SPAN = new Set(`
  apple asteroid bagel baseball basketball beach-ball blueberry boulder bowling-ball button
  car-tire checkers-piece cheerio chocolate-chip-cookie clock clover-cookie clown-nose cranberry
  crystal-ball dartboard die disco-ball donut dreamcatcher dvd fireworks fortune-ball frisbee globe
  gold-coin golf-ball grain-of-sand hamster-wheel hoop-earring ice-cube letter-block life-ring
  manhole-cover marble mashed-potatoes meatball monster-truck-tire mood-ring ornament pancakes
  penny ping-pong-ball pizza-pie poker-chip poppy-seed pumpkin-pie quarter rubiks-cube sand-dollar
  scrunchie smiley-pin snow-globe snowflake soccer-ball starfish sugar-cube tennis-ball tumbleweed
  vinyl-record volleyball waffle world-s-largest-ball-of-twine
`.trim().split(/\s+/));
// Regions are measured in the same standing view used by the Measuring dialog.
export const REGIONS = {
  'globe':[0,0,1,.78],'snow-globe':[0,0,1,.78],'cauldron':[.15,.2,.85,.76],'black-cat':[0,.22,.83,1],
  'rabbit':[0,.38,.91,.93],'countdown-sign':[0,0,1,.63],'dreamcatcher':[.04,.125,.97,.57],
  'crystal-ball':[.02,0,.98,.59],'insulated-tumbler':[0,.17,1,1],'mona-lisa-painting':[.17,.17,.83,.84],
  "tape-measure": [0, 0, .78, .83],
  suitcase: [0, .25, 1, 1],
  candle: [0, .16, 1, 1],
  balloon: [0, 0, 1, .72],
  "heart-balloon": [0, 0, 1, .7],
};
export function measurementGuideAxis(object,bounds){
  const dimension=object.measurement?.dimension||'length';
  if(UPRIGHT_SPAN.has(object.id)||dimension==='height')return 'vertical';
  if(dimension==='depth')return 'vertical';
  if(dimension==='length'&&HORIZONTAL_LENGTH.has(object.id))return 'horizontal';
  if(dimension==='length')return VERTICAL_LENGTH.has(object.id)||bounds.height>bounds.width*1.2?'vertical':'horizontal';
  return 'horizontal';
}
// Angles follow the source art so changing an entrance or adding a lean moves the same measured span.
export function measurementGuideAngle(object,bounds,{rotation,mirrored}){
  const source=object.id==='chicken-nugget'?-45:measurementGuideAxis(object,bounds)==='vertical'?90:0;
  return ((rotation+source)*(mirrored?-1:1)%180+180)%180;
}
// The reveal's entrance pose uses rot and flip, plus mirR on the right.
// leanL and leanR belong to the subsequent stack animation.
export function objectEntrancePose(id, onRight) {
  const saved = ORIENT[id];
  return { rotation: saved?.rot || 0, mirrored: !!saved?.flip !== !!(onRight && saved?.mirR) };
}

// Apply the pose to the artwork. Guides are drawn in the card's coordinates.
export function installMeasurementGuides({objects,document:doc=document}) {
  const byImage=new Map(objects.filter(o=>o.image).map(o=>[new URL(o.image,doc.baseURI).pathname,o]));
  const painted=new WeakMap(),observed=new Set(),boundsCache=new Map();let frame=0;
  const selectors='.dc-pic,.wb-card,.qp,.bl-objects figure,.mm-measured';
  function artBounds(img){
    const key=img.currentSrc||img.src;if(boundsCache.has(key))return boundsCache.get(key);
    let bounds={left:0,top:0,right:1,bottom:1};
    try{
      const canvas=doc.createElement('canvas');canvas.width=canvas.height=96;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,96,96);
      const pixels=ctx.getImageData(0,0,96,96).data;let x0=96,y0=96,x1=-1,y1=-1;
      for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(pixels[(y*96+x)*4+3]>40){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
      if(x1>=0)bounds={left:x0/96,top:y0/96,right:(x1+1)/96,bottom:(y1+1)/96};
    }catch{/* Non-canvas-readable images still get a direction guide. */}
    boundsCache.set(key,bounds);return bounds;
  }
  function draw(card){
    const img=card.querySelector(':scope > img');if(!img)return;
    const path=new URL(img.currentSrc||img.src,doc.baseURI).pathname;
    const object=byImage.get(path)||byImage.get(path.replace(/-2\.webp$/,'.webp'));if(!object)return;
    const cards=[...(card.parentElement?.children||[])].filter(el=>el.matches(selectors));
    const onRight=cards.indexOf(card)>0;
    const {rotation,mirrored}=objectEntrancePose(object.id,onRight);
    const quarterTurn=Math.abs(rotation)%180===90;
    const w=img.clientWidth,h=img.clientHeight;
    const ready=img.complete&&img.naturalWidth;
    const scale=ready&&w&&h?Math.min(w/img.naturalWidth,h/img.naturalHeight):0;
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    const fit=quarterTurn&&scale?Number(Math.min(1,w/ih,h/iw).toFixed(4)):1;
    const transform=[
      mirrored&&'scaleX(-1)',rotation&&`rotate(${rotation}deg)`,fit<1&&`scale(${fit})`,
    ].filter(Boolean).join(' ');
    if(img.style.transform!==transform)img.style.transform=transform;
    if(!scale)return;
    const b=card.getBoundingClientRect();
    if(getComputedStyle(card).position==='static')card.style.position='relative';
    const original=artBounds(img);
    const vertical=measurementGuideAngle(object,{width:(original.right-original.left)*iw,height:(original.bottom-original.top)*ih},{rotation,mirrored})===90;
    // One uniform guide per card, spanning the box rather than tracing the artwork: a left-hand card puts a vertical guide on
    // its right edge, a right-hand card on its left edge; a horizontal guide always runs along the bottom, above the caption.
    const sy=b.height/card.offsetHeight||1;
    // Both cards share one baseline: a two-line name starts higher, and must not lift its guide above the other card's.
    const yOf=c=>{const cb=c.getBoundingClientRect(),csy=cb.height/c.offsetHeight||1,cap=c.querySelector('span:not(.wb-tag),figcaption,.mm-measured > b')?.getBoundingClientRect();return Math.min(c.clientHeight-3,cap?.height?(cap.top-cb.top)/csy-c.clientTop-3:c.clientHeight-3);};
    const yMax=Math.min(...cards.map(yOf));
    const pad=6,W=card.clientWidth,H=card.clientHeight;
    const mapped=vertical?[[onRight?pad:W-pad,pad],[onRight?pad:W-pad,yMax]]:[[pad,yMax],[W-pad,yMax]];
    const signature=JSON.stringify([mapped,W,H]);if(painted.get(card)===signature)return;painted.set(card,signature);
    let svg=card.querySelector(':scope>.measurement-guide');if(!svg){svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('measurement-guide');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;pointer-events:none;left:0;top:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 1px white) drop-shadow(0 0 1px white)';card.append(svg);}
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const [[x1,y1],[x2,y2]]=mapped,dist=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/dist,uy=(y2-y1)/dist;
    const heads=`M${x1+ux*4-uy*3} ${y1+uy*4+ux*3}L${x1} ${y1}L${x1+ux*4+uy*3} ${y1+uy*4-ux*3}M${x2-ux*4-uy*3} ${y2-uy*4+ux*3}L${x2} ${y2}L${x2-ux*4+uy*3} ${y2-uy*4-ux*3}`;
    svg.innerHTML=`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="#4a2c12" stroke-width="1.5" stroke-dasharray="3 3"/><path d="${heads}" fill="none" stroke="#4a2c12" stroke-width="1.5" stroke-linejoin="round"/>`;
    card.title=`Measured by ${object.measurement?.dimension||'length'}`;
  }
  const resize=new ResizeObserver(entries=>entries.forEach(e=>draw(e.target)));
  function scan(){frame=0;for(const card of observed)if(!card.isConnected){resize.unobserve(card);observed.delete(card);}for(const card of doc.querySelectorAll(selectors)){if(!observed.has(card)){observed.add(card);resize.observe(card);}draw(card);}}
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(scan);};
  const mutation=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target.tagName==='IMG'&&r.target.closest(selectors):[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&!n.closest?.('.measurement-guide'))))schedule();});
  mutation.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});doc.addEventListener('load',e=>{if(e.target.tagName==='IMG'&&e.target.closest(selectors))schedule();},true);schedule();
}
