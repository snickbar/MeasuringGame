import assert from 'node:assert/strict';
import { BUILT_IN_CODES, normalizeCode, codeReward, resolveCode, applyRedeem } from '../anim/redeem-codes.mjs';

assert.equal(BUILT_IN_CODES.THANKYOU.coins, 100, 'THANKYOU gives 100 coins');
assert.equal(normalizeCode(' thank-you '), 'THANKYOU', 'case, spaces and dashes are ignored');
assert.equal(normalizeCode(null), '');
assert.equal(normalizeCode('a'.repeat(50)).length, 20);

assert.deepEqual(resolveCode('THANKYOU', null), { coins: 100 });
assert.equal(resolveCode('NOPE', null), null, 'unknown code');
assert.deepEqual(resolveCode('SPRING', { coins: 250 }), { coins: 250 }, 'database code');
assert.equal(resolveCode('toString', null), null, 'object prototype names are not codes');
assert.equal(resolveCode('SPRING', { coins: 250, expires: 1000 }, 2000), null, 'expired');
assert.deepEqual(resolveCode('SPRING', { coins: 250, expires: 3000 }, 2000), { coins: 250 }, 'not yet expired');
assert.equal(resolveCode('SPRING', { coins: 250, active: false }), null, 'switched off');
for (const bad of [0, -5, 2.5, '12abc', 1e9, null, undefined]) assert.equal(codeReward({ coins: bad }), null, 'bad coins ' + bad);

const p = { coins: 40, redeemedCodes: { OLD: 1 } };
const first = applyRedeem(p, 'THANKYOU', { coins: 100 }, 777);
assert.equal(first.status, 'ok');
assert.equal(first.profile.coins, 140);
assert.deepEqual(first.profile.redeemedCodes, { OLD: 1, THANKYOU: 777 });
assert.equal(p.coins, 40, 'input profile untouched');
const again = applyRedeem(first.profile, 'THANKYOU', { coins: 100 }, 888);
assert.equal(again.status, 'used', 'second try is refused');
assert.equal(again.profile.coins, 140, 'no second payment');
assert.equal(applyRedeem({}, 'THANKYOU', { coins: 100 }, 1).profile.coins, 100, 'works on an empty profile');
const testOptions={repeatForTesting:true,claimId:'preview-1'};
const test=applyRedeem(first.profile,'THANKYOU',{coins:100},900,testOptions);
assert.equal(test.profile.coins,240,'Opt-in THANKYOU testing can repeat');
assert.equal(applyRedeem(test.profile,'THANKYOU',{coins:100},901,testOptions).status,'already-claimed','Retry of the same preview never pays twice');
const nextTest=applyRedeem(test.profile,'THANKYOU',{coins:100},902,{repeatForTesting:true,claimId:'preview-2'});
assert.equal(nextTest.profile.coins,340,'A new explicit preview can claim again');
assert.equal(applyRedeem(nextTest.profile,'THANKYOU',{coins:100},903,{claimId:'preview-3'}).status,'used','Turning testing off restores the normal limit');
assert.equal(applyRedeem(first.profile,'THANKYOU',{coins:100},903,{repeatForTesting:true,claimId:'bad/id'}).status,'used','Repeat requires a valid receipt');
const spring=applyRedeem({coins:0},'SPRING',{coins:50},900,{claimId:'spring-1'});
assert.equal(applyRedeem(spring.profile,'SPRING',{coins:50},901,{repeatForTesting:true,claimId:'spring-2'}).status,'used','Other codes cannot use the test exception');
assert.equal(applyRedeem(spring.profile,'SPRING',{coins:50},902,{claimId:'spring-1'}).status,'already-claimed','Normal reward previews also survive a lost response');
console.log('PASS: redeem codes - normalising, built-in and database codes, expiry, one use per account.');
