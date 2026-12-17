// STAND-IN main loop: screens, input, the set simulation, and the win loop.
// You are a film stand-in. In costume you may cross every vision cone; out
// of costume you are trespassing. Take the costume, carry the correct prop
// to its glowing mark, then leave through the WINGS door unnoticed.


const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusLine = document.getElementById('status');

const audio = new StudioAudio();
const app = {
  screen: 'menu',
  save: loadSave(),
  game: null,
  hoverId: null,
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2 },
  keys: new Set(),
  frozen: false,
  lastFrame: performance.now(),
  statusClock: 0,
};
audio.setMuted(app.save.muted);

function difficultyScale() {
  const found = DIFFICULTIES.find((item) => item.id === app.save.difficulty);
  return found ? found.suspicionScale : 1;
}

function startSet(setIndex) {
  const set = SETS[setIndex];
  const game = {
    set,
    setIndex,
    elapsed: 0,
    player: {
      x: set.start.x,
      y: set.start.y,
      angle: 0,
      moving: false,
      sprinting: false,
      crouching: false,
      inCostume: false,
      carrying: null,
      hiddenInRack: false,
      walkPhase: 0,
    },
    crew: [],
    props: set.props.map((item) => ({ ...item, taken: false, placed: false })),
    pages: set.pages.map((item) => ({ ...item, taken: false })),
    pagesTaken: 0,
    propPlaced: false,
    smoke: [],
    smokeCharges: SMOKE_CHARGES,
    lureFlight: null,
    lureRing: null,
    lureCooldown: 0,
    pendingLure: null,
    aim: null,
    toast: `${set.name}. Costume first: press E at a rack.`,
    toastTime: 3.2,
    spotted: 0,
    nearMisses: 0,
    maxSuspicion: 0,
    caughtFlash: 0,
    playerSafeInCone: false,
    playerExposed: false,
    playerHeard: false,
    wasRecording: false,
    result: null,
    onSpotted: null,
  };
  game.crew = createCrew(set);
  game.onSpotted = (member) => {
    game.spotted += 1;
    game.toast = `${member.name} spotted you. Break line of sight!`;
    game.toastTime = 2.6;
    audio.alarm();
  };
  app.game = game;
  app.screen = 'playing';
  audio.clapper();
  return game;
}
app.startSet = startSet;

function completeSet() {
  const game = app.game;
  const stars = 1 + (game.spotted === 0 ? 1 : 0) + (game.pagesTaken === 3 ? 1 : 0);
  game.result = {
    stars,
    ghost: game.spotted === 0,
    time: game.elapsed,
    pages: game.pagesTaken,
    spotted: game.spotted,
    nearMisses: game.nearMisses,
    maxSuspicion: game.maxSuspicion,
    setNumber: game.set.number,
  };
  recordResult(app.save, game.set.id, game.result, SETS.length);
  app.screen = 'results';
  audio.clapper();
  audio.fanfare();
}

function caughtBy(member) {
  const game = app.game;
  game.caughtFlash = 0.9;
  game.player.x = game.set.start.x;
  game.player.y = game.set.start.y;
  game.player.hiddenInRack = false;
  for (const crewMember of game.crew) {
    crewMember.suspicion = Math.min(crewMember.suspicion, 38);
    if (crewMember.state === 'chase') {
      crewMember.state = 'search';
      crewMember.stateTime = 0;
    }
  }
  game.toast = `${member.name} caught you. Back to your mark, costume kept.`;
  game.toastTime = 3;
  audio.caught();
}

function interact() {
  const game = app.game;
  if (!game || app.screen !== 'playing') return;
  const player = game.player;
  if (player.hiddenInRack) {
    toggleRackHide(game, audio);
    return;
  }
  const item = nearestRack(game);
  if (item) {
    player.inCostume = !player.inCostume;
    if (player.inCostume) {
      game.toast = `${game.set.costume} on. Walk, do not sprint.`;
      audio.costumeOn();
    } else {
      game.toast = 'Costume off. Cones detect you now.';
      audio.costumeOff();
    }
    game.toastTime = 2.2;
    return;
  }
  let nearest = null;
  let nearestDist = 58;
  for (const propItem of game.props) {
    if (propItem.taken || propItem.placed) continue;
    const dist = distance(player.x, player.y, propItem.x, propItem.y);
    if (dist < nearestDist) {
      nearest = propItem;
      nearestDist = dist;
    }
  }
  if (nearest) {
    if (player.carrying) {
      player.carrying.taken = false;
      player.carrying.x = player.x + 34;
      player.carrying.y = player.y + 26;
    }
    nearest.taken = true;
    player.carrying = nearest;
    game.toast = nearest.correct
      ? `${nearest.name} in hand. To the glowing mark.`
      : `${nearest.name}? That is the wrong prop.`;
    game.toastTime = 2.2;
    audio.pickup();
    return;
  }
  if (player.carrying) {
    player.carrying.taken = false;
    player.carrying.x = player.x + 34;
    player.carrying.y = player.y + 26;
    game.toast = `${player.carrying.name} put down.`;
    game.toastTime = 1.6;
    player.carrying = null;
  }
}

function updatePlayer(dt) {
  const game = app.game;
  const player = game.player;
  if (player.hiddenInRack) {
    player.moving = false;
    player.sprinting = false;
    return;
  }
  let dx = 0;
  let dy = 0;
  if (app.keys.has('a') || app.keys.has('arrowleft')) dx -= 1;
  if (app.keys.has('d') || app.keys.has('arrowright')) dx += 1;
  if (app.keys.has('w') || app.keys.has('arrowup')) dy -= 1;
  if (app.keys.has('s') || app.keys.has('arrowdown')) dy += 1;
  const length = Math.hypot(dx, dy);
  player.moving = length > 0;
  player.crouching = app.keys.has('c');
  player.sprinting = (app.keys.has('shift')) && !player.crouching;
  if (player.moving) {
    dx /= length;
    dy /= length;
    const speed = player.sprinting ? SPRINT_SPEED : player.crouching ? CROUCH_SPEED : WALK_SPEED;
    moveWithCollision(game.set, player, dx * speed * dt, dy * speed * dt, PLAYER_RADIUS);
    player.angle = Math.atan2(dy, dx);
    player.walkPhase += dt * (player.sprinting ? 13 : player.crouching ? 6 : 9.5);
  }
  game.aim = aimPoint(game, { x: app.mouse.x, y: app.mouse.y - TOP_BAR_H });
}

function updatePickups() {
  const game = app.game;
  const player = game.player;
  for (const item of game.pages) {
    if (!item.taken && distance(player.x, player.y, item.x, item.y) < 34) {
      item.taken = true;
      game.pagesTaken += 1;
      game.toast = `Script page ${game.pagesTaken}/3 collected.`;
      game.toastTime = 1.8;
      audio.page();
    }
  }
  if (!game.propPlaced && player.carrying?.correct &&
      distance(player.x, player.y, game.set.mark.x, game.set.mark.y) < 56) {
    player.carrying.placed = true;
    player.carrying.taken = false;
    player.carrying = null;
    game.propPlaced = true;
    game.toast = 'Prop placed. Leave through the WINGS door.';
    game.toastTime = 2.6;
    audio.placeProp();
  }
  const exit = game.set.exit;
  const inExit = player.x > exit.x - 8 && player.x < exit.x + exit.w + 8 &&
    player.y > exit.y - 8 && player.y < exit.y + exit.h + 8;
  if (inExit && game.propPlaced) completeSet();
  else if (inExit && !game.propPlaced && game.toastTime <= 0) {
    game.toast = 'WINGS is locked until the correct prop is on its mark.';
    game.toastTime = 2;
  }
}

function updateCrew(dt) {
  const game = app.game;
  const scale = difficultyScale();
  game.playerSafeInCone = false;
  game.playerExposed = false;
  game.playerHeard = false;
  const stimuli = game.crew.map((member) => stimulusFor(game, member, scale));
  game.crew.forEach((member, index) => {
    const stimulus = stimuli[index];
    if (stimulus.safeSeen) {
      game.playerSafeInCone = true;
      if (!member.greetedSafe && member.suspicion < 10) {
        member.greetedSafe = true;
        say(member, 'Places, please.', 1.7);
      }
    }
    if (stimulus.seen) game.playerExposed = true;
    if (stimulus.heard) game.playerHeard = true;
    const before = member.suspicion;
    if (stimulus.fillRate > 0) {
      member.suspicion += stimulus.fillRate * dt;
    } else if (member.state !== 'chase') {
      const decay = game.player.hiddenInRack || game.smoke.length > 0 ? 15 : 3.5;
      member.suspicion -= decay * dt;
    }
    member.suspicion = clamp(member.suspicion, 0, 100);
    game.maxSuspicion = Math.max(game.maxSuspicion, member.suspicion);
    if (before < 34 && member.suspicion >= 34) audio.suspicious();
    if (member.suspicion > NEAR_MISS_AT && member.suspicion < 100) member.nearMissArmed = true;
    updateCrewMember(game.set, member, stimulus, dt);
    member.coneState = coneStateFor(member, stimulus);
    if (member.nearMissArmed && !stimulus.seen && !stimulus.heard &&
        member.unseenTime > 0.45 && member.state !== 'chase') {
      member.nearMissArmed = false;
      game.nearMisses += 1;
      game.toast = `NEAR MISS! ${member.name} almost had you.`;
      game.toastTime = 2.2;
      audio.nearMiss();
    }
    if (member.state === 'chase' &&
        distance(member.x, member.y, game.player.x, game.player.y) < 31 &&
        !game.player.hiddenInRack) {
      caughtBy(member);
    }
  });
  game.pendingLure = null;
  const frame = cameraFrameStatus(game);
  if (frame.recording && !game.wasRecording) audio.takeStart();
  game.wasRecording = frame.recording;
}

function update(dt) {
  const game = app.game;
  if (!game || app.screen !== 'playing' || app.frozen) return;
  game.elapsed += dt;
  game.toastTime = Math.max(0, game.toastTime - dt);
  game.caughtFlash = Math.max(0, game.caughtFlash - dt);
  updatePlayer(dt);
  updateLure(game, dt, audio);
  updateSmoke(game, dt);
  updateCrew(dt);
  if (app.screen === 'playing') updatePickups();
  audio.updateFootsteps(dt, game);
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (app.screen === 'menu') drawMenu(ctx, app);
  else if (app.screen === 'howto') drawHowTo(ctx, app);
  else if (app.screen === 'results') drawResults(ctx, app);
  else if (app.game) {
    drawScene(ctx, app.game);
    drawHud(ctx, app.game);
    if (app.screen === 'paused') drawPause(ctx, app);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - app.lastFrame) / 1000);
  app.lastFrame = now;
  update(dt);
  draw();
  app.statusClock -= dt;
  if (app.statusClock <= 0 && statusLine) {
    app.statusClock = 1.5;
    statusLine.textContent = app.game && (app.screen === 'playing' || app.screen === 'paused')
      ? objectiveText(app.game)
      : 'STAND-IN set select';
  }
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function activeButtons() {
  if (app.screen === 'menu') return menuButtons(app);
  if (app.screen === 'howto') return howToButtons();
  if (app.screen === 'paused') return pauseButtons();
  if (app.screen === 'results') return resultButtons(app);
  return [];
}

function pressButton(id) {
  audio.ensure();
  if (id.startsWith('set-')) {
    const index = Number(id.slice(4));
    if (SETS[index].number <= app.save.unlocked) startSet(index);
  } else if (id.startsWith('difficulty-')) {
    app.save.difficulty = id.slice('difficulty-'.length);
    storeSave(app.save);
  } else if (id === 'howto') app.screen = 'howto';
  else if (id === 'back-menu' || id === 'quit-menu') app.screen = 'menu';
  else if (id === 'resume') app.screen = 'playing';
  else if (id === 'restart' || id === 'replay') startSet(app.game.setIndex);
  else if (id === 'next-set') startSet(Math.min(SETS.length - 1, app.game.setIndex + 1));
}

canvas.addEventListener('mousemove', (event) => {
  app.mouse = canvasPoint(event);
  const hit = activeButtons().find((button) =>
    app.mouse.x >= button.x && app.mouse.x <= button.x + button.w &&
    app.mouse.y >= button.y && app.mouse.y <= button.y + button.h);
  app.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : app.screen === 'playing' ? 'crosshair' : 'default';
});

canvas.addEventListener('click', (event) => {
  audio.ensure();
  app.mouse = canvasPoint(event);
  const hit = activeButtons().find((button) =>
    app.mouse.x >= button.x && app.mouse.x <= button.x + button.w &&
    app.mouse.y >= button.y && app.mouse.y <= button.y + button.h);
  if (hit) {
    pressButton(hit.id);
    return;
  }
  if (app.screen === 'playing' && app.game) {
    throwLure(app.game, { x: app.mouse.x, y: app.mouse.y - TOP_BAR_H }, audio);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  audio.ensure();
  if (key === 'm') {
    app.save.muted = !app.save.muted;
    audio.setMuted(app.save.muted);
    storeSave(app.save);
    if (app.game) {
      app.game.toast = app.save.muted ? 'Sound muted.' : 'Sound on.';
      app.game.toastTime = 1.4;
    }
    return;
  }
  if (app.screen === 'playing' && app.game) {
    if (key === 'p' || key === 'escape') { app.screen = 'paused'; return; }
    if (key === 'r') { startSet(app.game.setIndex); return; }
    if (key === 'e' && !event.repeat) interact();
    if (key === 'q' && !event.repeat) {
      throwLure(app.game, { x: app.mouse.x, y: app.mouse.y - TOP_BAR_H }, audio);
    }
    if (key === 'f' && !event.repeat) puffSmoke(app.game, audio);
    if (key === 'c' && !event.repeat && nearestRack(app.game, 70)) {
      toggleRackHide(app.game, audio);
    }
  } else if (app.screen === 'paused') {
    if (key === 'p' || key === 'escape') app.screen = 'playing';
    if (key === 'r') startSet(app.game.setIndex);
  } else if (app.screen === 'howto' && key === 'escape') {
    app.screen = 'menu';
  }
  app.keys.add(key === 'shift' ? 'shift' : key);
});

window.addEventListener('keyup', (event) => {
  app.keys.delete(event.key.toLowerCase());
});
window.addEventListener('blur', () => app.keys.clear());
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const setParam = params.get('set');
if (shot) stageShot(shot, app);
else if (setParam !== null) {
  const index = clamp(Number(setParam) || 0, 0, SETS.length - 1);
  app.save.unlocked = SETS.length;
  startSet(index);
}

fitCanvas();
requestAnimationFrame(frame);

// Test hook for automated playtests. It exposes the same state the game
// itself uses; nothing here changes gameplay for a human player.
window.__standin = { app, startSet, stageShot: (name) => stageShot(name, app), SETS };
