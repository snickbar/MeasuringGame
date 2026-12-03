// Public rooms share the existing game renderer, but never its host writes.
export const ONLINE_DISCLOSURE='Online matches may include computer-controlled players. Computer players fill empty seats and take over when someone disconnects.';
export function createPublicParty({app,auth,signInAnonymously,room,seat,question,notify,onClosed,requestTimeoutMs=25000}) {
  let busy=false, timer=null, leaving=false;
  const owns=path=>/^rooms\/O_[a-f0-9]{18}(?:\/|$)/.test(path||'');
  const storageKey='mg_public_party';
  async function request(action,extra={}) {
    if(!auth) throw Error('Online games need a connection. Please try again.');
    const controller=new AbortController();
    const timeoutError=Error('Connecting took too long. Please check your connection and try Play Online again.');
    let timeout;
    const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>{controller.abort();reject(timeoutError);},requestTimeoutMs);});
    const connect=async()=>{
      await auth.authStateReady();
      const user=auth.currentUser||(await signInAnonymously(auth)).user;
      const token=await user.getIdToken();
      if(controller.signal.aborted) throw timeoutError;
      const response=await fetch(`https://us-central1-${app.options.projectId}.cloudfunctions.net/publicParty`,{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:JSON.stringify({data:{action,code:room(),...extra}}),signal:controller.signal});
      const body=await response.json();
      if(!response.ok||body.error) { const e=Error(body.error?.message||'Could not connect to an online game.'); e.code=body.error?.status; throw e; }
      return body.result||body.data;
    };
    try {
      return await Promise.race([connect(),deadline]);
    } catch(error) {
      if(error instanceof TypeError||error.code==='auth/network-request-failed') throw Error('Could not connect. Please check your connection and try Play Online again.');
      throw error;
    } finally { clearTimeout(timeout); }
  }
  async function tick() {
    if(busy||leaving||!owns('rooms/'+room())||document.hidden) return;
    const code=room(); busy=true;
    try { await request('tick'); const saved=readSaved(); if(saved?.code===code) localStorage.setItem(storageKey,JSON.stringify({...saved,seenAt:Date.now()})); }
    catch(e) { if(!leaving&&e.code==='FAILED_PRECONDITION'&&room()===code) { clearSaved(code);stop();onClosed(e.message); } }
    finally { busy=false; }
  }
  function stop(){clearInterval(timer);timer=null;}
  function start(){stop();leaving=false;timer=setInterval(tick,2000);}
  async function join(player,resumeCode=null){
    try {
      const result=await request('join',{player,...(resumeCode?{resumeCode}:{})});
      localStorage.setItem(storageKey,JSON.stringify({...result,seenAt:Date.now()}));return result;
    } catch(error) {if(resumeCode&&error.code==='FAILED_PRECONDITION')clearSaved(resumeCode);throw error;}
  }
  async function leave(){
    leaving=true;
    try {
      const result=await request('leave');
      if(result?.canRejoin)localStorage.setItem(storageKey,JSON.stringify({...result,seenAt:Date.now()}));
      else localStorage.removeItem(storageKey);
      stop();return result;
    } catch(e){leaving=false;throw e;}
  }
  async function write(path,value){
    const parts=path.split('/').slice(2),kind=parts[0];
    if((kind==='guesses'||kind==='picks')&&parts[1]===seat()) return request(kind==='guesses'?'guess':'pick',{value,questionKey:question()?.powerupKey});
    if(kind==='reactions'&&value) return request('reaction',{value});
    // Presence, phase, cosmetics and scores are controlled by the service.
    // Legacy renderer bookkeeping must never become a client room write.
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) void tick();});
  // Only the server knows whether another human has kept this match alive.
  function readSaved(){try{const value=JSON.parse(localStorage.getItem(storageKey)||'null');return value&&owns('rooms/'+value.code)?value:null;}catch{return null;}}
  function clearSaved(code){if(readSaved()?.code===code)localStorage.removeItem(storageKey);}
  return {owns,request,join,leave,write,start,stop,notify,
    saved:readSaved};
}
