// The three stand-in tools: call-sheet toss lure, smoke machine puff, and
// hiding inside a costume rack. The lure pulls crew to a noise point, the
// smoke blocks line of sight for three seconds, and the rack makes the
// player invisible until they step out.


function aimPoint(game, mouse) {
  const dx = mouse.x - game.player.x;
  const dy = mouse.y - game.player.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= LURE_RANGE) return { x: mouse.x, y: mouse.y };
  return {
    x: game.player.x + (dx / dist) * LURE_RANGE,
    y: game.player.y + (dy / dist) * LURE_RANGE,
  };
}

function throwLure(game, mouse, audio) {
  if (game.lureCooldown > 0 || game.player.hiddenInRack) return false;
  const target = aimPoint(game, mouse);
  game.lureFlight = {
    fromX: game.player.x,
    fromY: game.player.y,
    toX: clamp(target.x, 24, 1256),
    toY: clamp(target.y, 24, 668),
    t: 0,
  };
  game.lureCooldown = LURE_COOLDOWN;
  audio.lureThrow();
  return true;
}

function updateLure(game, dt, audio) {
  game.lureCooldown = Math.max(0, game.lureCooldown - dt);
  if (game.lureFlight) {
    game.lureFlight.t += dt * 2.6;
    if (game.lureFlight.t >= 1) {
      game.pendingLure = { x: game.lureFlight.toX, y: game.lureFlight.toY };
      game.lureRing = { x: game.lureFlight.toX, y: game.lureFlight.toY, age: 0 };
      game.lureFlight = null;
      audio.lureLand();
    }
  }
  if (game.lureRing) {
    game.lureRing.age += dt;
    if (game.lureRing.age > 0.9) game.lureRing = null;
  }
}

function puffSmoke(game, audio) {
  if (game.smokeCharges <= 0 || game.player.hiddenInRack) return false;
  game.smokeCharges -= 1;
  game.smoke.push({
    x: game.player.x,
    y: game.player.y,
    radius: SMOKE_RADIUS,
    secondsLeft: SMOKE_SECONDS,
  });
  audio.smoke();
  game.toast = `Smoke puff. View blocked for ${SMOKE_SECONDS} seconds.`;
  game.toastTime = 1.8;
  return true;
}

function updateSmoke(game, dt) {
  for (const cloud of game.smoke) cloud.secondsLeft -= dt;
  game.smoke = game.smoke.filter((cloud) => cloud.secondsLeft > 0);
}

function nearestRack(game, maxDistance = 62) {
  let best = null;
  let bestDist = maxDistance;
  for (const item of game.set.racks) {
    const dist = distance(game.player.x, game.player.y, item.x, item.y);
    if (dist < bestDist) {
      best = item;
      bestDist = dist;
    }
  }
  return best;
}

function toggleRackHide(game, audio) {
  const item = nearestRack(game, 70);
  if (!item) return false;
  if (game.player.hiddenInRack) {
    game.player.hiddenInRack = false;
    game.player.x = item.x;
    game.player.y = item.y + 52;
    game.toast = 'Out of the rack.';
  } else {
    game.player.hiddenInRack = true;
    game.player.x = item.x;
    game.player.y = item.y;
    game.toast = 'Hidden in the costume rack. E to step out.';
    audio.costumeOff();
  }
  game.toastTime = 1.8;
  return true;
}
