// The robot comments on each revealed paper. Reactions finish at rest before
// the latest pending response starts; he never snaps between two body poses.
import {ROBOT_REACTIONS as REACTIONS, ROBOT_TARGETS, ROBOT_FRAME_COUNT, robotAction} from './robot-action-timing.mjs';
const IDLE = ["idle", ROBOT_FRAME_COUNT];
// Waiting and outcomes share the SAME rigid head/torso/feet and neutral frame.
// Only the expression and articulated arms change. [frame, hold in ms].
export const IDLE_STORY = [
  [0,1800],[1,150],[0,1100],[2,750],[0,250],[3,750],[0,1300],
  [4,130],[5,350],[4,130],[0,1700],[1,150],[0,1500],
];
const IDLE_SHEET = ["idle-sheet", ROBOT_FRAME_COUNT];
export const robotStillFrame = id => ROBOT_TARGETS[id] || 0;
const ART = () => 'anim/mode-mascots/quick-robot-react-v7.webp';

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

// Random one of the tier's two complete gestures, never repeating `last` (the id he played most recently).
export function pickRobotReaction(tier, last, random = Math.random) {
  const pool = REACTIONS[tier].filter(([id]) => id !== last);
  return pool[Math.floor(random() * pool.length)];
}

// hud: the fixed game container the robot is added to (nothing in it clips, so he can overlap the question board).
// cardFor(): the TOP score card element (or null). reduceMotion(): true when animation should be skipped.
export function createQuickRobot({ hud, cardFor, reduceMotion = () => false }) {
  let el = null, sprite = null, sayEl = null, sayKey = null, raf = 0, standKey = null, reactKey = null, last = null, stepTimer = 0, idleTimer = 0, reactTimer = 0, held = false, seen = 0;
  let playing=false,pending=null,currentFrame=0;

  function build() {
    el = document.createElement("div");
    el.className = "qr-robot";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="qr-pop"><i class="qr-sprite"></i></div>';
    sprite = el.querySelector(".qr-sprite");
    hud.appendChild(el);
    // Fetch the shared reaction bank while his entrance/idle is playing.
    const art=new Image();art.src=ART('win-cheer');void art.decode().catch(()=>{});
  }

  function setFrame(i, frames) { currentFrame=i; sprite.style.backgroundPosition = frames > 1 ? `${(i / (frames - 1)) * 100}% 0` : "0 0"; sprite.dataset.pose=String(i); }
  function setStrip(id, frames, first=0) {
    sprite.style.setProperty("--n", String(frames));
    sprite.style.backgroundImage = `url(${ART(id)})`;
    el.dataset.reaction = id;
    setFrame(first, frames);
  }
  function stopFrames() { clearTimeout(stepTimer); clearTimeout(idleTimer); stepTimer = idleTimer = 0; playing=false; }
  // the waiting story: step through IDLE_STORY until his reaction starts (or he is hidden)
  function playIdle(key) {
    let i = 0;
    const next = () => {
      if (standKey !== key || reactKey === key) return;
      const [pose, ms] = IDLE_STORY[i % IDLE_STORY.length];
      setFrame(pose, IDLE_SHEET[1]);
      i++;
      idleTimer = setTimeout(next, ms);
    };
    idleTimer = setTimeout(next, 1300); // after he has slid in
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
    standKey = reactKey = null; held = false; seen = 0; pending=null;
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
    if (reduceMotion()) setStrip(IDLE[0], IDLE[1]); else { setStrip(IDLE_SHEET[0], IDLE_SHEET[1]); setFrame(0, IDLE_SHEET[1]); playIdle(key); }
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
    // Finish a quiet idle arm lift before starting an outcome. Resetting an
    // interrupted lift straight to frame 0 caused a visible hand/arm snap.
    const from=el.dataset.reaction?.startsWith('idle')&&[4,5].includes(currentFrame)?currentFrame:0;
    const settle=from===5?[[5,60],[4,100],[0,90]]:from===4?[[4,60],[0,90]]:[];
    const [id,frames]=forced ? [forced,ROBOT_FRAME_COUNT] : pickRobotReaction(tier,last);
    last=id;stopFrames();setStrip(id,frames,from);el.classList.add('reacting');
    if(reduceMotion()){setFrame(robotStillFrame(id),frames);return;}
    playing=true;
    const steps=[...settle,...robotAction(id)],key=standKey;
    let i=0;
    const next=()=>{
      if(standKey!==key)return;
      if(reduceMotion()){setFrame(robotStillFrame(id),frames);playing=false;return;}
      if(i<steps.length){const [frame,ms]=steps[i++];setFrame(frame,frames);stepTimer=setTimeout(next,ms);return;}
      playing=false;
      const queued=pending;pending=null;
      if(queued?.wanted()){perform(queued.tier,queued.wanted,queued.forced);return;}
      // Remain in this bank's neutral pose, with occasional drawn blinking.
      // No loop reset from a sad compressed body to a tall happy one.
      const blink=()=>{if(standKey!==key||playing)return;setFrame(1,ROBOT_FRAME_COUNT);idleTimer=setTimeout(()=>{if(standKey!==key||playing)return;setFrame(0,ROBOT_FRAME_COUNT);idleTimer=setTimeout(blink,2600);},150);};
      idleTimer=setTimeout(blink,1800);
    };
    next();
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
    playTier(robotTier(accuracy), () => reactKey === key, accuracy>=60?'win-dance':null);
  }

  // Call on every render of the reveal: `order` worst-first, `revealIndex` = papers completely revealed so far (flair included).
  // He reacts to EVERY paper as it is revealed, whoever's it is: upset for the worst, so-so for the middle, happy for the best.
  function sync(key, order, revealIndex) {
    if (standKey !== key) stand(key);
    if (revealIndex <= seen) return;
    seen = revealIndex;
    const index = revealIndex - 1; // the paper that was just revealed
    const tier = robotTierByPlace(index, order.length, Number(order[index]?.accuracyPercent) || 0);
    reactKey = key; // the waiting story stops for good this round
    // The final, best paper always gets the full classic robot dance.
    playTier(tier, () => standKey === key && seen === revealIndex, tier==='win'&&index===order.length-1?'win-dance':null);
  }

  return { stand, react, sync, hide, say, hold: setHeld, get reaction() { return el?.dataset.reaction || null; }, get reacting() { return !!el && el.classList.contains("reacting"); } };
}
