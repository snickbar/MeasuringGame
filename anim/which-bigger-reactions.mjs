const poses = {
  pick: { elephant: ["breath", "proud", "focused"], mouse: ["waiting", "breath", "focused"] },
  danger: { elephant: ["nervous", "breath", "focused"], mouse: ["nervous", "waiting", "focused"] },
  idle: { elephant: ["waiting", "relaxed", "proud"], mouse: ["waiting", "relaxed", "focused"] },
  tight: { elephant: ["focused", "waiting", "breath"], mouse: ["focused", "nervous", "waiting"] },
  streak: { elephant: ["proud", "relaxed", "focused"], mouse: ["proud", "relaxed", "waiting"] },
  easy: { elephant: ["relaxed", "", "waiting"], mouse: ["relaxed", "", "proud"] },
  neutral: { elephant: ["", "relaxed", "focused"], mouse: ["", "relaxed", "waiting"] },
};

export const wbPoseArt = [...new Set(Object.values(poses).flatMap(pair => Object.values(pair).flat()))];
export const wbBlinkSrc = (animal, pose) => `icons/mascot-${animal}${pose ? '-' + pose : ''}-blink.webp`;

export function createWbReactionPicker(random = Math.random) {
  const last = new Map(),bags=new Map();
  return (key, choices) => {
    const channel=key+':'+JSON.stringify(choices);let bag=bags.get(channel);if(!bag?.length){bag=[...new Set(choices)];bags.set(channel,bag);}
    const options = bag.filter(choice => choice !== last.get(key));
    const pool = options.length ? options : bag;
    const choice = pool[Math.min(pool.length-1,Math.floor(random() * pool.length))];bag.splice(bag.indexOf(choice),1);
    last.set(key, choice);
    return choice;
  };
}

export function wbReactionPose(pick, animal, state) {
  return pick(animal, poses[state][animal]);
}

