import assert from 'node:assert/strict';
import {matchPair, teamBoost, stackWinner, narrowSide} from '../anim/multiplayer-moments.mjs';

const players = {a:{team:'red'}, b:{team:'blue'}, c:{team:'red'}, d:{team:'red'}};
const order = Object.keys(players).map(playerId => ({playerId, guess:3.6}));
const match = (start,end,settings) => matchPair(order,start,end,players,settings);
const teams = {mode:'teamvteam'};
assert.equal(match(0,1), undefined);
assert.deepEqual(match(1,2), {previous:'a',id:'b',team:false});
assert.equal(match(2,4), undefined);
assert.equal(match(0,4,{solo:true}), undefined);
assert.equal(match(0,4,{mode:'teamworlds'}), undefined);
assert.equal(match(0,2,teams), undefined);
assert.deepEqual(match(0,4,teams), {previous:'a',id:'c',team:true});
assert.equal(match(3,4,teams), undefined);
assert.equal(matchPair([{playerId:'a',guess:2,adjustedGuess:3},{playerId:'b',guess:3}],0,2,players), undefined);
assert.equal(matchPair(order.map(e=>({...e,guess:null})),0,4,players), undefined);

const perfect = {playerId:'a',accuracyPercent:100};
const boost = accuracyPercent => teamBoost([perfect,{playerId:'b',accuracyPercent}]);
assert.equal(boost(90),false);
assert.equal(boost(90.01),true);
assert.equal(boost(null),false);
assert.equal(teamBoost([perfect]),false);
assert.equal(teamBoost([perfect,perfect]),false);

const game = {seats:['a','b'], startChips:{a:25,b:55}, ante:10,
  result:{winners:['a'],payouts:{a:50},share:100}};
assert.equal(stackWinner(game),'a');
assert.equal(stackWinner({...game,ante:11}),undefined);
assert.equal(stackWinner({...game,startChips:{a:26,b:55}}),undefined);
assert.equal(stackWinner({...game,startChips:{a:25,b:25}}),undefined);
assert.equal(stackWinner({...game,result:{winners:['b'],share:150}}),undefined);
assert.equal(stackWinner({...game,result:{winners:['a','b'],share:150}}),undefined);
assert.equal(stackWinner({...game,result:{winners:['a'],payouts:{a:40},share:100}}),undefined);

const side = (low,high,passed=true) => narrowSide({passed,low,high},100);
assert.equal(side(97,110),-1);
assert.equal(side(90,103),1);
assert.equal(side(96,104),0);
assert.equal(side(97,102,false),0);
assert.equal(side(101,102),0);
assert.equal(side(null,102),0);
assert.equal(narrowSide({passed:true,low:2.91,high:4},3),-1);
console.log('Multiplayer celebration conditions passed.');
