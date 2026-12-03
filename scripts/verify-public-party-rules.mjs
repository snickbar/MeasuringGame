import assert from 'node:assert/strict';
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(host&&/^(127\.0\.0\.1|localhost):/.test(host),'Local emulator only');
const ns='demo-db-rules-default-rtdb',b64=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const token=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({uid,user_id:uid,sub:uid,iat:1,exp:4102444800,firebase:{sign_in_provider:'anonymous',identities:{}}})}.`;
async function req(method,path,body,uid,admin=false){
 const r=await fetch(`http://${host}/${path}.json?ns=${ns}`+(uid?'&auth='+token(uid):''),{method,headers:admin?{Authorization:'Bearer owner'}:{},body:body===undefined?undefined:JSON.stringify(body)});
 return {ok:r.ok,status:r.status,body:await r.json()};
}
const code='O_000000000000000001',path='publicViews/rooms/'+code;
assert((await req('PUT','publicViews',{version:1,access:{[code]:{alice:true,bob:true}},rooms:{[code]:{phase:'question',players:{p_a:{name:'Sam',score:0}},currentQuestion:{prompt:'Test'}}}},undefined,true)).ok);
assert((await req('PUT','publicMatchState',{games:{[code]:{questions:[{answer:10}],members:{alice:{seat:'p_a'},bob:{seat:'p_b'}}}}},undefined,true)).ok);
assert((await req('GET',path,undefined,'alice')).ok,'member reads own game');
assert((await req('GET',path+'/players',undefined,'bob')).ok,'other member reads cards');
for(const [label,method,p,body,uid] of [
 ['signed out','GET',path,undefined,undefined],['stranger','GET',path,undefined,'eve'],
 ['all rooms','GET','publicViews/rooms',undefined,'alice'],['private state','GET','publicMatchState',undefined,'alice'],
 ['private question','GET','publicMatchState/games/'+code+'/questions',undefined,'alice'],
 ['membership map','GET','publicViews/access',undefined,'alice'],
 ['grant self membership','PUT','publicViews/access/'+code+'/eve',true,'eve'],
 ['edit own score','PUT',path+'/players/p_a/score',99,'alice'],
 ['write guess directly','PUT',path+'/guesses/p_a',10,'alice'],
 ['change phase','PATCH',path,{phase:'final'},'alice'],['delete room','DELETE',path,undefined,'alice'],
 ['replace projection','PUT','publicViews',{rooms:{}},'alice'],['write server state','PUT','publicMatchState',{},'alice']
])assert(!(await req(method,p,body,uid)).ok,label+' must be refused');
assert((await req('PUT','publicMatchState/games/'+code+'/members/alice/left',true,undefined,true)).ok);
assert(!(await req('GET',path,undefined,'alice')).ok,'leaving revokes access');
assert((await req('PATCH','publicMatchState/games/'+code,{room:{phase:'question'},members:{alice:{seat:'p_a',left:true,canRejoin:true},bob:{seat:'p_b'}}},undefined,true)).ok);
assert((await req('GET',path,undefined,'alice')).ok,'reserved owner can read their resumable game');
assert(!(await req('PUT','publicMatchState/games/'+code+'/members/eve',{seat:'p_a',canRejoin:true},'eve')).ok,'stranger cannot grant a reserved seat');
assert((await req('PUT','publicMatchState/games/'+code+'/room/phase','final',undefined,true)).ok);
assert(!(await req('GET',path,undefined,'alice')).ok,'departed reservation expires at final');
console.log('Public Party database rules: membership isolation, hidden answers and denied client mutations passed.');
