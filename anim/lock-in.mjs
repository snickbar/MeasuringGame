// One short-lived set of effects per submission. The real keypad stops accepting
// input immediately, only decorative copies finish their flight.
export function lockInMotion(still) {
  const tasks=new Set();
  const later=(ms,fn)=>{
    const cancel=()=>clearTimeout(timer);
    const timer=setTimeout(()=>{tasks.delete(cancel);fn()},ms);
    tasks.add(cancel);
  };
  const stop=()=>{for(const cancel of tasks)cancel();tasks.clear()};
  function motion(el,frames,duration,delay=0,easing='ease-out',temporary=false){
    if(still)return;
    const a=el.animate(frames,{duration,delay,easing,fill:temporary?'both':'backwards'});
    const cancel=()=>{a.cancel();if(temporary)el.remove();tasks.delete(cancel)};
    tasks.add(cancel);
    a.onfinish=cancel;
  }
  const rise=[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}];
  function piece(parent,cls){
    const e=document.createElement('span');
    e.className=cls;e.setAttribute('aria-hidden','true');parent.append(e);return e;
  }
  function cascade(pad,button){
    if(still)return;
    const keys=[...pad.querySelectorAll('button'),button];
    const copies=keys.map(key=>{
      const r=key.getBoundingClientRect(),s=getComputedStyle(key);
      const el=document.createElement('span');
      el.textContent=key.textContent;el.className='li-copy';
      Object.assign(el.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px',
        background:s.background,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,
        lineHeight:s.lineHeight,color:s.color,textShadow:s.textShadow,padding:s.padding});
      return el;
    });
    const layer=piece(document.body,'li-overlay');
    layer.append(...copies);
    tasks.add(()=>layer.remove());later(355,()=>layer.remove());
    copies.forEach((el,i)=>{
      if(i===copies.length-1){
        motion(el,[{filter:'brightness(1.28)',transform:'translateY(2px)'},{opacity:0,transform:'translateY(14px)'}],145,0,'ease-out',true);
        return;
      }
      const lag=34*Math.floor(i/3)+25*(i%3);
      motion(el,[{transform:'none',opacity:1},{transform:'translateY(-4px) rotate(-3deg)',offset:.22,opacity:1},
        {transform:'translate('+(12+i%3*5)+'px,19px) rotate(13deg) scale(.52)',opacity:0}],175,lag,'ease-in',true);
    });
  }
  function bounce(answer,from,highLow=false){
    if(still)return;
    if(highLow){
      motion(answer,[{translate:'0 0'},{translate:'0 -3px',offset:.42},{translate:'0 2px',offset:.7},{translate:'0 0'}],315);
      return;
    }
    const to=answer.getBoundingClientRect(),x=from.left-to.left,y=from.top-to.top;
    const pose=(dx,dy,rotate,offset,easing='linear')=>({translate:dx+'px '+dy+'px',rotate:rotate+'deg',offset,easing});
    motion(answer,[pose(x,y,0,0,'ease-out'),pose(x+5,y-5,2.5,.18,'cubic-bezier(.4,.05,.73,.53)'),
      pose(1,0,-2,.643,'ease-out'),pose(0,-16,1.3,.786,'ease-in'),pose(0,0,0,.92,'ease-out'),
      pose(0,-2,0,.96),pose(0,0,0,1)],560,0,'linear');
  }
  function burst(answer,highLow=false){
    if(still)return;
    const box=answer.getBoundingClientRect();
    if(!box.width)return;
    motion(answer,[{filter:'brightness(1.18) drop-shadow(0 0 6px #ffc943)'},{filter:'none'}],245);
    const pattern=[[.14,-11,-42,16],[.23,8,-27,10],[.04,-7,-25,8],[.81,22,-43,17],[.91,23,-20,12],[.73,4,-25,11],[.96,15,6,9],[.13,-8,8,10]];
    pattern.forEach(([pos,dx,dy,size],i)=>{
      if(highLow)dy=12+i*3;
      const e=piece(document.body,'li-glint');
      const x=box.x+pos*box.width-size/2,y=box.y+(dy>0?.82:.24)*box.height-size/2;
      Object.assign(e.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
      e.innerHTML='<svg viewBox="0 0 24 24"><path fill="#fffdb6" stroke="#f09a04" stroke-width="2" stroke-linejoin="round" d="M12 1Q13 10 23 12Q14 13 12 23Q10 14 1 12Q10 10 12 1Z"/></svg>';
      motion(e,[{opacity:0,transform:'scale(.32)'},{opacity:1,offset:.21},
        {opacity:1,transform:'translate('+dx*.78+'px,'+dy*.83+'px) rotate(50deg) scale(1.16)',offset:.55},
        {opacity:0,transform:'translate('+dx+'px,'+dy+'px) rotate(93deg) scale(.38)'}],400+i%4*50,i%3*27,'ease-out',true);
    });
  }
  function enter(host){
    if(still)return;
    const sprite=host.firstElementChild;
    if(!sprite)return;
    const id=sprite.dataset.mascotId;
    if(id==='ant'){
      const distance=host.getBoundingClientRect().right;
      motion(sprite,[{transform:'translateX(-'+distance+'px)'},{transform:'translateX(-37px)',offset:.59,easing:'ease-out'},
        {transform:'translateX(4px)',offset:.87,easing:'ease-in-out'},{transform:'none'}],510,0,'linear');
    }else if(id==='cats'||id==='dogs'){
      motion(sprite,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'translateY(-7px)',offset:.63},{transform:'none'}],310);
    }else if(sprite.classList.contains('qw-robot-pointing')){
      motion(sprite,[{opacity:0,transform:'translate(-71px,15px) rotate(-12deg)'},{opacity:1,offset:.17},
        {transform:'translate(4px,-15px) rotate(6deg)',offset:.53},{transform:'translateY(2px) rotate(-1deg)',offset:.84},
        {transform:'none'}],590,0,'cubic-bezier(.17,.68,.38,1)');
      for(const x of [30,62]){
        const flame=piece(sprite,'li-jet');flame.style.left=x+'%';
        motion(flame,[.4,1.17,.7,1.04,0].map(k=>({transform:'scaleY('+k+')'})),425,0,'ease-out',true);
      }
    }
  }
  function ocean(panel,role){
    if(still)return;
    motion(panel,rise,145,340);
    const bird=role==='high',img=panel.querySelector('img');
    const viewport=piece(panel,'li-water');
    const actor=piece(viewport,'li-swimmer');
    img.style.visibility='hidden';
    tasks.add(()=>{viewport.remove();img.style.visibility=''});
    const sheets=bird
      ? [new URL('./high-low-art/bird-acting-1.webp',import.meta.url),new URL('./high-low-art/bird-acting-2.webp',import.meta.url)]
      : [new URL('./high-low-art/shark-acting-1.webp',import.meta.url),new URL('./high-low-art/shark-acting-2.webp',import.meta.url)];
    const banks=sheets.map(url=>'url("'+url+'")');
    const steps=bird?[[0,39],[95,11],[170,13],[242,42],[320,13],[396,10],[470,41],[570,38],[825,41],[960,1],[1100,39]]:
      [[0,7],[80,8],[162,9],[238,10],[340,42],[465,41],[570,38],[825,41],[960,42],[1100,39]];
    function draw(frame){
      const tile=frame%24;
      actor.style.backgroundImage=banks[Math.floor(frame/24)];
      actor.style.backgroundPosition=tile%8*100/7+'% '+Math.floor(tile/8)*50+'%';
    }
    for(const [time,frame] of steps)later(340+time,()=>draw(frame));
    const blink=()=>{draw(40);later(150,()=>draw(39));later(3220,blink)};
    later(4180,blink);
    const travel=panel.clientWidth*.8;
    motion(actor,[{translate:(bird?travel:-travel)+'px 13px',rotate:'9deg'},
      {translate:(bird?-17:17)+'px -6px',rotate:'-8deg',offset:.69},
      {translate:(bird?-13:13)+'px -2px',rotate:'2deg',offset:.83},
      {translate:'0 0',rotate:'0deg'}],770,340,'cubic-bezier(.21,.64,.46,1)');
    if(!bird)for(let i=0;i<8;i++){
      const bubble=piece(panel,'li-bubble'),z=4+i*7%9;
      Object.assign(bubble.style,{width:z+'px',height:z+'px',left:10+i*47%62+'px',top:38+i*23%27+'%'});
      motion(bubble,[{opacity:0,transform:'scale(.35)'},{opacity:.93,offset:.24},{opacity:0,transform:'translate(-12px,-46px)'}],470+i*37,520+i*39,'ease-out',true);
    }
  }
  return {stop,later,cascade,bounce,burst,enter,ocean,
    show:(el,delay=0)=>motion(el,rise,190,delay),
    conceal:el=>motion(el,[{opacity:0},{opacity:0}],340),
    hop:el=>motion(el,[{translate:'0 0'},{translate:'0 -12px',offset:.55},{translate:'0 0'}],370)};
}
