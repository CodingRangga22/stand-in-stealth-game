// Save data for STAND-IN, kept in localStorage on the player's machine.
// Unlocks, stars, ghost ratings, best times, difficulty, and mute survive
// between visits. A corrupt or missing save falls back to a fresh call sheet.

const SAVE_KEY = 'stand-in-save-v1';

function freshSave() {
  return {
    unlocked: 1,
    difficulty: 'standard',
    muted: false,
    sets: {},
  };
}

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return freshSave();
    return { ...freshSave(), ...parsed, sets: parsed.sets || {} };
  } catch {
    return freshSave();
  }
}

function storeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Private browsing can refuse storage; the game still plays.
  }
}

function recordResult(save, setId, result, setCount) {
  const previous = save.sets[setId] || {};
  save.sets[setId] = {
    stars: Math.max(previous.stars || 0, result.stars),
    ghost: Boolean(previous.ghost || result.ghost),
    bestTime: previous.bestTime ? Math.min(previous.bestTime, result.time) : result.time,
    pages: Math.max(previous.pages || 0, result.pages),
  };
  const finishedNumber = result.setNumber;
  save.unlocked = Math.max(save.unlocked || 1, Math.min(setCount, finishedNumber + 1));
  storeSave(save);
  return save.sets[setId];
}

function totalStars(save) {
  return Object.values(save.sets).reduce((sum, entry) => sum + (entry.stars || 0), 0);
}

function ghostCount(save) {
  return Object.values(save.sets).filter((entry) => entry.ghost).length;
}
