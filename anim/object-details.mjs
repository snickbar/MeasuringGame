import {objectEntrancePose} from './measurement-guides.mjs';
import {measureArtGuide,measureSentence,drawMeasurementArrow} from './measure-popup.mjs';
import {loadObjectFacts,factMask} from './object-facts.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function openObjectDetails({object,stats,profile,sound=()=>{}}){
  document.getElementById('item-popup')?.remove();
  const ov=document.createElement('div');ov.id='item-popup';ov.className='object-details-overlay';
  const card=document.createElement('div');card.className='item-popup-card object-details-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',object.name);ov.append(card);
  card.innerHTML=`<div class="od-head"><img src="${esc(object.image)}" alt=""><h2>${esc(object.name)}</h2><button type="button" class="od-x" aria-label="Close">×</button></div><div class="od-tabs" role="tablist" aria-label="Object details">${[['stats','Stats'],['measure','Measuring'],['facts','Fun facts']].map(([id,label])=>`<button type="button" id="od-tab-${id}" role="tab" aria-controls="od-panel" aria-selected="${id==='stats'}" data-od-tab="${id}">${label}</button>`).join('')}</div><div id="od-panel" role="tabpanel" aria-labelledby="od-tab-stats"></div><button type="button" class="od-close">Close</button>`;
  const previous=document.activeElement,panel=card.querySelector('#od-panel');let tab='stats',facts=null,closed=false;
  function draw(){panel.setAttribute('aria-labelledby','od-tab-'+tab);card.querySelectorAll('[data-od-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.odTab===tab)));
    if(tab==='stats'){panel.innerHTML=stats;return;}
    if(tab==='measure'){
      const {text,chips}=measureSentence(object),pose=objectEntrancePose(object.id,false);
      const transform=`${pose.mirrored?'scaleX(-1) ':''}rotate(${pose.rotation}deg)`;
      panel.innerHTML=`<div class="od-measure"><div class="od-measure-art"><img src="${esc(object.image)}" alt="${esc(object.name)}" style="transform:${transform}"><svg class="od-measure-arrow" viewBox="0 0 100 100" aria-hidden="true"></svg></div><p>${esc(text)}</p><div>${chips.map(s=>`<span class="${/^[✗✕✘×]/.test(s)?'no':''}">${esc(s)}</span>`).join('')}</div></div>`;
      const arrow=panel.querySelector('.od-measure-arrow');
      void measureArtGuide(object,pose).then(guide=>{if(arrow.isConnected)drawMeasurementArrow(arrow,guide);});
      return;
    }
    const mask=factMask(profile().objectFacts?.[object.id]);panel.innerHTML=`<ol class="od-facts">${[0,1,2].map(i=>`<li class="${mask&(1<<i)?'':'locked'}"><b>${mask&(1<<i)?i+1:'🔒'}</b><span>${mask&(1<<i)?esc(facts?.[object.id]?.[i]||(facts?'A new fact is on its way.':'Loading…')):'Fact '+(i+1)+' is still hidden'}</span></li>`).join('')}</ol>`;
  }
  function close(){if(closed)return;closed=true;sound('popup-close');document.removeEventListener('keydown',key);ov.remove();previous?.focus?.();}
  function key(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const buttons=[...card.querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.od-close,.od-x'))close();const b=e.target.closest('[data-od-tab]');if(b){sound('tap');tab=b.dataset.odTab;draw();b.focus({preventScroll:true});}});
  document.addEventListener('keydown',key);document.body.append(ov);draw();card.querySelector('[data-od-tab=stats]').focus();
  void loadObjectFacts().then(v=>{facts=v;if(!closed&&tab==='facts')draw();});
  return {close};
}
