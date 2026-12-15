// When to ask for a Google Play review (decided December 14, 2026). Google's own review card can only be requested, never
// forced: Google shows it at most about once a month per player and may show nothing, so we ask rarely and only at a good moment.
// Rules: at least 5 finished games and 2 days since first opening the game; only right after a game the player did well in;
// then at least 30 days and 10 more games before asking again; never more than 3 times; never again once they tapped
// "Rate Size Em Up!" in Settings. No question is asked first (Google does not allow "Do you like the game?" before the card).
export const REVIEW_RULES = Object.freeze({ minGames: 5, minDays: 2, gapDays: 30, gapGames: 10, maxAsks: 3 });
const DAY = 86400000;

// A finished game the player did well in: won, made the top 3 of a real group, or 80%+ accuracy (or 2+ stars in Worlds).
export function goodGame(record) {
  if (!record || (record.kind !== 'match' && record.kind !== 'attempt')) return false;
  if (record.won) return true;
  const players = record.players ?? (Array.isArray(record.opponents) ? record.opponents.length + 1 : null);
  if (Number(record.place) > 0 && Number(record.place) <= 3 && (players == null || players >= 4)) return true;
  if (Number(record.accuracy) >= 80) return true;
  if (record.mode === 'worlds' && Number(record.stars) >= 2) return true;
  return false;
}

export function freshState(now) { return { first: now, games: 0, good: false, asks: 0, lastAt: 0, lastGames: 0, done: false }; }

// A finished game or run: counts it, and remembers whether it was a good moment to ask.
export function noteGame(state, record) {
  if (!record || (record.kind !== 'match' && record.kind !== 'attempt')) return state;
  if (record.kind === 'attempt' && record.mode === 'highstakes') return state;   // High Stakes saves its game as a match too: count it once
  return { ...state, games: (state.games | 0) + 1, good: goodGame(record) };
}

export function shouldAsk(state, now) {
  const r = REVIEW_RULES;
  if (!state || state.done || !state.good) return false;
  if ((state.asks | 0) >= r.maxAsks) return false;
  if ((state.games | 0) < r.minGames || now - (state.first || now) < r.minDays * DAY) return false;
  if (state.asks > 0 && (now - (state.lastAt || 0) < r.gapDays * DAY || (state.games | 0) - (state.lastGames | 0) < r.gapGames)) return false;
  return true;
}

export function markAsked(state, now) { return { ...state, good: false, asks: (state.asks | 0) + 1, lastAt: now, lastGames: state.games | 0 }; }
