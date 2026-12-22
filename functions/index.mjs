import {initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {onValueWritten} from 'firebase-functions/v2/database';
import {randomBytes,randomInt} from 'node:crypto';
import fs from 'node:fs';
import {reduceParty,sweepParty,publicView} from './party-engine.mjs';
import {animationMs} from './reveal-timing.mjs';
initializeApp();
const db=getDatabase(), catalog=JSON.parse(fs.readFileSync(new URL('./catalog.json',import.meta.url)));
const avatarIds=JSON.parse(fs.readFileSync(new URL('./avatar-ids.json',import.meta.url)));
const monthPacks={1:'newyear',2:'valentine',3:'stpatrick',4:'easter',5:'may',6:'june',7:'july',8:'august',9:'september',10:'halloween',11:'thanksgiving',12:'christmas'};
const random=()=>randomInt(0,1000000)/1000000;
function questions(now) {
  const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric'}).format(now));
  const pool=catalog.objects.filter(o=>!o.pack||o.pack===monthPacks[month]),used=new Set(), out=[];
  for(let i=0;i<5;i++) {
    const choices=pool.filter(o=>!used.has(o.id));
    let a=choices[Math.floor(random()*choices.length)],partners=choices.filter(o=>Math.max(o.mm,a.mm)>=1.1*Math.min(o.mm,a.mm)); // same rule as MIN_SIZE_GAP in index.html
    let b=partners[Math.floor(random()*partners.length)]; if(a.mm>b.mm) [a,b]=[b,a];
    used.add(a.id); used.add(b.id);
    const article=catalog.definite.includes(b.id)?'the':b.properNoun?'':/^([aeiou]|SUV\b)/i.test(b.name)&&!/^(uni|usb|use|usu)/i.test(b.name)?'an':'a';
    const am=a.measurement||{dimension:'length'}, bm=b.measurement||{dimension:'length'};
    const prompt=`How many ${a.plural}${am.qualifier?' ('+am.qualifier+')':''} ${catalog.types[am.dimension].adjective} is the ${catalog.types[bm.dimension].noun} of ${bm.subject||[article,b.name].filter(Boolean).join(' ')}${bm.qualifier?' ('+bm.qualifier+')':''}?`;
    // Duration is generated from the same reveal timeline by the catalog builder.
    out.push({unitId:a.id,targetId:b.id,unitName:a.name,targetName:b.name,answer:b.mm/a.mm,prompt,unitArt:0,targetArt:0,animationMs:animationMs(a,b)});
  }
  return out;
}
function player(input) {
  const p=input||{}, name=String(p.name||'Player').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,24)||'Player';
  if(!avatarIds.includes(p.avatar)) throw new Error('Choose an available avatar.');
  const out={name,avatar:p.avatar,flair:'classic',lvl:Math.max(1,Math.min(10000,Number(p.lvl)||1))};
  for(const key of ['playerFrame','avatarColor','avatarSticker','avatarAura','nameColor']) {
    const v=p[key]; if(typeof v==='string'&&v.length<100&&/^[\w:#. -]+$/.test(v)||key==='playerFrame'&&Number.isInteger(v)&&v>=0&&v<10000) out[key]=v;
  }
  return out;
}
const deps={random,questions,player,avatarIds,reactions:JSON.parse(fs.readFileSync(new URL('./reactions.json',import.meta.url))),id:()=> 'O_'+randomBytes(9).toString('hex')};
const actions=new Set(['join','tick','ready','extend','guess','pick','leave','reaction']);
export const publicParty=onCall({region:'us-central1',maxInstances:4,timeoutSeconds:30,memory:'256MiB'},async request=>{
  if(!request.auth) throw new HttpsError('unauthenticated','Please reconnect and try again.');
  const data=request.data||{};
  if(!actions.has(data.action)) throw new HttpsError('invalid-argument','Unknown online action.');
  if(data.resumeCode!==undefined&&!/^O_[a-f0-9]{18}$/.test(data.resumeCode)) throw new HttpsError('invalid-argument','Invalid saved online game.');
  if(JSON.stringify(data).length>2500) throw new HttpsError('invalid-argument','Request is too large.');
  // Anonymous identities are real signed Firebase identities, not a supplied device ID.
  const now=Date.now(), uid=request.auth.uid, join=data.action==='join';
  if(!join && !/^O_[a-f0-9]{18}$/.test(data.code||'')) throw new HttpsError('invalid-argument','Missing online game.');
  let result, failure;
  const path=join?'publicMatchState':'publicMatchState/games/'+data.code;
  const tx=await db.ref(path).transaction(value=>{
    result=undefined;
    // A resume must also warm the root transaction's empty local cache before
    // deciding that a saved game has ended (new joins naturally retried writes).
    if(join&&data.resumeCode&&!value) { failure='That online game has ended. Start a new online game.'; return null; }
    // A cold Admin SDK transaction first sees its empty local cache. Returning
    // null submits the empty hash, so the database sends the real game and
    // retries; aborting here incorrectly reports an existing game as closed.
    if(!join&&!value) { failure='This online game has closed. Join a new game.'; return null; }
    try {
      const state=join?value:{games:value?{[data.code]:value}:{},version:value?.version||0};
      const next=reduceParty(state,uid,data,now,deps); result=next.result; failure=null;
      return join?next.state:next.state.games[data.code]||null;
    }
    catch(e) { failure=e.message; return; }
  },undefined,false);
  if(!tx.committed||!result) throw new HttpsError('failed-precondition',failure||'Please try again.');
  // Make membership readable before returning; sequence guards reject stale projections.
  await publishRoom(result.code); return result;
});
async function publishRoom(code) {
  const game=(await db.ref('publicMatchState/games/'+code).get()).val();
  // A tombstone prevents an older trigger delivery from reviving a closed view.
  const next=game?publicView({games:{[code]:game}}).rooms[code]:{_serviceVersion:Date.now(),phase:'ended'};
  await db.ref('publicViews/rooms/'+code).transaction(old=>!old||old._serviceVersion<next._serviceVersion?next:undefined,undefined,false);
}
export const publicPartyProjection=onValueWritten({ref:'/publicMatchState/games/{code}',region:'us-central1'},event=>publishRoom(event.params.code));
export const publicPartyCleanup=onSchedule({schedule:'every 1 minutes',region:'us-central1',maxInstances:1},async()=>{
  const now=Date.now();
  const tx=await db.ref('publicMatchState').transaction(state=>state?sweepParty(state,now,deps):null,undefined,false);
  if(tx.committed) await Promise.all(Object.keys(tx.snapshot.val()?.games||{}).map(publishRoom));
});
