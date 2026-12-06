import {mayhemAnswerOrder,mayhemRevealTimes,mayhemLap,MAYHEM_SPIN_MS,MAYHEM_SPIN_PERIOD_MS} from './mayhem.mjs';
// The question box flies in for this long (see .mm-q-fly in mayhem.css) and the thud lands exactly when it arrives.
export const MAYHEM_LAND_MS=520;
const countdown=s=>[3000,2000,1000].map(left=>({at:Math.max(0,s.endsAt-s.startedAt-left),sound:'tick'}));
export function mayhemFeedbackPlan(s){
  if(s.stage==='reveal'){const at=mayhemRevealTimes(s);return [{at:0,sound:'answers'},...(at.losers!==null?[{at:at.losers,sound:'flair-pop'}]:[]),...(at.winner!==null?[{at:at.winner,sound:'roundwin'},{at:at.points,sound:'star'}]:[])];}
  if(s.stage==='summary')return [{at:0,sound:'swipe'},...((s.result?.entries||[]).some(e=>e.points>0)?[{at:250,sound:'tally'},{at:550,sound:'tally'},{at:850,sound:'tally'},{at:1200,sound:'tallyend'}]:[{at:400,sound:'turn'}])];
  if(s.stage==='rule')return [{at:0,sound:'star'},{at:380,sound:'flair-sparkle'}];
  // Fun little cues for the rest of the match: each lap opens with its own sound, the wheel cranks and rolls to a stop, the question whooshes in and thuds.
  if(s.stage==='intro')return [{at:0,sound:s.round===1?'start':mayhemLap(s)===3?'allin':'turn'}];
  if(s.stage==='spin'){const n=Math.max(1,s.rules?.length||1);return Array.from({length:n},(_,j)=>[{at:j*MAYHEM_SPIN_PERIOD_MS,sound:'crank'},{at:j*MAYHEM_SPIN_PERIOD_MS+MAYHEM_SPIN_MS-2300,sound:'roll'},...(j<n-1?[{at:j*MAYHEM_SPIN_PERIOD_MS+MAYHEM_SPIN_MS,sound:'star'}]:[])]).flat();}
  if(s.stage==='make')return [{at:0,sound:'turn'},...countdown(s)];
  if(s.stage==='preview')return [{at:0,sound:'swipe'},{at:MAYHEM_LAND_MS,sound:'bluff-thud'}];
  if(s.stage==='question')return countdown(s);
  if(s.stage==='locked')return [{at:0,sound:'lockin'}];
  return [];
}
// Shared-clock cues fire once, close to the matching visual; reconnects never replay a backlog.
export function createMayhemFeedback(sound){
  let key='',done=new Set();
  return {
    update(gameId,s,now,allowed){
      const next=gameId+':'+s.round+':'+s.stage;if(next!==key){key=next;done=new Set();}
      const age=now-s.startedAt;
      for(const [i,c]of mayhemFeedbackPlan(s).entries())if(!done.has(i)&&age>=c.at){done.add(i);if(allowed&&age-c.at<=400)sound(c.sound);}
    },
    clear(){key='';done.clear();}
  };
}
