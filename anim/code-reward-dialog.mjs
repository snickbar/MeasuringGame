// Checking a code only previews it. The supplied claim callback is the only
// path that can award a reward, and one preview keeps one receipt across retries.
export function createCodeRewardDialog({doc=document,onClaimed=()=>{}}={}){
  const el=doc.createElement('dialog');el.id='code-reward-dialog';
  el.setAttribute('aria-labelledby','code-reward-title');
  el.innerHTML=`<form method="dialog"><span class="crd-eyebrow">CODE REWARD</span><h2 id="code-reward-title">Your reward is ready</h2>
    <p class="crd-code" data-code></p><div class="crd-reward" data-coin-source><img src="icons/coin-v2.webp" alt=""><div><strong data-coins></strong><span>coins</span></div></div>
    <p class="crd-note">Tap Claim to add these coins to your pouch.</p>
    <label class="crd-test" hidden><input type="checkbox" data-repeat><span>Repeat THANKYOU on this device<small>Temporary testing option</small></span></label>
    <p class="crd-status" role="status" aria-live="polite"></p>
    <button type="button" class="crd-claim" data-claim>Claim</button><button type="button" class="crd-cancel" data-cancel>Not now</button></form>`;
  doc.body.append(el);
  const get=s=>el.querySelector(s),button=get('[data-claim]'),cancel=get('[data-cancel]'),repeat=get('[data-repeat]'),status=get('.crd-status');
  let pending=null,busy=false;
  function render(){
    if(!pending)return;
    button.disabled=busy||(pending.used&&!repeat.checked);cancel.disabled=busy;repeat.disabled=busy;
    button.textContent=busy?'Claiming…':`Claim ${pending.coins.toLocaleString()} coins`;
    el.setAttribute('aria-busy',String(busy));
  }
  repeat.addEventListener('change',()=>{
    if(!pending)return;
    pending.onRepeat?.(repeat.checked);
    status.textContent=pending.used&&!repeat.checked?"You've already claimed this code. Enable the temporary testing option to try it again.":'';render();
  });
  button.addEventListener('click',async()=>{
    if(busy||!pending||button.disabled)return;
    const current=pending;busy=true;status.textContent='';render();
    try{
      const result=await current.claim({repeatForTesting:current.allowRepeat&&repeat.checked,claimId:current.claimId});
      if(!['ok','already-claimed'].includes(result))throw Error("You've already claimed this code.");
      busy=false;el.close('claimed');onClaimed({...current,status:result});
    }catch(err){status.textContent=err?.message||'Could not claim. Please try again.';busy=false;render();}
  });
  cancel.addEventListener('click',()=>{if(!busy)el.close('cancel');});
  el.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  el.addEventListener('close',()=>{if(!el.open){pending=null;busy=false;}});
  return {
    get open(){return el.open;},
    show({code,coins,claim,allowRepeat=false,repeatEnabled=false,used=false,onRepeat}){
      if(el.open)return;
      pending={code,coins,claim,allowRepeat,used,onRepeat,claimId:crypto.randomUUID()};busy=false;
      get('[data-code]').textContent=code;get('[data-coins]').textContent='+'+coins.toLocaleString();
      get('.crd-test').hidden=!allowRepeat;repeat.checked=allowRepeat&&repeatEnabled;
      status.textContent=used&&!repeat.checked?"You've already claimed this code. Enable the temporary testing option to try it again.":'';
      render();el.showModal();(button.disabled?repeat:button).focus({preventScroll:true});
    }
  };
}
