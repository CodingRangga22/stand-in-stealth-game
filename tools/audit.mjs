// Audit and route proof for STAND-IN.
// Counts every number the entry title claims straight from the level data,
// then proves each of the 7 sets clearable unnoticed: a BFS route from
// entrance to costume rack to correct prop to mark to WINGS exit, simulated
// against the real patrol poses, vision cones, hearing rings, camera frame,
// and behavior rules from the game modules. A route counts as proven when
// the best departure timing keeps every crew member below the suspicious
// threshold, so nobody ever leaves their patrol round.

// The game ships as classic scripts so it opens from the file directly;
// load the same files here in the same order index.html loads them.
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

const gameSource = ['config.js', 'levels.js', 'vision.js', 'behavior.js', 'crew.js']
  .map((name) => readFileSync(new URL(`../game/src/${name}`, import.meta.url), 'utf8'))
  .join('\n');
const {
  SETS, auditLevelData, correctPropOf, createCrew, patrolPoseAt,
  stimulusFor, circleCollides,
  SET_W, SET_H, PLAYER_RADIUS, WALK_SPEED, CROUCH_SPEED, SUSPICIOUS_AT,
} = runInThisContext(`${gameSource}\n;({ SETS, auditLevelData, correctPropOf, createCrew,
  patrolPoseAt, stimulusFor, circleCollides, SET_W, SET_H, PLAYER_RADIUS,
  WALK_SPEED, CROUCH_SPEED, SUSPICIOUS_AT })`);

const counts = auditLevelData();
console.log('AUDIT', JSON.stringify(counts));
const expected = { sets: 7, crew: 34, crewKinds: 4, racks: 14, scriptPages: 21, tools: 3 };
for (const [key, value] of Object.entries(expected)) {
  if (counts[key] !== value) {
    console.error(`FAIL count ${key}: got ${counts[key]}, title claims ${value}`);
    process.exit(1);
  }
}

const CELL = 16;
const COLS = Math.floor(SET_W / CELL);
const ROWS = Math.floor(SET_H / CELL);

function cellCenter(col, row) {
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
}

function nearestFreeCell(set, point) {
  let best = null;
  let bestDist = Infinity;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const center = cellCenter(col, row);
      if (circleCollides(set, center.x, center.y, PLAYER_RADIUS)) continue;
      const dist = Math.hypot(center.x - point.x, center.y - point.y);
      if (dist < bestDist) {
        best = { col, row, ...center };
        bestDist = dist;
      }
    }
  }
  return best;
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
      const center = cellCenter(col, row);
      if (circleCollides(set, center.x, center.y, PLAYER_RADIUS)) continue;
      seen.add(key(col, row));
      previous.set(key(col, row), current);
      queue.push({ col, row, ...center });
    }
  }
  if (!seen.has(key(goal.col, goal.row))) return null;
  const path = [];
  let node = goal;
  while (node) {
    path.push({ x: node.x, y: node.y });
    node = previous.get(key(node.col, node.row));
  }
  path.reverse();
  return smoothPath(set, [{ x: from.x, y: from.y }, ...path, { x: to.x, y: to.y }]);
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

function smoothPath(set, path) {
  const smoothed = [path[0]];
  let anchor = 0;
  while (anchor < path.length - 1) {
    let next = anchor + 1;
    for (let i = path.length - 1; i > anchor + 1; i -= 1) {
      if (segmentFree(set, path[anchor], path[i])) {
        next = i;
        break;
      }
    }
    smoothed.push(path[next]);
    anchor = next;
  }
  return smoothed;
}

function simulate(set, legs, waitStart, waitCostume) {
  const crew = createCrew(set);
  const player = {
    x: set.start.x, y: set.start.y, angle: 0,
    moving: false, sprinting: false, crouching: false,
    inCostume: false, carrying: null, hiddenInRack: false, walkPhase: 0,
  };
  const game = {
    set, player, crew, smoke: [], pendingLure: null,
    elapsed: 0, onSpotted: () => {},
  };
  const dt = 0.05;
  let maxSuspicion = 0;
  let distanceWalked = 0;

  function step(seconds, moving) {
    const steps = Math.round(seconds / dt);
    for (let i = 0; i < steps; i += 1) {
      game.elapsed += dt;
      player.moving = moving;
      for (const member of crew) {
        member.patrolClock += dt;
        const pose = patrolPoseAt(member.data, member.patrolClock);
        member.x = pose.x;
        member.y = pose.y;
        member.angle = pose.angle;
        const stimulus = stimulusFor(game, member, 1);
        if (stimulus.fillRate > 0) member.suspicion += stimulus.fillRate * dt;
        else member.suspicion -= 3.5 * dt;
        member.suspicion = Math.max(0, Math.min(100, member.suspicion));
        maxSuspicion = Math.max(maxSuspicion, member.suspicion);
      }
    }
  }

  step(waitStart, false);
  legs.forEach((leg, legIndex) => {
    if (legIndex === 1) {
      player.inCostume = true;
      step(waitCostume, false);
    }
    if (legIndex === 2) player.carrying = { ...correctPropOf(set), correct: true };
    if (legIndex === 3) player.carrying = null;
    for (let i = 1; i < leg.length; i += 1) {
      const a = leg[i - 1];
      const b = leg[i];
      const segmentLength = Math.hypot(b.x - a.x, b.y - a.y);
      let travelled = 0;
      while (travelled < segmentLength) {
        const nearBoom = crew.some((member) => member.kind === 'boom' &&
          Math.hypot(member.x - player.x, member.y - player.y) < 185);
        player.crouching = nearBoom;
        const speed = nearBoom ? CROUCH_SPEED : WALK_SPEED;
        const advance = Math.min(segmentLength - travelled, speed * dt);
        travelled += advance;
        distanceWalked += advance;
        player.x = a.x + (b.x - a.x) * (travelled / segmentLength || 0);
        player.y = a.y + (b.y - a.y) * (travelled / segmentLength || 0);
        step(dt, true);
      }
    }
    player.crouching = false;
  });
  return { maxSuspicion, time: game.elapsed, distanceWalked };
}

let allProven = true;
for (const set of SETS) {
  const rackPoint = { x: set.racks[0].x, y: set.racks[0].y + 58 };
  const correct = correctPropOf(set);
  const exitPoint = { x: set.exit.x + set.exit.w / 2, y: set.exit.y + set.exit.h / 2 };
  const legs = [
    bfsPath(set, set.start, rackPoint),
    bfsPath(set, rackPoint, correct),
    bfsPath(set, correct, set.mark),
    bfsPath(set, set.mark, exitPoint),
  ];
  if (legs.some((leg) => !leg)) {
    console.log(`ROUTE set ${set.number} ${set.name}: NO PATH`);
    allProven = false;
    continue;
  }
  let best = null;
  for (let waitStart = 0; waitStart <= 10.01; waitStart += 0.7) {
    for (let waitCostume = 0; waitCostume <= 10.01; waitCostume += 0.7) {
      const result = simulate(set, legs, waitStart, waitCostume);
      if (!best || result.maxSuspicion < best.maxSuspicion) {
        best = { ...result, waitStart, waitCostume };
      }
      if (best.maxSuspicion < 1) break;
    }
    if (best.maxSuspicion < 1) break;
  }
  const proven = best.maxSuspicion < SUSPICIOUS_AT;
  allProven = allProven && proven;
  console.log(
    `ROUTE set ${set.number} ${set.name}: ${proven ? 'PROVEN UNNOTICED' : 'NOT PROVEN'} ` +
    `maxSuspicion=${best.maxSuspicion.toFixed(1)}% (threshold ${SUSPICIOUS_AT}%) ` +
    `waitStart=${best.waitStart.toFixed(1)}s waitCostume=${best.waitCostume.toFixed(1)}s ` +
    `routeTime=${best.time.toFixed(1)}s distance=${Math.round(best.distanceWalked)}px`,
  );
}

if (!allProven) {
  console.error('FAIL route proof: at least one set is not proven unnoticed');
  process.exit(1);
}
console.log('ROUTES 7/7 proven unnoticed');
