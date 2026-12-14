// The robot comments on each revealed paper. Finish each action, then make a
// brief transition from its held pose if a newer reaction is queued.
import {ROBOT_REACTIONS as REACTIONS, ROBOT_TARGETS, ROBOT_CHEER_HOLD, ROBOT_DANCE_HOLD, ROBOT_MISS_HOLD, ROBOT_THOUGHTFUL_HOLD, robotAction, robotOutcome} from './robot-action-timing.mjs';
import {installRobotArt,playRobotFrames,preloadQuickRobot,robotFrame} from './quick-robot-art.mjs';
// Look toward the answer, check the card, then relax. [frame, hold in ms].
export const IDLE_STORY = [
  [0,380],[6,100],[2,420],[71,115],[68,135],[2,220],[6,100],[0,440],
  [69,90],[3,380],[70,125],[3,180],[69,90],[0,670],
  [4,125],[5,350],[4,125],[0,600],[1,140],[0,820],
];
const OUTCOME_HOLDS={
  'win-cheer':ROBOT_CHEER_HOLD,'win-dance':ROBOT_DANCE_HOLD,
  'soso-shrug':ROBOT_THOUGHTFUL_HOLD,'soso-scratch':ROBOT_THOUGHTFUL_HOLD,
  'lose-slump':ROBOT_MISS_HOLD,'lose-sheepish':ROBOT_MISS_HOLD,
};
export const robotStillFrame = id => ROBOT_TARGETS[id] || 0;

// What the robot says about YOUR guess on the round summary (Quick is a single-player game), by accuracy.
export const ROBOT_SAYINGS = [
  [100, ["Beep boop: PERFECT!", "Calculations confirm: flawless!", "100%! My circuits are dancing!", "Bullseye. Beep!", "Are you a robot too? Respect."]],
  [90, ["So close! Beep boop!", "Almost perfect! My sensors tingle.", "Within the margin. Nice!", "Scanning... impressive!", "So close I almost blew a fuse."]],
  [70, ["Nice guess! Beep!", "Solid reading, human!", "Systems say: good job.", "Processing... that is respectable.", "Beep! Upgrading you to decent."]],
  [40, ["Hmm, in the neighborhood.", "Recalibrating... a bit off.", "Warm. My sensors say warm.", "Not bad, not great. Beep.", "My oil can says: meh."]],
  [0, ["Error! Way off, human!", "Does not compute!", "Beep... that guess drifted.", "Rebooting hope for next round.", "Was that a guess or a sneeze? Beep."]],
];
export function robotSaying(accuracy, random = Math.random) {
  const list = ROBOT_SAYINGS.find(([min]) => accuracy >= min)[1];
  return list[Math.floor(random() * list.length)];
}
export const robotTier = (accuracy) => accuracy >= 60 ? "win" : accuracy >= 40 ? "soso" : "lose";

// Tier of the paper at `index` of `order` (worst first, winner last): the bottom third is upset, the middle third so-so, the top third (and the winner) happy.
// Alone at the table there is nothing to compare, so the accuracy decides.
export function robotTierByPlace(index, count, accuracy = 0) {
  if (count <= 1) return robotTier(accuracy);
  const pos = index / (count - 1);
  return pos < 0.34 ? "lose" : pos < 0.67 ? "soso" : "win";
}

export function robotLocalOutcome(order, playerId) {
  const row=order.find(entry=>entry.playerId===playerId);
  if(!row) return null;
  const accuracy=Number(row.accuracyPercent)||0;
  const won=row.isClosest??(row===order.at(-1)&&order.length>1);
  const tier=won||accuracy>=90?'win':accuracy>=40?'soso':'lose';
  return {tier,forced:tier==='win'?'win-dance':accuracy<25?'lose-slump':null};
}

// Random one of the tier's two complete gestures, never repeating `last` (the id he played most recently).
export function pickRobotReaction(tier, last, random = Math.random) {
  const pool = REACTIONS[tier].filter(([id]) => id !== last);
  return pool[Math.floor(random() * pool.length)];
}

// hud: the fixed game container the robot is added to (nothing in it clips, so he can overlap the question board).
// cardFor(): the TOP score card element (or null). reduceMotion(): true when animation should be skipped.
export function createQuickRobot({ hud, cardFor, reduceMotion = () => false }) {
  let el = null, sprite = null, sayEl = null, sayKey = null, raf = 0, standKey = null, reactKey = null, last = null, stopMotion, reactTimer = 0, held = false, seen = 0;
  let playing=false,pending=null,localFinished=false;

  function build() {
    el = document.createElement("div");
    el.className = "qr-robot";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="qr-pop"><i class="qr-sprite"></i></div>';
    sprite = el.querySelector(".qr-sprite");
    installRobotArt(sprite);
    hud.appendChild(el);
    void preloadQuickRobot();
  }

  function stopFrames() {stopMotion?.();playing=false;}
  function holdPose(steps,key,delay=0) {
    stopMotion=playRobotFrames({el:sprite,steps,delay,onEnd:()=>holdPose(steps,key),stopped:()=>{
      if(standKey!==key)return true;
      if(!reduceMotion())return false;
      robotFrame(sprite,robotStillFrame(el.dataset.reaction));
      return true;
    }});
  }

  // Keep him on the card's top edge: the card moves while the scores re-sort and while the column scrolls, and he scrolls with it.
  function place() {
    raf = 0;
    if (!el || standKey === null) return;
    const card = cardFor();
    let off = true;
    if (card && card.isConnected) {
      const board = hud.querySelector(".question-prompt");
      const c = card.getBoundingClientRect(), h = hud.getBoundingClientRect();
      const w = el.offsetWidth, ht = el.offsetHeight;
      const x = Math.round(Math.max(0,Math.min(h.width-w,c.left+c.width/2-h.left-w/2)));
      // The drawn soles sit at y=238 in the 255px atlas canvas. Anchor those
      // soles, rather than the transparent margin, to the player's card.
      const y = Math.round(c.top-h.top-ht+ht*17/255);
      if (el._x !== x || el._y !== y) { el.style.transform = `translate(${x}px, ${y}px)`; el._x = x; el._y = y; }
      // His bubble takes the room between the question board and the screen edge (never narrower than 84px, never wider than 140px).
      if (sayEl && board) { const room = el.getBoundingClientRect().right - 2 - board.getBoundingClientRect().right - 8; sayEl.style.maxWidth = Math.round(Math.max(84, Math.min(140, room))) + "px"; }
      // He only steps out once his feet are above the question board (he would be up in the header) or below the score column.
      const colBottom = card.parentElement ? card.parentElement.getBoundingClientRect().bottom : h.bottom;
      off = held || (board && c.top < board.getBoundingClientRect().top) || c.top > colBottom - 4;
    }
    el.classList.toggle("off", off);
    raf = requestAnimationFrame(place);
  }

  function hide() {
    clearTimeout(reactTimer); stopFrames();
    standKey = reactKey = null; held = false; seen = 0; pending=null;localFinished=false;
    cancelAnimationFrame(raf); raf = 0;
    if (el) { el.classList.remove("on", "reacting"); el.classList.add("off"); }
    say(null);
  }

  // A speech bubble above him (once per key; the same words stay for the whole summary). say(null) removes it.
  function say(key, text = "") {
    if (key === null || !text) { if (sayEl) { sayEl.remove(); sayEl = null; } sayKey = null; return; }
    if (!el || sayKey === key) return;
    sayKey = key;
    if (sayEl) sayEl.remove();
    sayEl = document.createElement("div");
    sayEl.className = "qr-say";
    sayEl.textContent = text;
    el.appendChild(sayEl);
  }

  // Waiting pose for the whole reveal. key: one value per round.
  function stand(key, hold = false) {
    if (standKey === key) return;
    hide();
    standKey = key; seen = 0;
    if (!el) build();
    el.dataset.reaction = reduceMotion()?'idle':'idle-sheet';
    robotFrame(sprite,0);
    if(!reduceMotion())holdPose(IDLE_STORY,key,750);
    el.classList.remove("reacting", "on");
    held = !!hold;
    if (!held) { void el.offsetWidth; el.classList.add("on"); } // he slides in from the right once, when he first appears
    el.classList.toggle("still", !!reduceMotion());
    raf = requestAnimationFrame(place);
  }

  // Hide him in place (he keeps his spot, and does NOT slide in again when he comes back) while a full-screen scene covers the board.
  function setHeld(on) {
    held = !!on;
    if (!held && el && standKey !== null && !el.classList.contains("on")) { void el.offsetWidth; el.classList.add("on"); }
  }

  function perform(tier,wanted,forced=null) {
    if(!wanted())return;
    const settle=robotOutcome(Number(sprite.dataset.pose));
    const id=forced ?? pickRobotReaction(tier,last)[0];
    last=id;stopFrames();el.dataset.reaction=id;el.classList.add('reacting');
    if(reduceMotion()){robotFrame(sprite,robotStillFrame(id));return;}
    playing=true;
    const key=standKey;
    stopMotion=playRobotFrames({el:sprite,steps:[...settle,...robotAction(id)],stopped:()=>{
      if(standKey!==key)return true;
      if(!reduceMotion())return false;
      pending=null;robotFrame(sprite,robotStillFrame(id));playing=false;return true;
    },onEnd:()=>{
      playing=false;
      const queued=pending;pending=null;
      if(queued?.wanted()){perform(queued.tier,queued.wanted,queued.forced);return;}
      holdPose(OUTCOME_HOLDS[id],key);
    }});
  }

  // A short beat follows the paper flip. While an action is playing, retain
  // only the latest requested response and finish the current landing/settle.
  function playTier(tier, wanted, forced=null) {
    clearTimeout(reactTimer);
    reactTimer = setTimeout(() => { // once the paper has finished flipping
      if (!wanted()) return;
      if(playing){pending={tier,wanted,forced};return;}
      perform(tier,wanted,forced);
    }, 300);
  }

  // A reaction to one accuracy (0-100), once per round. (Kept for the layout tests; the game uses sync().)
  function react(key, accuracy) {
    if (standKey !== key) stand(key);
    if (reactKey === key) return;
    reactKey = key;
    playTier(robotTier(accuracy), () => reactKey === key, accuracy>=60?'win-dance':accuracy<25?'lose-slump':null);
  }

  // Reveal and summary share one local outcome per round.
  function finish(key,order,playerId) {
    if(standKey!==key)stand(key);
    if(localFinished)return;
    const result=robotLocalOutcome(order,playerId);
    if(!result)return;
    localFinished=true;reactKey=key;
    playTier(result.tier,()=>standKey===key,result.forced);
  }

  // While papers flip, react to the newest fully revealed paper. The final
  // hold matches the local result, even when the summary opens early.
  function sync(key, order, revealIndex, playerId) {
    if (standKey !== key) stand(key);
    if(playerId&&order.length&&revealIndex>=order.length){finish(key,order,playerId);return;}
    if(localFinished)return;
    if (revealIndex <= seen) return;
    seen = revealIndex;
    const index = revealIndex - 1; // the paper that was just revealed
    const accuracy=Number(order[index]?.accuracyPercent)||0;
    const tier=robotTierByPlace(index,order.length,accuracy);
    reactKey = key; // the waiting story stops for good this round
    const forced=tier==='win'&&index===order.length-1?'win-dance':tier==='lose'&&accuracy<25&&last!=='lose-slump'?'lose-slump':null;
    playTier(tier, () => standKey === key && seen === revealIndex, forced);
  }

  return { stand, react, sync, finish, hide, say, hold: setHeld, get reaction() { return el?.dataset.reaction || null; }, get reacting() { return !!el && el.classList.contains("reacting"); } };
}
