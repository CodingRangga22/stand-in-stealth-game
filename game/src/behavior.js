// Behavior rules: the core mechanic of STAND-IN.
// In costume and walking, vision cones are green and safe. Sprinting,
// carrying the wrong prop, entering a CREW ONLY zone, or standing in the
// camera frame during TAKE fills suspicion. Out of costume, cones detect
// you normally. Every rule is shown in the HUD as an icon plus a word.


function takeStateAt(elapsed) {
  const cycle = TAKE_CYCLE.standbySeconds + TAKE_CYCLE.takeSeconds;
  const t = elapsed % cycle;
  if (t < TAKE_CYCLE.standbySeconds) {
    return { recording: false, label: 'STANDBY', secondsLeft: TAKE_CYCLE.standbySeconds - t };
  }
  return { recording: true, label: 'TAKE', secondsLeft: cycle - t };
}

function playerNoiseRadius(set, player) {
  if (!player.moving) return 0;
  const base = player.sprinting ? 190 : player.crouching ? 26 : 74;
  // Carpet silences walking, never a full sprint.
  return base * (player.sprinting ? Math.max(set.noise, 0.65) : set.noise);
}

function behaviorViolation(game) {
  const { set, player } = game;
  if (!player.inCostume) return { id: 'no-costume', label: 'OUT OF COSTUME' };
  if (player.carrying && !player.carrying.correct) {
    return { id: 'wrong-prop', label: `WRONG PROP: ${player.carrying.name.toUpperCase()}` };
  }
  if (player.sprinting && player.moving) return { id: 'sprint', label: 'SPRINTING IN COSTUME' };
  if (pointInRect(player.x, player.y, set.crewOnly)) {
    return { id: 'crew-only', label: 'CREW ONLY ZONE' };
  }
  return null;
}

function cameraFrameStatus(game) {
  const take = takeStateAt(game.elapsed);
  let inFrame = false;
  let cameraMember = null;
  for (const member of game.crew) {
    if (member.kind !== 'camera') continue;
    if (pointInRect(game.player.x, game.player.y, member.data.frame)) {
      inFrame = true;
      cameraMember = member;
    }
  }
  return { ...take, inFrame, cameraMember, dangerous: inFrame && take.recording && !game.player.hiddenInRack };
}

function stimulusFor(game, member, difficultyScale) {
  const { set, player } = game;
  const spec = CREW_KINDS[member.kind];
  const dist = distance(member.x, member.y, player.x, player.y);
  const violation = behaviorViolation(game);
  const frame = cameraFrameStatus(game);
  let seen = false;
  let safeSeen = false;
  let fillRate = 0;

  if (!player.hiddenInRack && spec.coneRange > 0) {
    const inCone = playerInCone(member, spec.coneRange, spec.coneHalfAngle, player.x, player.y);
    const clear = inCone && hasLineOfSight(set, member.x, member.y, player.x, player.y, game.smoke);
    if (clear) {
      if (!violation) {
        safeSeen = true;
      } else {
        seen = true;
        const closeness = 1.25 - clamp(dist / spec.coneRange, 0, 1) * 0.65;
        const crouchFactor = player.crouching && violation.id === 'no-costume' ? 0.72 : 1;
        const costumeFactor = player.inCostume ? 0.62 : 1;
        fillRate = spec.suspicionRate * closeness * crouchFactor * costumeFactor;
      }
    }
  }

  let heard = false;
  if (!player.hiddenInRack && member.kind === 'boom') {
    const noise = playerNoiseRadius(set, player);
    const reach = 52 + noise;
    if (noise > 8 && dist < reach && dist < spec.hearingRadius + noise * 0.4) {
      heard = true;
      const loudness = clamp(noise / 130, 0.25, 1.25);
      const closeness = 1.2 - clamp(dist / (spec.hearingRadius + 60), 0, 1) * 0.7;
      fillRate = Math.max(fillRate, spec.suspicionRate * loudness * closeness);
      seen = seen || member.suspicion > 55;
    }
  }

  if (member.kind === 'camera' && frame.dangerous && frame.cameraMember === member) {
    seen = true;
    fillRate = Math.max(fillRate, spec.suspicionRate * (player.inCostume ? 0.8 : 1.15));
  }

  // Sprinting is obvious at any range, but the fill cap keeps at least
  // 1.25 seconds of warning before alert at Standard, point blank.
  if (player.sprinting && player.moving) fillRate *= 1.4;
  fillRate = Math.min(fillRate, 80);

  return {
    seen,
    safeSeen,
    heard,
    fillRate: fillRate * difficultyScale,
    violation,
    frame,
    playerX: player.x,
    playerY: player.y,
    lure: game.pendingLure && distance(member.x, member.y, game.pendingLure.x, game.pendingLure.y) < 260
      ? game.pendingLure
      : null,
    onSpotted: game.onSpotted,
  };
}

function coneStateFor(member, stimulus) {
  if (member.state === 'chase' || member.suspicion >= 100) return 'red';
  if (stimulus.seen || stimulus.heard || member.suspicion >= 34 ||
      member.state === 'suspicious' || member.state === 'investigate' || member.state === 'search') {
    return 'amber';
  }
  if (stimulus.safeSeen) return 'green';
  return 'idle';
}

function overallDetection(game) {
  let worst = 0;
  let word = 'HIDDEN';
  for (const member of game.crew) {
    worst = Math.max(worst, member.suspicion);
    if (member.state === 'chase') word = 'HUNTING';
    else if ((member.state === 'search' || member.state === 'investigate') && word !== 'HUNTING') word = 'SEARCHING';
    else if (member.suspicion >= 34 && word !== 'HUNTING' && word !== 'SEARCHING') word = 'SUSPICIOUS';
  }
  if (word === 'HIDDEN' && game.playerSafeInCone) word = 'IN COSTUME: SAFE';
  else if (word === 'HIDDEN' && game.playerExposed) word = 'EXPOSED';
  return { percent: Math.round(worst), word };
}
