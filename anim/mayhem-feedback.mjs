import {mayhemAnswerOrder} from './mayhem.mjs';
export function mayhemFeedbackPlan(s){
  if(s.stage==='reveal')return [{at:0,sound:'answers'},...mayhemAnswerOrder(s).map((e,i)=>({at:i*1800+200,sound:i===0&&e.closest?'roundwin':'cardflip'}))];
  if(s.stage==='summary')return [{at:0,sound:'swipe'},...((s.result?.entries||[]).some(e=>e.points>0)?[{at:250,sound:'tally'},{at:550,sound:'tally'},{at:850,sound:'tally'},{at:1200,sound:'tallyend'}]:[{at:400,sound:'turn'}])];
  if(s.stage==='rule')return [{at:0,sound:'star'}];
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
