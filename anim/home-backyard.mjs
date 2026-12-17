import {installMovingHomeTaps} from './home-moving-taps.mjs';

// The top ant's smile, open right eye and winking left eye are in the base.
// Keep those drawings. At rest cover just the wink with a matching open eye.
// The half lids pass over stationary pupils on the way down and back up.
export function addBackyardEyes(hop,W,H){
  const eyes=document.createElement('div');
  eyes.className='hs-ant-eyes';
  eyes.style.cssText=`left:${294/W*100}%;top:${158/H*100}%;width:${122/W*100}%;height:${54/H*100}%`;
  eyes.innerHTML=`<svg viewBox="294 158 122 54" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="ant-white" cx=".6" cy=".53" r=".6">
        <stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#e1dfe3"/>
      </radialGradient>
      <radialGradient id="ant-iris" cx=".46" cy=".77" r=".7">
        <stop stop-color="#ac240d"/><stop offset=".62" stop-color="#611009"/><stop offset="1" stop-color="#220301"/>
      </radialGradient>
      <linearGradient id="ant-lid" x2="1" y2=".15">
        <stop stop-color="#e33611"/><stop offset=".52" stop-color="#e9340e"/><stop offset="1" stop-color="#c5250d"/>
      </linearGradient>
      <linearGradient id="ant-left-lid" x2="1" y2="0">
        <stop stop-color="#ef3c12"/><stop offset=".55" stop-color="#fc521a"/><stop offset="1" stop-color="#ed3b10"/>
      </linearGradient>
    </defs>
    <g class="hs-ant-open">
      <path d="M304 189 C301 176 310 165 323 165 C336 165 343 176 343 189 Q343 203 325 203 Q308 204 304 189Z" fill="url(#ant-white)" stroke="#310801" stroke-width="2.5"/>
      <path d="M303 188 C299 160 336 152 343 181 C333 160 304 164 303 188 M334 202 Q341 200 342 193 L344 197 Q342 202 334 202" fill="#240300"/>
      <ellipse cx="320" cy="187" rx="10.4" ry="12.5" fill="url(#ant-iris)" stroke="#240300" stroke-width="2.1"/>
      <ellipse cx="320" cy="185" rx="6.5" ry="8.6" fill="#0a0204"/>
      <circle cx="323" cy="180" r="2.5" fill="#fff"/><circle cx="316" cy="183" r="1.4" fill="#ffe5cc"/>
    </g>
    <g class="hs-ant-left-lid">
      <path d="M300 188 Q297 159 322 159 Q347 159 345 190 Q324 176 300 188" fill="url(#ant-left-lid)"/>
      <path d="M302 188 Q322 170 344 190 Q325 179 302 188" fill="#270400"/>
    </g>
    <g class="hs-ant-right-lid">
      <path d="M374 190 Q375 158 395 160 Q412 161 412 188 Q395 178 374 190" fill="url(#ant-lid)"/>
      <path d="M376 191 Q394 171 411 188 Q394 179 376 191" fill="#260300"/>
    </g>
    <g class="hs-ant-closed">
      <path d="M373 188 Q375 157 395 160 Q412 161 412 187 Q414 207 395 208 L374 205Z" fill="url(#ant-lid)"/>
      <path d="M378 199 C381 178 403 175 409 191 Q393 181 378 199" fill="#260300"/>
    </g>
  </svg>`;
  hop.appendChild(eyes);
}

export function installBackyardBugs(root,home,onTap){
  return installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-route[data-critter-index="0"]',subject:'bee',label:'Make the bee flutter',bounds:[319/1402,185/1122,889/1402,747/1122],bug:true},
    {selector:'.hs-route[data-critter-index="1"]',subject:'butterfly',label:'Make the butterfly flutter',bounds:[52/1313,55/1198,1217/1313,1065/1198],bug:true},
  ]);
}
