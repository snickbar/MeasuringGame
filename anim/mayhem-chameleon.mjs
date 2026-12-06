// One registered drawing; only the green skin changes. Eyes, belly and outlines stay intact.
let basePromise;
function baseArt(){return basePromise||=new Promise(resolve=>{const image=new Image();image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=350;canvas.height=410;const ctx=canvas.getContext('2d'),scale=Math.min(350/image.width,410/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(350-w)/2,410-h,w,h);const data=ctx.getImageData(0,0,350,410);const indices=[];for(let i=0;i<data.data.length;i+=4)if(data.data[i+3]&&data.data[i+1]>data.data[i]*1.1&&data.data[i+1]>data.data[i+2]*1.05)indices.push(i);resolve({data,indices});};image.onerror=()=>resolve(null);image.src='icons/mayhem/chameleon.webp';});}
export function createMayhemChameleon(){let previous=null,generation=0;
 return async function paint(canvas,colors,reduced){
  const token=++generation,base=await baseArt();if(!base||token!==generation||!canvas.isConnected)return;
  const pixels=new Uint8ClampedArray(base.data.data),rgbs=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
  for(const i of base.indices){const rgb=rgbs[rgbs.length>1&&(Math.floor((i/4%350)/21)+Math.floor(i/4/350/21))%2?1:0],light=(base.data.data[i]+base.data.data[i+1]+base.data.data[i+2])/420;for(let c=0;c<3;c++)pixels[i+c]=Math.min(255,rgb[c]*light);}
  const from=previous||base.data.data,ctx=canvas.getContext('2d'),frame=ctx.createImageData(350,410),at=performance.now();
  function draw(now){if(token!==generation||!canvas.isConnected)return;const k=reduced?1:Math.min(1,(now-at)/500),ease=k*k*(3-2*k);frame.data.set(pixels);for(const i of base.indices)for(let c=0;c<3;c++)frame.data[i+c]=from[i+c]+(pixels[i+c]-from[i+c])*ease;ctx.putImageData(frame,0,0);if(k<1)requestAnimationFrame(draw);else previous=pixels;}
  draw(at);
 };
}
