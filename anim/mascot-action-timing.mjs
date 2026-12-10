// Timelines describe drawn actions, never scale or distort the character.
export function timelineFrame(steps, age) {
  let elapsed = 0;
  for (const [frame, duration] of steps) {
    elapsed += duration;
    if (age < elapsed) return frame;
  }
  return steps.at(-1)[0];
}

export function antAction(selected) {
  const bridges = Array.from({length: 4}, (_, i) => 7 + (selected - 1) * 4 + i);
  const hop = selected === 2;
  return [[0, 240], ...bridges.map(f => [f, 65]), [selected, hop ? 100 : 650],
    ...bridges.slice().reverse().map(f => [f, 65]), [0, hop ? 1900 : 1500]];
}

export function antFrame(selected, mood, age, still = false) {
  if (still) return mood === 'idle' ? 0 : selected;
  if (age < 0) return 0;
  if (mood === 'idle') {
    const beat = age % 4400;
    return beat >= 2400 && beat < 2560 ? 31 : 0;
  }
  const steps = antAction(selected);
  return timelineFrame(steps, age % steps.reduce((n, [, ms]) => n + ms, 0));
}

// Recover along the current gesture before starting a new emotional response.
export function antReturn(frame) {
  if (frame <= 0 || frame === 31) return [];
  if (frame < 7) return Array.from({length: 4}, (_, i) => 10 + (frame - 1) * 4 - i).concat(0);
  const first = 7 + Math.floor((frame - 7) / 4) * 4;
  return Array.from({length: frame - first + 1}, (_, i) => frame - i).concat(0);
}

// Existing cats, dogs and rooster art already includes takeoff and landing
// drawings. Airborne drawings get a brief apex, rather than a 1.3-second freeze.
export function familiarActionFrame(id, spec, selected, mood, age) {
  if (!['cats', 'dogs', 'rooster', 'pig'].includes(id)) return null;
  if (age < 0) return spec.idle[0];
  const rest = spec.idle[0], a = spec.count + selected * 2, b = a + 1;
  if (id === 'pig' && selected === 3) {
    // A single forward toss ends empty-handed. Chips never rewind into his hand.
    return timelineFrame([[rest, 240], ...Array.from({length: 8}, (_, i) => [18 + i, i === 7 ? Infinity : 95])], age);
  }
  const airborne = (['cats', 'dogs'].includes(id) && selected === 3) || (id === 'rooster' && selected === 4);
  const steps = [[rest, 350], [a, 90], [b, 90], [selected, airborne ? 110 : mood === 'idle' ? 300 : 650],
    [b, 90], [a, 90], [rest, 1700]];
  return timelineFrame(steps, age % steps.reduce((n, [, ms]) => n + ms, 0));
}
