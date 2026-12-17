// Screenshot staging for STAND-IN.
// Each shot is a real game state rendered by the normal renderer: a set is
// started, the player and crew are placed through the same fields gameplay
// uses, and the frame freezes. No composed images and no fake HUD.

function giveCostumeAndProp(game) {
  game.player.inCostume = true;
  const correct = game.props.find((item) => item.correct);
  correct.taken = true;
  game.player.carrying = correct;
  return correct;
}

function placePlayer(game, x, y, angle = 0) {
  game.player.x = x;
  game.player.y = y;
  game.player.angle = angle;
  game.player.moving = false;
  game.player.sprinting = false;
  game.player.crouching = false;
}

function stageShot(name, app) {
  app.frozen = true;
  if (name === 'menu' || name === 'sets') {
    app.save.unlocked = 7;
    app.save.sets = {
      western: { stars: 3, ghost: true, bestTime: 74, pages: 3 },
      pirate: { stars: 2, ghost: false, bestTime: 96, pages: 2 },
      hospital: { stars: 3, ghost: true, bestTime: 88, pages: 3 },
      lunar: { stars: 2, ghost: false, bestTime: 112, pages: 1 },
      castle: { stars: 1, ghost: false, bestTime: 129, pages: 0 },
    };
    app.screen = 'menu';
    return;
  }
  if (name === 'take') {
    app.startSet(3);
    const game = app.game;
    giveCostumeAndProp(game);
    placePlayer(game, 848, 318, 0.2);
    game.elapsed = 48.5;
    game.pagesTaken = 1;
    game.pages[0].taken = true;
    game.smokeCharges = 2;
    game.smoke.push({ x: 966, y: 330, radius: 96, secondsLeft: 2.4 });
    game.toast = 'TAKE! Smoke blocks the camera view.';
    game.toastTime = 3;
    const director = game.crew.find((member) => member.kind === 'director');
    director.suspicion = 41;
    director.state = 'suspicious';
    director.speech = 'Hold on...';
    director.speechTime = 3;
    director.coneState = 'amber';
    const petra = game.crew.find((member) => member.name === 'Petra');
    if (petra) { petra.x = 1064; petra.y = 168; }
    app.screen = 'playing';
    return;
  }
  if (name === 'near' || name === 'search') {
    app.startSet(5);
    const game = app.game;
    giveCostumeAndProp(game);
    placePlayer(game, 430, 386, -0.4);
    game.elapsed = 67;
    game.pagesTaken = 2;
    game.pages[0].taken = true;
    game.pages[1].taken = true;
    game.nearMisses = 1;
    game.maxSuspicion = 78;
    game.toast = 'NEAR MISS! Suspicion peaked at 78%.';
    game.toastTime = 3;
    const mateo = game.crew.find((member) => member.name === 'Mateo');
    mateo.x = 760;
    mateo.y = 300;
    mateo.angle = Math.PI;
    mateo.suspicion = 78;
    mateo.state = 'search';
    mateo.speech = 'Where did they go?';
    mateo.speechTime = 3;
    mateo.coneState = 'amber';
    const tomas = game.crew.find((member) => member.name === 'Tomas');
    tomas.suspicion = 46;
    tomas.state = 'suspicious';
    tomas.speech = 'Hold on...';
    tomas.speechTime = 3;
    tomas.coneState = 'amber';
    app.screen = 'playing';
    return;
  }
  // Cover: Western Street, the brightest set. The player in costume stands
  // inside Marta's green cone carrying the sheriff badge, while Rex the
  // director's amber cone is cut by the bank flat.
  app.startSet(0);
  const game = app.game;
  giveCostumeAndProp(game);
  placePlayer(game, 398, 238, 0);
  game.elapsed = 38;
  game.pagesTaken = 1;
  game.pages[0].taken = true;
  game.playerSafeInCone = true;
  game.toast = '';
  game.toastTime = 0;
  const marta = game.crew.find((member) => member.name === 'Marta');
  marta.x = 252;
  marta.y = 238;
  marta.angle = 0;
  marta.coneState = 'green';
  marta.speech = 'Places, please.';
  marta.speechTime = 3;
  const rex = game.crew.find((member) => member.name === 'Rex');
  rex.angle = -2.25;
  rex.suspicion = 58;
  rex.state = 'suspicious';
  rex.speech = 'Hold on...';
  rex.speechTime = 3;
  rex.coneState = 'amber';
  const ivy = game.crew.find((member) => member.name === 'Ivy');
  ivy.x = 1096;
  ivy.y = 372;
  ivy.angle = Math.PI;
  ivy.suspicion = 58;
  ivy.state = 'suspicious';
  ivy.speech = 'Heard sprinting!';
  ivy.speechTime = 3;
  ivy.coneState = 'amber';
  const theo = game.crew.find((member) => member.name === 'Theo');
  theo.x = 660;
  theo.y = 606;
  theo.angle = -0.6;
  const june = game.crew.find((member) => member.name === 'June');
  june.x = 852;
  june.y = 574;
  rex.x = 1046;
  rex.y = 606;
  rex.angle = -Math.PI / 2;
  rex.suspicion = 0;
  rex.state = 'patrol';
  rex.speech = '';
  rex.coneState = 'idle';
  app.screen = 'playing';
}
