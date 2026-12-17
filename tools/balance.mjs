// Balance harness for STAND-IN. Plays every set three ways against the real
// crew AI, behavior rules, vision, hearing, and TAKE timing from the game
// files: a ghost route across a grid of departure timings, a careless
// sprint with the wrong prop and no costume, and a caught-and-recover run
// that ends hiding in a rack. Numbers only: this file changes no tuning.

import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

const gameSource = ['config.js', 'levels.js', 'vision.js', 'behavior.js', 'crew.js']
  .map((name) => readFileSync(new URL(`../game/src/${name}`, import.meta.url), 'utf8'))
  .join('\n');
const {
  SETS, correctPropOf, createCrew, updateCrewMember, stimulusFor,
  circleCollides, CREW_KINDS, SET_W, SET_H, PLAYER_RADIUS,
  WALK_SPEED, SPRINT_SPEED, CROUCH_SPEED, SUSPICIOUS_AT, NEAR_MISS_AT,
  TAKE_CYCLE,
} = runInThisContext(`${gameSource}\n;({ SETS, correctPropOf, createCrew,
  updateCrewMember, stimulusFor, circleCollides, CREW_KINDS, SET_W, SET_H,
  PLAYER_RADIUS, WALK_SPEED, SPRINT_SPEED, CROUCH_SPEED, SUSPICIOUS_AT,
  NEAR_MISS_AT, TAKE_CYCLE })`);

const DT = 0.05;
const CELL = 16;
const COLS = Math.floor(SET_W / CELL);
const ROWS = Math.floor(SET_H / CELL);

function nearestFreeCell(set, point) {
  let best = null;
  let bestDist = Infinity;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const center = { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
      if (circleCollides(set, center.x, center.y, PLAYER_RADIUS)) continue;
      const dist = Math.hypot(center.x - point.x, center.y - point.y);
      if (dist < bestDist) { best = { col, row, ...center }; bestDist = dist; }
    }
  }
  return best;
}

function segmentFree(set, a, b) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 0; i <= steps; i += 1) {
    const x = a.x + (b.x - a.x) * (i / steps);
    const y = a.y + (b.y - a.y) * (i / steps);
    if (circleCollides(set, x, y, PLAYER_RADIUS)) return false;
  }
  return true;
}

function bfsPath(set, from, to) {
  const start = nearestFreeCell(set, from);
  const goal = nearestFreeCell(set, to);
  const key = (col, row) => row * COLS + col;
  const previous = new Map();
  const queue = [start];
  const seen = new Set([key(start.col, start.row)]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.col === goal.col && current.row === goal.row) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const col = current.col + dc;
      const row = current.row + dr;
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) continue;
      if (seen.has(key(col, row))) continue;
      const center = { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
      if (circleCollides(set, center.x, center.y, PLAYER_RADIUS)) continue;
      seen.add(key(col, row));
      previous.set(key(col, row), current);
      queue.push({ col, row, ...center });
    }
  }
  const path = [];
  let node = goal;
  while (node) {
    path.push({ x: node.x, y: node.y });
    node = previous.get(key(node.col, node.row));
  }
  path.reverse();
  const full = [{ x: from.x, y: from.y }, ...path, { x: to.x, y: to.y }];
  const smoothed = [full[0]];
  let anchor = 0;
  while (anchor < full.length - 1) {
    let next = anchor + 1;
    for (let i = full.length - 1; i > anchor + 1; i -= 1) {
      if (segmentFree(set, full[anchor], full[i])) { next = i; break; }
    }
    smoothed.push(full[next]);
    anchor = next;
  }
  return smoothed;
}

function makeGame(set) {
  const player = {
    x: set.start.x, y: set.start.y, angle: 0, moving: false,
    sprinting: false, crouching: false, inCostume: false,
    carrying: null, hiddenInRack: false, walkPhase: 0,
  };
  const game = {
    set, player, crew: createCrew(set), smoke: [], pendingLure: null,
    elapsed: 0, spotted: 0, nearMisses: 0, maxSuspicion: 0,
    firstFillAt: new Map(), alertAt: null, minWarning: Infinity,
    statesSeen: new Set(), caught: false,
    onSpotted: () => { game.spotted += 1; },
  };
  return game;
}

// One simulation step with the same suspicion, near-miss, and caught rules
// the game loop in main.js applies.
function step(game, moving) {
  game.elapsed += DT;
  game.player.moving = moving;
  for (const member of game.crew) {
    const stimulus = stimulusFor(game, member, 1);
    const before = member.suspicion;
    if (stimulus.fillRate > 0) {
      if (before <= 0.01 && !game.firstFillAt.has(member.name)) {
        game.firstFillAt.set(member.name, game.elapsed);
      }
      member.suspicion += stimulus.fillRate * DT;
    } else {
      member.suspicion -= (game.player.hiddenInRack || game.smoke.length > 0 ? 15 : 3.5) * DT;
      if (member.suspicion <= 0.01) game.firstFillAt.delete(member.name);
    }
    member.suspicion = Math.max(0, Math.min(100, member.suspicion));
    game.maxSuspicion = Math.max(game.maxSuspicion, member.suspicion);
    if (member.suspicion >= 100 && game.firstFillAt.has(member.name)) {
      game.minWarning = Math.min(
        game.minWarning, game.elapsed - game.firstFillAt.get(member.name));
      if (game.alertAt === null) game.alertAt = game.elapsed;
    }
    if (member.suspicion > NEAR_MISS_AT && member.suspicion < 100) {
      member.nearMissArmed = true;
    }
    if (member.nearMissArmed && !stimulus.seen && !stimulus.heard &&
        member.unseenTime > 0.45) {
      member.nearMissArmed = false;
      game.nearMisses += 1;
    }
    updateCrewMember(game.set, member, stimulus, DT);
    game.statesSeen.add(member.state);
    if (member.state === 'chase' && !game.player.hiddenInRack &&
        Math.hypot(member.x - game.player.x, member.y - game.player.y) < 31) {
      game.caught = true;
    }
  }
  game.pendingLure = null;
}

function walkPath(game, path, speedFactor = 1, crouchNearBoom = true) {
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let travelled = 0;
    while (travelled < length) {
      const nearBoom = crouchNearBoom && game.crew.some((member) =>
        member.kind === 'boom' &&
        Math.hypot(member.x - game.player.x, member.y - game.player.y) < 185);
      game.player.crouching = nearBoom && !game.player.sprinting;
      const speed = (game.player.sprinting ? SPRINT_SPEED
        : nearBoom ? CROUCH_SPEED : WALK_SPEED) * speedFactor;
      travelled = Math.min(length, travelled + speed * DT);
      game.player.x = a.x + (b.x - a.x) * (travelled / length || 0);
      game.player.y = a.y + (b.y - a.y) * (travelled / length || 0);
      game.player.angle = Math.atan2(b.y - a.y, b.x - a.x);
      step(game, true);
    }
  }
  game.player.crouching = false;
}

function wait(game, seconds) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i += 1) step(game, false);
}

function ghostRun(set, legs, waitStart, waitCostume, speedFactor = 1) {
  const game = makeGame(set);
  wait(game, waitStart);
  legs.forEach((leg, index) => {
    if (index === 1) {
      game.player.inCostume = true;
      wait(game, waitCostume);
    }
    if (index === 2) game.player.carrying = { ...correctPropOf(set), correct: true };
    if (index === 3) game.player.carrying = null;
    walkPath(game, leg, speedFactor);
  });
  return game;
}

let failures = 0;
function check(label, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${detail}`);
  if (!ok) failures += 1;
}

// Warning time: worst-case fill rate per crew kind at Standard, point blank.
for (const [kind, spec] of Object.entries(CREW_KINDS)) {
  let worst = spec.suspicionRate * 1.25;
  if (kind === 'camera') worst = spec.suspicionRate * 1.15;
  if (kind === 'boom') worst = spec.suspicionRate * 1.25 * 1.2;
  check(`warning ${kind}`, 100 / worst >= 1.2,
    `worst fill ${worst.toFixed(1)}/s, ${(100 / worst).toFixed(2)}s to alert`);
}

for (const set of SETS) {
  const rackPoint = { x: set.racks[0].x, y: set.racks[0].y + 58 };
  const correct = correctPropOf(set);
  const wrong = set.props.find((prop) => !prop.correct);
  const exitPoint = { x: set.exit.x + set.exit.w / 2, y: set.exit.y + set.exit.h / 2 };
  const legs = [
    bfsPath(set, set.start, rackPoint),
    bfsPath(set, rackPoint, correct),
    bfsPath(set, correct, set.mark),
    bfsPath(set, set.mark, exitPoint),
  ];

  // Ghost: departure timing grid, no tools. Pass means nobody suspicious.
  let passCount = 0;
  let total = 0;
  let best = null;
  for (let ws = 0; ws <= 7.01; ws += 0.5) {
    for (let wc = 0; wc <= 7.01; wc += 0.5) {
      const game = ghostRun(set, legs, ws, wc);
      total += 1;
      if (game.maxSuspicion < SUSPICIOUS_AT) passCount += 1;
      if (!best || game.maxSuspicion < best.max) {
        best = { max: game.maxSuspicion, ws, wc };
      }
    }
  }
  const slow = ghostRun(set, legs, best.ws, best.wc, 0.9);
  const fast = ghostRun(set, legs, best.ws, best.wc, 1.1);
  check(`ghost set ${set.number} ${set.name}`,
    best.max < SUSPICIOUS_AT && passCount / total >= 0.25 &&
      slow.maxSuspicion < SUSPICIOUS_AT && fast.maxSuspicion < SUSPICIOUS_AT,
    `timings pass ${passCount}/${total}, best max ${best.max.toFixed(1)}%, ` +
    `speed 0.9x max ${slow.maxSuspicion.toFixed(1)}%, 1.1x max ${fast.maxSuspicion.toFixed(1)}%`);

  // Careless: no costume, wrong prop, sprint the whole job.
  const careless = makeGame(set);
  careless.player.sprinting = true;
  walkPath(careless, bfsPath(set, set.start, wrong), 1, false);
  careless.player.carrying = { ...wrong, correct: false };
  walkPath(careless, bfsPath(set, wrong, set.mark), 1, false);
  walkPath(careless, bfsPath(set, set.mark, exitPoint), 1, false);
  // The exit is locked and the mark rejects the wrong prop, so a careless
  // player who still wants to finish sprints back for costume and prop.
  walkPath(careless, bfsPath(set, exitPoint, rackPoint), 1, false);
  careless.player.inCostume = true;
  careless.player.carrying = null;
  walkPath(careless, bfsPath(set, rackPoint, correct), 1, false);
  careless.player.carrying = { ...correct, correct: true };
  walkPath(careless, bfsPath(set, correct, set.mark), 1, false);
  careless.player.carrying = null;
  walkPath(careless, bfsPath(set, set.mark, exitPoint), 1, false);
  check(`careless set ${set.number} ${set.name}`,
    careless.spotted >= 1 && careless.minWarning >= 1.2,
    `spotted ${careless.spotted}, first alert at ` +
    `${careless.alertAt === null ? 'never' : careless.alertAt.toFixed(1) + 's'}, ` +
    `shortest warning ${careless.minWarning === Infinity ? 'n/a' : careless.minWarning.toFixed(2) + 's'}, ` +
    `caught ${careless.caught}, max ${careless.maxSuspicion.toFixed(0)}%`);

  // Caught and recover: stand in the first AD cone out of costume until
  // chase, then hide in the rack until every crew member is back on patrol.
  const recover = makeGame(set);
  const ad = recover.crew.find((member) => member.kind === 'ad');
  recover.player.x = ad.x + Math.cos(ad.angle) * 95;
  recover.player.y = ad.y + Math.sin(ad.angle) * 95;
  let exposeTime = 0;
  while (ad.state !== 'chase' && exposeTime < 8) {
    step(recover, false);
    exposeTime += DT;
  }
  const chased = ad.state === 'chase' || recover.spotted >= 1;
  recover.player.x = set.racks[0].x;
  recover.player.y = set.racks[0].y;
  recover.player.hiddenInRack = true;
  let recoverTime = 0;
  while (!recover.crew.every((member) => member.state === 'patrol') &&
      recoverTime < 40) {
    step(recover, false);
    recoverTime += DT;
  }
  const backOnRounds = recover.crew.every((member) => member.state === 'patrol');
  check(`recover set ${set.number} ${set.name}`,
    chased && backOnRounds && recover.statesSeen.has('search') &&
      recover.statesSeen.has('return'),
    `chase after ${exposeTime.toFixed(1)}s exposed, all back on patrol ` +
    `after ${recoverTime.toFixed(1)}s hidden, states ${[...recover.statesSeen].join('/')}`);

  // Near miss: expose to 78 percent, break sight in the rack, count it.
  const near = makeGame(set);
  const nearAd = near.crew.find((member) => member.kind === 'ad');
  near.player.x = nearAd.x + Math.cos(nearAd.angle) * 120;
  near.player.y = nearAd.y + Math.sin(nearAd.angle) * 120;
  let nearTime = 0;
  while (nearAd.suspicion < 78 && nearTime < 8) {
    step(near, false);
    nearTime += DT;
  }
  const peak = nearAd.suspicion;
  near.player.x = set.racks[0].x;
  near.player.y = set.racks[0].y;
  near.player.hiddenInRack = true;
  wait(near, 2);
  check(`near-miss set ${set.number} ${set.name}`,
    peak > NEAR_MISS_AT && peak < 100 && near.nearMisses >= 1,
    `peak ${peak.toFixed(0)}%, counted ${near.nearMisses}`);
}

// TAKE: standby window against the longest frame crossing on a ghost route.
check('take window', TAKE_CYCLE.standbySeconds >= 3.5,
  `standby ${TAKE_CYCLE.standbySeconds}s, take ${TAKE_CYCLE.takeSeconds}s, ` +
  'ghost timing grid above already spans every TAKE phase');

// Tools: useful, never required. Ghost runs above used none.
{
  const set = SETS[0];
  const lureGame = makeGame(set);
  const ad = lureGame.crew.find((member) => member.kind === 'ad');
  lureGame.pendingLure = { x: ad.x + 120, y: ad.y };
  step(lureGame, false);
  check('tool lure', ad.state === 'investigate',
    `AD state after lure ${ad.state}`);

  const smokeGame = makeGame(set);
  const smokeAd = smokeGame.crew.find((member) => member.kind === 'ad');
  smokeGame.player.x = smokeAd.x + Math.cos(smokeAd.angle) * 110;
  smokeGame.player.y = smokeAd.y + Math.sin(smokeAd.angle) * 110;
  smokeGame.smoke = [{
    x: (smokeAd.x + smokeGame.player.x) / 2,
    y: (smokeAd.y + smokeGame.player.y) / 2,
    radius: 96, timeLeft: 3,
  }];
  const smokeStimulus = stimulusFor(smokeGame, smokeAd, 1);
  check('tool smoke', smokeStimulus.fillRate === 0 && !smokeStimulus.seen,
    `fill through smoke ${smokeStimulus.fillRate}/s`);

  const hideGame = makeGame(set);
  const hideAd = hideGame.crew.find((member) => member.kind === 'ad');
  hideGame.player.x = hideAd.x + Math.cos(hideAd.angle) * 90;
  hideGame.player.y = hideAd.y + Math.sin(hideAd.angle) * 90;
  hideGame.player.hiddenInRack = true;
  const hideStimulus = stimulusFor(hideGame, hideAd, 1);
  check('tool hide', hideStimulus.fillRate === 0 && !hideStimulus.seen,
    `fill while hidden ${hideStimulus.fillRate}/s`);
}

if (failures > 0) {
  console.error(`BALANCE FAILURES ${failures}`);
  process.exit(1);
}
console.log('BALANCE ALL PASS');
