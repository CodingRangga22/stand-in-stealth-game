// Crew AI for STAND-IN: patrol, suspicious, investigate, search, chase, return.
// Patrols are deterministic functions of a per-member clock, so the route
// solver in tools/audit.mjs simulates exactly the rounds the game runs.
// Detection is always recoverable: break line of sight and the crew member
// searches the last-seen spot, then returns to their round.


function patrolPathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += distance(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
  }
  return total;
}

function patrolPoseAt(data, clock) {
  const spec = CREW_KINDS[data.kind];
  const points = data.points;
  if (data.kind === 'director') {
    const [x, y] = points[0];
    const angle = data.baseAngle + Math.sin(clock * 0.7 + (data.phase || 0) * 6.28) * (data.sweep || 0.8);
    return { x, y, angle };
  }
  if (data.kind === 'camera') {
    const [x, y] = points[0];
    const frame = data.frame;
    const base = Math.atan2(frame.y + frame.h / 2 - y, frame.x + frame.w / 2 - x);
    return { x, y, angle: base + Math.sin(clock * 0.4) * 0.08 };
  }
  const total = patrolPathLength(points);
  if (total === 0 || points.length === 1) {
    return { x: points[0][0], y: points[0][1], angle: 0 };
  }
  const speed = spec.patrolSpeed;
  const period = (total * 2) / speed;
  let travelled = ((clock % period) + period) % period * speed;
  let forward = true;
  if (travelled > total) {
    travelled = total * 2 - travelled;
    forward = false;
  }
  let walked = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const segment = distance(ax, ay, bx, by);
    if (walked + segment >= travelled) {
      const t = segment === 0 ? 0 : (travelled - walked) / segment;
      const angle = forward ? Math.atan2(by - ay, bx - ax) : Math.atan2(ay - by, ax - bx);
      return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle };
    }
    walked += segment;
  }
  const last = points[points.length - 1];
  return { x: last[0], y: last[1], angle: Math.PI };
}

function createCrew(set) {
  return set.crew.map((data, index) => {
    const spec = CREW_KINDS[data.kind];
    const period = spec.patrolSpeed > 0 && data.points.length > 1
      ? (patrolPathLength(data.points) * 2) / spec.patrolSpeed
      : 12;
    const clock = (data.phase || 0) * period;
    const pose = patrolPoseAt(data, clock);
    return {
      index,
      data,
      kind: data.kind,
      name: data.name,
      spec,
      x: pose.x,
      y: pose.y,
      angle: pose.angle,
      patrolClock: clock,
      suspicion: 0,
      state: 'patrol',
      stateTime: 0,
      lastSeen: null,
      target: null,
      unseenTime: 0,
      seenNow: false,
      heardNow: false,
      coneState: 'idle',
      speech: '',
      speechTime: 0,
      nearMissArmed: false,
      greetedSafe: false,
      walkPhase: Math.random() * 6.28,
    };
  });
}

function say(member, text, seconds = 1.8) {
  member.speech = text;
  member.speechTime = seconds;
}

function moveToward(set, member, tx, ty, speed, dt) {
  const dx = tx - member.x;
  const dy = ty - member.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const step = Math.min(dist, speed * dt);
  moveWithCollision(set, member, (dx / dist) * step, (dy / dist) * step, 13);
  member.angle = angleLerp(member.angle, Math.atan2(dy, dx), dt * 7);
  member.walkPhase += dt * 9;
  return dist - step < 6;
}

function updateCrewMember(set, member, stimulus, dt) {
  member.stateTime += dt;
  member.speechTime = Math.max(0, member.speechTime - dt);
  member.seenNow = stimulus.seen;
  member.heardNow = stimulus.heard;

  if (stimulus.seen || stimulus.heard) {
    member.lastSeen = { x: stimulus.playerX, y: stimulus.playerY };
    member.unseenTime = 0;
  } else {
    member.unseenTime += dt;
  }

  if (member.suspicion >= 100 && member.state !== 'chase') {
    member.state = 'chase';
    member.stateTime = 0;
    say(member, 'CUT! Trespasser!', 2.4);
    stimulus.onSpotted(member);
  }

  switch (member.state) {
    case 'patrol': {
      member.patrolClock += dt;
      const pose = patrolPoseAt(member.data, member.patrolClock);
      member.x = pose.x;
      member.y = pose.y;
      member.angle = angleLerp(member.angle, pose.angle, dt * 8);
      if (member.spec.patrolSpeed > 0) member.walkPhase += dt * 8;
      if (member.suspicion >= SUSPICIOUS_AT && (stimulus.seen || stimulus.heard)) {
        member.state = 'suspicious';
        member.stateTime = 0;
        say(member, 'Hold on...', 1.6);
      } else if (stimulus.lure) {
        member.state = 'investigate';
        member.stateTime = 0;
        member.target = stimulus.lure;
        say(member, 'What was that?', 1.8);
      }
      break;
    }
    case 'suspicious': {
      if (member.lastSeen) {
        member.angle = angleLerp(
          member.angle,
          Math.atan2(member.lastSeen.y - member.y, member.lastSeen.x - member.x),
          dt * 6,
        );
      }
      if (!stimulus.seen && !stimulus.heard && member.unseenTime > 0.9) {
        member.state = member.suspicion >= 45 ? 'investigate' : 'return';
        member.stateTime = 0;
        member.target = member.lastSeen;
        if (member.state === 'investigate') say(member, 'Where did they go?', 1.8);
      } else if (member.suspicion < 14) {
        member.state = 'return';
        member.stateTime = 0;
      }
      break;
    }
    case 'investigate': {
      const target = member.target || member.lastSeen;
      if (member.spec.patrolSpeed === 0) {
        // Directors and camera operators hold their post and search by eye.
        if (target) {
          member.angle = angleLerp(member.angle, Math.atan2(target.y - member.y, target.x - member.x), dt * 5);
        }
        if (member.stateTime > 1.8) {
          member.state = 'search';
          member.stateTime = 0;
          say(member, 'Searching...', 1.6);
        }
      } else if (target && moveToward(set, member, target.x, target.y, 104, dt)) {
        member.state = 'search';
        member.stateTime = 0;
        say(member, 'Searching...', 1.6);
      }
      if (member.suspicion >= SUSPICIOUS_AT && stimulus.seen) {
        member.state = 'suspicious';
        member.stateTime = 0;
      }
      break;
    }
    case 'search': {
      member.angle += Math.sin(member.stateTime * 2.4) * dt * 1.9;
      if (member.stateTime > 2.6) {
        member.state = 'return';
        member.stateTime = 0;
        member.suspicion = Math.min(member.suspicion, 22);
        say(member, 'Back to places.', 1.6);
      }
      if (stimulus.seen && member.suspicion >= SUSPICIOUS_AT) {
        member.state = 'suspicious';
        member.stateTime = 0;
      }
      break;
    }
    case 'chase': {
      const target = stimulus.seen
        ? { x: stimulus.playerX, y: stimulus.playerY }
        : member.lastSeen;
      if (target && member.spec.patrolSpeed > 0) moveToward(set, member, target.x, target.y, 192, dt);
      else if (target) {
        member.angle = angleLerp(member.angle, Math.atan2(target.y - member.y, target.x - member.x), dt * 7);
      }
      if (!stimulus.seen && member.unseenTime > 2.8) {
        member.state = 'search';
        member.stateTime = 0;
        member.suspicion = 62;
        say(member, 'Lost them. Searching.', 2);
      }
      break;
    }
    case 'return': {
      const pose = patrolPoseAt(member.data, member.patrolClock);
      const arrived = member.spec.patrolSpeed === 0
        ? true
        : moveToward(set, member, pose.x, pose.y, 118, dt);
      if (arrived) {
        member.x = pose.x;
        member.y = pose.y;
        member.state = 'patrol';
        member.stateTime = 0;
      }
      if (stimulus.lure && member.suspicion < SUSPICIOUS_AT) {
        member.state = 'investigate';
        member.stateTime = 0;
        member.target = stimulus.lure;
        say(member, 'What was that?', 1.8);
      }
      break;
    }
    default:
      member.state = 'patrol';
  }

  member.suspicion = clamp(member.suspicion, 0, 100);
}
