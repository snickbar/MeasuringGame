// A fixed teaching round, separate from live game state and player input.
// The teaching round rotates through these pairs (each has a real answer of exactly 2), so the tutorials never feel stale.
export const PARTY_TUTORIAL_EXAMPLES = [
  {unit:'apple',unitMm:80,unitRatio:443/512,unitName:'apple',unitPlural:'apples',target:'ice-cream-cone',targetMm:160,targetRatio:233/512,targetName:'ice cream cone',targetArticle:'an'},
  {unit:'cowboy-hat',unitMm:400,unitRatio:512/299,unitName:'cowboy hat',unitPlural:'cowboy hats',target:'skateboard',targetMm:800,targetRatio:512/168,targetName:'skateboard',targetArticle:'a'},
  {unit:'sock',unitMm:250,unitRatio:431/512,unitName:'sock',unitPlural:'socks',target:'dachshund',targetMm:500,targetRatio:512/278,targetName:'dachshund',targetArticle:'a'},
  {unit:'light-bulb',unitMm:110,unitRatio:330/512,unitName:'light bulb',unitPlural:'light bulbs',target:'soccer-ball',targetMm:220,targetRatio:503/512,targetName:'soccer ball',targetArticle:'a'},
].map(e=>({...e,answer:2,guesses:[1.8,3,1,4],closest:3,doubleDown:2,secondChance:1}));
// A live binding: it always points at the pair the current tutorial is using.
export let PARTY_TUTORIAL_EXAMPLE = PARTY_TUTORIAL_EXAMPLES[0];
let exampleIndex = 0;
// Call when a tutorial opens: moves to the next pair, so one viewing stays consistent but the next one differs.
export function rotatePartyTutorialExample() {
  exampleIndex = (exampleIndex + 1) % PARTY_TUTORIAL_EXAMPLES.length;
  PARTY_TUTORIAL_EXAMPLE = PARTY_TUTORIAL_EXAMPLES[exampleIndex];
  return PARTY_TUTORIAL_EXAMPLE;
}
// Tutorial texts use these tokens so they follow the current pair: {units} {the-target} {this-target} {a-target} {unit-q} {Unit} {Target}.
export function fillExample(text) {
  const e = PARTY_TUTORIAL_EXAMPLE, cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  return String(text).replaceAll('{units}', e.unitPlural).replaceAll('{the-target}', 'the ' + e.targetName).replaceAll('{this-target}', 'this ' + e.targetName)
    .replaceAll('{a-target}', e.targetArticle + ' ' + e.targetName).replaceAll('{Unit}', cap(e.unitName)).replaceAll('{Target}', cap(e.targetName))
    .replaceAll('{question}', `How many ${e.unitPlural} long is ${e.targetArticle} ${e.targetName}?`);
}
const image=(src,alt,cls='')=>`<img src="${src}" alt="${alt}" class="${cls}" draggable="false">`;
const avatar=(id,name,cls='')=>`<div class="pt-player ${cls}">${image('avatars/'+id+'.webp',name)}<b>${name}</b></div>`;
const questionHtml=()=>`<div class="pt-question">${fillExample('{question}')}</div>`;
const teamStrip='<div class="pt-team-strip"><span class="red"><b>RED</b> Alex + Sam</span><span class="blue"><b>BLUE</b> Lee + Jo</span></div>';
const options=team=>`<div class="pt-options">${[1.8,3,1,...(team?[4]:[]),2].map((n,i)=>`<div class="pt-option ${i===0?'own':n===2?'truth':''}"><small>${i===0?'Alex’s guess':'Answer'}</small><b>${n}</b>${n===2?'<span class="pt-picked">Sam’s pick</span>':''}</div>`).join('')}</div>`;

// One picture drawn at its real length: its long side is `mm` of the measuring scale, laid along the measuring line (v = up/down, h = left/right).
// A picture whose long side points the other way is turned a quarter, so a sock lying down measures along its length.
function measuredPicture(item,ratio,mm,dir,scale,cls=''){
  const long=mm*scale, short=long*Math.min(ratio,1/ratio), naturalLong=ratio>=1?'h':'v', turned=naturalLong!==dir;
  const w=dir==='h'?long:short, h=dir==='h'?short:long;
  const iw=turned?h:w, ih=turned?w:h;
  return `<span class="pt-pic ${cls}" style="--w:${w.toFixed(1)};--h:${h.toFixed(1)}"><img src="items/${item}.webp" alt="" draggable="false" style="--w:${iw.toFixed(1)};--h:${ih.toFixed(1)}${turned?';transform:translate(-50%,-50%) rotate(90deg)':''}"></span>`;
}
// The measuring picture: the small objects on the left, stacked, and the big one on the right with a line along its length. A wide big object
// (skateboard, dachshund) lies flat, so its line runs across and the small objects line up under it instead.
function measureHtml(){
  const e=PARTY_TUTORIAL_EXAMPLE, dir=e.targetRatio>1.15?'h':'v', scale=(dir==='h'?125:150)/e.targetMm;
  const units=[1,2].map(n=>`<div class="pt-unit unit-${n}"><b>${n}</b>${measuredPicture(e.unit,e.unitRatio,e.unitMm,dir,scale)}</div>`).join('');
  const target=measuredPicture(e.target,e.targetRatio,e.targetMm,dir,scale,'pt-target');
  return `<div class="pt-measuring pt-dir-${dir}"><div class="pt-units">${units}</div><div class="pt-big">${target}<div class="pt-arrow"><span>End to end</span></div></div></div>`;
}

export function partyTutorialScene(kind,{team=false,quick=false}={}) {
  let body='';
  if(kind==='players')body=team
    ? `<div class="pt-team red"><b>Red team</b><div>${avatar('av07','Alex')}${avatar('av19','Sam')}</div></div><div class="pt-team blue"><b>Blue team</b><div>${avatar('av06','Lee')}${avatar('av20','Jo')}</div></div>`
    : `<div class="pt-roster">${avatar('av07','Alex','you')}${avatar('av19',quick?'Bot Sam':'Sam')}${avatar('av06',quick?'Bot Lee':'Lee')}</div><span class="pt-note">${quick?'You choose the bot difficulty':'Everyone gets the same question'}</span>`;
  if(kind==='measure')body=`${questionHtml()}${measureHtml()}<span class="pt-note pt-reveal">Two fit along it</span>`;
  if(kind==='guess')body=`${questionHtml()}<div class="pt-guess-layout"><div class="pt-objects"><span class="pt-object-card">${image('items/'+PARTY_TUTORIAL_EXAMPLE.unit+'.webp',fillExample('{Unit}'))}<small>${fillExample('{Unit}')}</small></span><span class="pt-object-card">${image('items/'+PARTY_TUTORIAL_EXAMPLE.target+'.webp',fillExample('{Target}'))}<small>${fillExample('{Target}')}</small></span></div><div class="pt-entry"><div class="pt-value">1.8</div><div class="pt-keypad" aria-hidden="true">${['1','2','3','4','5','6','7','8','9','.','0','←'].map(n=>`<span class="${n==='1'||n==='8'||n==='.'?'pt-key-lit':''}${n==='←'?' pt-key-back':''}">${n}</span>`).join('')}</div><span class="pt-lock">Lock it in</span></div></div><span class="pt-note pt-reveal">Alex’s guess is locked</span>`;
  if(kind==='guess'&&team)body=`${questionHtml()}<div class="pt-team-guesses"><div class="pt-team-guess-group red"><b>Red team</b><div><span>${avatar('av07','Alex')}<b>1.8</b></span><span>${avatar('av19','Sam')}<b>3</b></span></div></div><div class="pt-team-guess-group blue"><b>Blue team</b><div><span>${avatar('av06','Lee')}<b>1</b></span><span>${avatar('av20','Jo')}<b>4</b></span></div></div></div><span class="pt-note pt-reveal">Four guesses · two teams</span>`;
  if(kind==='chance')body=`<span class="pt-label">Second Chance · find the real answer</span>${options(team)}<span class="pt-note pt-reveal">The real answer is 2 · Sam earns +1</span>`;
  if(kind==='chance'&&team)body=body.replace('class="pt-picked"','class="pt-picked teammate"').replace('Sam’s pick','Sam · Red').replace('Sam earns +1','Sam adds +1 to Red');
  if(kind==='double')body=`${avatar('av07','Alex')}<div class="pt-own-number"><small>Your guess</small><b>1.8</b></div><span class="pt-double-action">Double Down</span><div class="pt-points pt-reveal"><span>Closest <b>+3</b></span><span>Double Down <b>+2</b></span><strong>= 5</strong></div><span class="pt-note pt-reveal">Answer: 2 · Alex was closest</span>`;
  if(kind==='double'&&team)body=body.replace('Your guess','Alex · Red').replace('Alex was closest','Alex adds 5 to Red');
  if(kind==='score')body=team
    ? `<span class="pt-label">Two teammates. One score.</span><div class="pt-team-result red"><div class="pt-team-score red" aria-label="Red team total: six points"><span>Red team</span><strong class="pt-team-final">6</strong><i class="pt-count pt-count-zero" aria-hidden="true">0</i><i class="pt-count pt-count-three" aria-hidden="true">3</i><i class="pt-count pt-count-five" aria-hidden="true">5</i></div><div class="pt-contributions"><span>${image('avatars/av07.webp','Alex')}<b>Alex +5</b><small>3 closest + 2 Double Down</small></span><span>${image('avatars/av19.webp','Sam')}<b>Sam +1</b><small>Hidden real answer</small></span></div></div><div class="pt-team-result blue"><div class="pt-team-score blue"><span>Blue team</span><strong>0</strong></div><div class="pt-team-members">${avatar('av06','Lee')}${avatar('av20','Jo')}</div></div><span class="pt-note">Highest team score wins</span>`
    : `<span class="pt-label">This round’s points</span><div class="pt-score-row winner">${image('avatars/av07.webp','Alex')}<b>Alex</b><strong>+5</strong></div><div class="pt-score-row">${image('avatars/av19.webp','Sam')}<b>Sam</b><strong>+1</strong></div><div class="pt-score-row">${image('avatars/av06.webp','Lee')}<b>Lee</b><strong>0</strong></div><span class="pt-note">Closest + Double Down · hidden answer bonus</span>`;
  return `<div class="pt-stage pt-${kind}${team?' pt-is-team':''}" data-party-example="${kind}">${team&&!['players','score'].includes(kind)?teamStrip:''}${body}</div>`;
}
