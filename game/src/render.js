// Rendering for STAND-IN. All art is drawn in code on one 1280x800 canvas:
// bright film sets, raycast cones clipped by cover, named crew with hats and
// speech bubbles, a clapper-bar HUD, and menu, how-to, pause, and results
// screens. Readability beats decoration everywhere a choice is forced.


const FONT = 'Arial, Helvetica, sans-serif';

function rr(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'center', weight = 800) {
  // Floor of 17 canvas px keeps every label at least 13 px at 1024 wide.
  ctx.font = `${weight} ${Math.max(size, 17)}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function pill(ctx, x, y, w, h, fill, stroke = null) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function seededRandom(seed) {
  let state = seed * 2654435761 % 4294967296;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function drawFloor(ctx, set) {
  const p = set.palette;
  ctx.fillStyle = p.floor;
  ctx.fillRect(0, TOP_BAR_H, VIEW_W, SET_H);
  const rand = seededRandom(set.number * 977 + 13);
  if (set.floorPattern === 'planks' || set.floorPattern === 'tile' || set.floorPattern === 'stone') {
    ctx.strokeStyle = p.floorAlt;
    ctx.lineWidth = 3;
    const step = set.floorPattern === 'planks' ? 46 : 64;
    for (let x = 0; x <= VIEW_W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, TOP_BAR_H); ctx.lineTo(x, TOP_BAR_H + SET_H); ctx.stroke();
    }
    for (let y = TOP_BAR_H; y <= TOP_BAR_H + SET_H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
  }
  if (set.floorPattern === 'carpet') {
    ctx.fillStyle = '#c81e3a';
    ctx.fillRect(0, TOP_BAR_H + 246, VIEW_W, 200);
    ctx.fillStyle = '#a41330';
    ctx.fillRect(0, TOP_BAR_H + 246, VIEW_W, 14);
    ctx.fillRect(0, TOP_BAR_H + 432, VIEW_W, 14);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 14]);
    ctx.strokeRect(10, TOP_BAR_H + 262, VIEW_W - 20, 168);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = p.speckle;
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * VIEW_W;
    const y = TOP_BAR_H + rand() * SET_H;
    ctx.globalAlpha = 0.16 + rand() * 0.22;
    if (set.floorPattern === 'leaves') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rand() * 3.14);
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (set.floorPattern === 'craters' && i % 14 === 0) {
      ctx.beginPath(); ctx.ellipse(x, y, 34 + rand() * 30, 13 + rand() * 10, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y, 2 + rand() * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Large soft set dressing: rugs, painted flats shadow, and tape marks, so
  // no quarter of any set is empty floor.
  const decor = seededRandom(set.number * 331 + 7);
  for (let i = 0; i < 7; i += 1) {
    const dx = 90 + decor() * (VIEW_W - 180);
    const dy = TOP_BAR_H + 70 + decor() * (SET_H - 140);
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 120 + decor() * 130, 44 + decor() * 42, decor() * 0.7 - 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i += 1) {
    const tx = 70 + decor() * (VIEW_W - 140);
    const ty = TOP_BAR_H + 50 + decor() * (SET_H - 100);
    ctx.beginPath();
    ctx.moveTo(tx - 13, ty - 13); ctx.lineTo(tx + 13, ty + 13);
    ctx.moveTo(tx + 13, ty - 13); ctx.lineTo(tx - 13, ty + 13);
    ctx.stroke();
  }
  ctx.restore();
  drawBackdropDecor(ctx, set);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, TOP_BAR_H + 3, VIEW_W - 6, SET_H - 6);
}

function drawBackdropDecor(ctx, set) {
  const y = TOP_BAR_H;
  ctx.save();
  if (set.backdrop === 'western') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(1210, y + 54, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15803d';
    for (const x of [36, 1240]) {
      rr(ctx, x, y + 470, 18, 90, 9); ctx.fill();
      rr(ctx, x - 22, y + 500, 14, 42, 7); ctx.fill();
      rr(ctx, x + 26, y + 486, 14, 48, 7); ctx.fill();
    }
  } else if (set.backdrop === 'pirate') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.arc(80 + i * 145, y + SET_H - 24, 34, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (set.backdrop === 'hospital') {
    ctx.fillStyle = '#dc2626';
    for (const x of [60, 1220]) {
      ctx.fillRect(x - 8, y + 34, 16, 48);
      ctx.fillRect(x - 24, y + 50, 48, 16);
    }
  } else if (set.backdrop === 'lunar') {
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath(); ctx.arc(1196, y + 66, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(1182, y + 52, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    const rand = seededRandom(4242);
    for (let i = 0; i < 60; i += 1) ctx.fillRect(rand() * VIEW_W, y + rand() * 90, 3, 3);
  } else if (set.backdrop === 'castle') {
    for (const x of [70, 1210]) {
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 8); ctx.lineTo(x + 26, y + 8); ctx.lineTo(x, y + 96);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(x, y + 42, 11, 0, Math.PI * 2); ctx.fill();
    }
  } else if (set.backdrop === 'jungle') {
    ctx.fillStyle = 'rgba(21,101,52,0.55)';
    const rand = seededRandom(777);
    for (let i = 0; i < 46; i += 1) {
      const x = rand() * VIEW_W;
      const top = i % 2 === 0;
      ctx.beginPath();
      ctx.ellipse(x, top ? y + 8 : y + SET_H - 8, 34, 15, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (set.backdrop === 'premiere') {
    ctx.fillStyle = 'rgba(250,204,21,0.85)';
    const rand = seededRandom(99);
    for (let i = 0; i < 40; i += 1) {
      const x = rand() * VIEW_W;
      const yy = y + 18 + rand() * 60;
      ctx.beginPath(); ctx.arc(x, yy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCrewOnly(ctx, set) {
  const z = set.crewOnly;
  const y = z.y + TOP_BAR_H;
  ctx.save();
  ctx.fillStyle = 'rgba(220,38,38,0.10)';
  ctx.fillRect(z.x, y, z.w, z.h);
  ctx.strokeStyle = 'rgba(185,28,28,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 9]);
  ctx.strokeRect(z.x, y, z.w, z.h);
  ctx.setLineDash([]);
  pill(ctx, z.x + 10, y + 8, 172, 30, '#991b1b');
  text(ctx, 'CREW ONLY', z.x + 96, y + 24, 17, '#ffffff');
  ctx.restore();
}

function drawWall(ctx, set, wallRect) {
  const p = set.palette;
  const y = wallRect.y + TOP_BAR_H;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  rr(ctx, wallRect.x + 7, y + 10, wallRect.w, wallRect.h, 8); ctx.fill();
  rr(ctx, wallRect.x, y, wallRect.w, wallRect.h, 8);
  ctx.fillStyle = p.wall;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, wallRect.x, y, wallRect.w, Math.min(18, wallRect.h), 8);
  ctx.fillStyle = p.wallTop;
  ctx.fill();
  if (wallRect.kind === 'crates' || wallRect.kind === 'blocks' || wallRect.kind === 'barrels') {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wallRect.x + 8, y + 8); ctx.lineTo(wallRect.x + wallRect.w - 8, y + wallRect.h - 8);
    ctx.moveTo(wallRect.x + wallRect.w - 8, y + 8); ctx.lineTo(wallRect.x + 8, y + wallRect.h - 8);
    ctx.stroke();
  } else if (wallRect.kind === 'curtain' || wallRect.kind === 'vines' || wallRect.kind === 'ferns') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    for (let x = wallRect.x + 16; x < wallRect.x + wallRect.w - 8; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + wallRect.h - 6); ctx.stroke();
    }
  } else if (wallRect.kind === 'fence' || wallRect.kind === 'stanchions') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let yy = y + 12; yy < y + wallRect.h - 6; yy += 30) ctx.fillRect(wallRect.x + 6, yy, wallRect.w - 12, 7);
  } else if (wallRect.kind === 'tapestry' || wallRect.kind === 'backdrop') {
    ctx.fillStyle = set.palette.accent;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(wallRect.x + 14, y + 22, wallRect.w - 28, Math.max(10, wallRect.h - 32));
    ctx.globalAlpha = 1;
  }
  if (wallRect.w >= 92) {
    text(ctx, wallRect.label, wallRect.x + wallRect.w / 2, y + wallRect.h / 2 + 7, 17, '#ffffff');
  } else if (wallRect.h >= 120) {
    ctx.save();
    ctx.translate(wallRect.x + wallRect.w / 2, y + wallRect.h / 2);
    ctx.rotate(-Math.PI / 2);
    text(ctx, wallRect.label, 0, 0, 15, '#ffffff');
    ctx.restore();
  }
  ctx.restore();
}

function drawRack(ctx, set, item, game) {
  const y = item.y + TOP_BAR_H;
  const near = Math.hypot(game.player.x - item.x, game.player.y - item.y) < 62;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(item.x, y + 38, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(item.x - 34, y + 36); ctx.lineTo(item.x - 34, y - 38);
  ctx.lineTo(item.x + 34, y - 38); ctx.lineTo(item.x + 34, y + 36);
  ctx.stroke();
  const colors = [set.costumeColor, '#0ea5e9', '#f59e0b', '#ec4899'];
  colors.forEach((color, i) => {
    const x = item.x - 27 + i * 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x + 15, y - 34);
    ctx.lineTo(x + 18, y + 22);
    ctx.lineTo(x - 3, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2; ctx.stroke();
  });
  const rackLabelX = clamp(item.x - 78, 6, VIEW_W - 162);
  pill(ctx, rackLabelX, y + 42, 156, 28, near ? '#14532d' : '#1f2937');
  text(ctx, near ? 'E: COSTUME' : 'COSTUME RACK', rackLabelX + 78, y + 57, 17, '#ffffff');
  if (game.player.hiddenInRack && near) {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(item.x - 8, y - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(item.x + 8, y - 8, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPropIcon(ctx, id, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3;
  if (id === 'badge' || id === 'trophy' || id === 'crown' || id === 'idol') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#a16207';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? 17 : 8;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'flag') {
    ctx.strokeStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(-4, 18); ctx.lineTo(-4, -18); ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(20, -11); ctx.lineTo(-4, -3); ctx.closePath(); ctx.fill();
  } else if (id === 'map' || id === 'stethoscope') {
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#92400e';
    rr(ctx, -18, -12, 36, 24, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-2, -4); ctx.lineTo(8, 3); ctx.stroke();
    text(ctx, 'X', 12, -5, 13, '#dc2626');
  } else {
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#0369a1';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, '?', 0, 1, 18, '#0369a1');
  }
  ctx.restore();
}

function drawProps(ctx, game) {
  for (const item of game.props) {
    if (item.taken || item.placed) continue;
    const y = item.y + TOP_BAR_H;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(item.x, y + 22, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78350f';
    rr(ctx, item.x - 30, y + 8, 60, 16, 5); ctx.fill();
    drawPropIcon(ctx, item.id, item.x, y - 8, 1.05);
    pill(ctx, item.x - 86, y + 28, 172, 27, 'rgba(17,24,39,0.88)');
    text(ctx, item.name.toUpperCase(), item.x, y + 42, 17, '#ffffff');
    ctx.restore();
  }
}

function drawMarkAndExit(ctx, game, time) {
  const set = game.set;
  const markY = set.mark.y + TOP_BAR_H;
  ctx.save();
  const pulse = 1 + Math.sin(time * 4) * 0.08;
  ctx.fillStyle = 'rgba(250,204,21,0.35)';
  ctx.beginPath(); ctx.ellipse(set.mark.x, markY, 84 * pulse, 46 * pulse, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(set.mark.x, markY, 66 * pulse, 36 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(set.mark.x - 32, markY - 20); ctx.lineTo(set.mark.x + 32, markY + 20);
  ctx.moveTo(set.mark.x + 32, markY - 20); ctx.lineTo(set.mark.x - 32, markY + 20);
  ctx.stroke();
  if (game.propPlaced) {
    const correct = game.props.find((item) => item.correct);
    drawPropIcon(ctx, correct.id, set.mark.x, markY - 34, 1.15);
  }
  pill(ctx, set.mark.x - 96, markY + 42, 192, 30, '#92400e', '#facc15');
  text(ctx, game.propPlaced ? 'PROP PLACED' : set.mark.label, set.mark.x, markY + 58, 17, '#fef3c7');

  const exit = set.exit;
  const exitY = exit.y + TOP_BAR_H;
  ctx.fillStyle = 'rgba(250,204,21,0.3)';
  rr(ctx, exit.x - 16, exitY - 16, exit.w + 32, exit.h + 28, 14); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, exit.x + 2, exitY + 10, exit.w + 8, exit.h, 8); ctx.fill();
  rr(ctx, exit.x - 6, exitY, exit.w + 12, exit.h, 8);
  ctx.fillStyle = game.propPlaced ? '#14532d' : '#374151';
  ctx.fill();
  ctx.strokeStyle = game.propPlaced ? '#4ade80' : '#facc15';
  ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = game.propPlaced ? '#22c55e' : '#6b7280';
  ctx.fillRect(exit.x + 6, exitY + 46, exit.w - 12, exit.h - 58);
  const wingsW = exit.w + 48;
  const wingsX = clamp(exit.x - 24, 4, VIEW_W - wingsW - 4);
  pill(ctx, wingsX, exitY - 8, wingsW, 44, '#111827', '#facc15');
  text(ctx, 'WINGS', wingsX + wingsW / 2, exitY + 15, 29, '#facc15');
  text(ctx, game.propPlaced ? 'EXIT OPEN' : 'LOCKED', exit.x + exit.w / 2, exitY + exit.h - 17, 17, '#ffffff');
  ctx.restore();
}

function drawPages(ctx, game, time) {
  for (const item of game.pages) {
    if (item.taken) continue;
    const y = item.y + TOP_BAR_H + Math.sin(time * 3 + item.x) * 3;
    ctx.save();
    ctx.translate(item.x, y);
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    rr(ctx, -13, -14, 30, 38, 3); ctx.fill();
    ctx.fillStyle = '#ffffff';
    rr(ctx, -15, -19, 30, 38, 3); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#64748b';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath(); ctx.moveTo(-9, -9 + i * 7); ctx.lineTo(9, -9 + i * 7); ctx.stroke();
    }
    ctx.restore();
    text(ctx, 'PAGE', item.x, y + 30, 11, '#1f2937');
  }
}

function drawSigns(ctx, set) {
  for (const item of set.signs) {
    const y = item.y + TOP_BAR_H;
    const w = Math.max(210, item.text.length * 11.6);
    const fill = item.tone === 'good' ? '#14532d' : item.tone === 'warn' ? '#7f1d1d' : '#1e3a5f';
    const signX = clamp(item.x - w / 2, 6, VIEW_W - w - 6);
    pill(ctx, signX, y - 17, w, 34, fill, 'rgba(255,255,255,0.8)');
    text(ctx, item.text, signX + w / 2, y + 1, 17, '#ffffff');
  }
}

function coneColors(state) {
  if (state === 'green') return { fill: 'rgba(34,197,94,0.46)', stroke: '#15803d' };
  if (state === 'amber') return { fill: 'rgba(245,158,11,0.52)', stroke: '#b45309' };
  if (state === 'red') return { fill: 'rgba(239,68,68,0.56)', stroke: '#b91c1c' };
  return { fill: 'rgba(250,204,21,0.27)', stroke: 'rgba(161,98,7,0.8)' };
}

function drawCones(ctx, game) {
  for (const member of game.crew) {
    const spec = CREW_KINDS[member.kind];
    if (spec.coneRange > 0) {
      const polygon = visionConePolygon(game.set, member, spec.coneRange, spec.coneHalfAngle);
      const colors = coneColors(member.coneState);
      ctx.save();
      ctx.beginPath();
      polygon.forEach((point, i) => {
        const y = point.y + TOP_BAR_H;
        if (i === 0) ctx.moveTo(point.x, y); else ctx.lineTo(point.x, y);
      });
      ctx.closePath();
      ctx.fillStyle = colors.fill;
      ctx.fill();
      // Dark under-edge first, so where cover cuts the cone the cut reads
      // as a hard shadow line even at thumbnail size.
      ctx.strokeStyle = 'rgba(17,24,39,0.55)';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = colors.stroke;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    if (member.kind === 'boom') {
      const y = member.y + TOP_BAR_H;
      ctx.save();
      ctx.strokeStyle = member.heardNow ? 'rgba(220,38,38,0.95)' : 'rgba(180,83,9,0.75)';
      ctx.fillStyle = member.heardNow ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.10)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(member.x, y, spec.hearingRadius, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, member.x - 72, y - spec.hearingRadius - 16, 144, 28, '#92400e');
      text(ctx, 'HEARING', member.x, y - spec.hearingRadius - 1, 17, '#ffffff');
      ctx.restore();
    }
  }
}

function drawCameraFrames(ctx, game) {
  const frame = cameraFrameStatus(game);
  for (const member of game.crew) {
    if (member.kind !== 'camera') continue;
    const rect = member.data.frame;
    const y = rect.y + TOP_BAR_H;
    const memberY = member.y + TOP_BAR_H;
    ctx.save();
    ctx.strokeStyle = frame.recording ? 'rgba(220,38,38,0.9)' : 'rgba(34,197,94,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(member.x, memberY);
    ctx.lineTo(rect.x, y);
    ctx.moveTo(member.x, memberY);
    ctx.lineTo(rect.x + rect.w, y + rect.h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = frame.recording ? 'rgba(239,68,68,0.13)' : 'rgba(34,197,94,0.08)';
    ctx.fillRect(rect.x, y, rect.w, rect.h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = frame.recording ? '#dc2626' : '#16a34a';
    const c = 34;
    const corners = [
      [rect.x, y, 1, 1], [rect.x + rect.w, y, -1, 1],
      [rect.x, y + rect.h, 1, -1], [rect.x + rect.w, y + rect.h, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c);
      ctx.stroke();
    }
    pill(ctx, rect.x + 10, y + rect.h - 42, 184, 32, frame.recording ? '#991b1b' : '#14532d');
    if (frame.recording) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(rect.x + 36, y + rect.h - 25, 7, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, frame.recording ? 'REC  TAKE' : 'STANDBY', rect.x + 102 + (frame.recording ? 12 : 0), y + rect.h - 25, 19, '#ffffff');
    ctx.restore();
  }
}

function drawHat(ctx, hat, x, y, angle, trim) {
  ctx.save();
  ctx.translate(x, y);
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  if (hat === 'cap' || hat === 'visor') {
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(0, 0, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-14, -3, 28, 6);
    ctx.beginPath(); ctx.ellipse(fx * 15, fy * 8, 13, 6, angle, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'beret') {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(-2, -8, 16, 8, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-2, -19, 4, 7);
  } else if (hat === 'phones') {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -2, 14, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = '#111827';
    rr(ctx, -18, -6, 8, 15, 3); ctx.fill();
    rr(ctx, 10, -6, 8, 15, 3); ctx.fill();
  } else if (hat === 'star') {
    ctx.fillStyle = trim;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 11 : 5;
      const px = Math.cos(a) * r;
      const py = -13 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawPerson(ctx, actor, options) {
  const y = actor.y + TOP_BAR_H;
  const bob = actor.moving ? Math.sin(actor.walkPhase) * 2.4 : 0;
  ctx.save();
  const scale = options.scale || 1.18;
  ctx.translate(actor.x, y + 26);
  ctx.scale(scale, scale);
  ctx.translate(-actor.x, -(y + 26));
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(actor.x, y + 24, 21, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (options.ring) {
    ctx.strokeStyle = options.ring;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(actor.x, y + 22, 27, 12, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const legSwing = actor.moving ? Math.sin(actor.walkPhase) * 7 : 0;
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(actor.x - 6, y + 10 + bob * 0.3); ctx.lineTo(actor.x - 8 + legSwing, y + 25);
  ctx.moveTo(actor.x + 6, y + 10 + bob * 0.3); ctx.lineTo(actor.x + 8 - legSwing, y + 25);
  ctx.stroke();
  rr(ctx, actor.x - 15, y - 16 + bob, 30, 34, 10);
  ctx.fillStyle = options.coat;
  ctx.fill();
  ctx.strokeStyle = options.outline || 'rgba(17,24,39,0.65)';
  ctx.lineWidth = options.player ? 4 : 3;
  ctx.stroke();
  ctx.fillStyle = options.trim;
  ctx.fillRect(actor.x - 15, y + 8 + bob, 30, 6);
  if (options.badge === 'star') {
    // In costume reads from the sprite alone: big gold star on the chest.
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 11 : 5;
      const px = actor.x + Math.cos(a) * r;
      const py = y - 4 + bob + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (options.badge === 'cross') {
    // Out of costume: grey coat, red cross on the chest, no star hat.
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(actor.x - 9, y - 13 + bob); ctx.lineTo(actor.x + 9, y + 5 + bob);
    ctx.moveTo(actor.x + 9, y - 13 + bob); ctx.lineTo(actor.x - 9, y + 5 + bob);
    ctx.stroke();
  }
  ctx.strokeStyle = options.coat;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(actor.x - 14, y - 8 + bob); ctx.lineTo(actor.x - 21, y + 8 - legSwing * 0.5 + bob);
  ctx.moveTo(actor.x + 14, y - 8 + bob); ctx.lineTo(actor.x + 21, y + 8 + legSwing * 0.5 + bob);
  ctx.stroke();
  ctx.fillStyle = options.skin || '#f2c49b';
  ctx.beginPath(); ctx.arc(actor.x, y - 27 + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(17,24,39,0.55)';
  ctx.lineWidth = 2; ctx.stroke();
  const fx = Math.cos(actor.angle);
  const fy = Math.sin(actor.angle);
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(actor.x + fx * 6 - fy * 4, y - 28 + bob + fy * 4, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(actor.x + fx * 6 + fy * 4, y - 28 + bob + fy * 4, 2.2, 0, Math.PI * 2); ctx.fill();
  drawHat(ctx, options.hat, actor.x, y - 27 + bob, actor.angle, options.trim);
  ctx.restore();
}

function drawCrewMember(ctx, member) {
  const spec = CREW_KINDS[member.kind];
  const moving = member.state === 'chase' || member.state === 'investigate' ||
    member.state === 'return' || (member.state === 'patrol' && spec.patrolSpeed > 0);
  drawPerson(ctx, { ...member, moving }, {
    coat: spec.coat, trim: { ad: '#facc15', director: '#f9a8d4', camera: '#a3e635', boom: '#fb923c' }[member.kind], hat: spec.hat,
  });
  const y = member.y + TOP_BAR_H;
  if (member.kind === 'camera') {
    ctx.save();
    ctx.translate(member.x + Math.cos(member.angle) * 30, y + Math.sin(member.angle) * 24);
    ctx.rotate(member.angle);
    ctx.fillStyle = '#111827';
    rr(ctx, -8, -13, 34, 26, 5); ctx.fill();
    ctx.fillStyle = '#374151';
    ctx.fillRect(24, -7, 14, 14);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(4, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (member.kind === 'boom') {
    ctx.save();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(member.x + 12, y - 8);
    ctx.lineTo(member.x + Math.cos(member.angle - 0.7) * 74, y + Math.sin(member.angle - 0.7) * 62 - 34);
    ctx.stroke();
    const bx = member.x + Math.cos(member.angle - 0.7) * 74;
    const by = y + Math.sin(member.angle - 0.7) * 62 - 34;
    ctx.fillStyle = '#374151';
    ctx.beginPath(); ctx.ellipse(bx, by, 15, 9, member.angle, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (member.kind === 'director') {
    ctx.save();
    ctx.translate(member.x + Math.cos(member.angle) * 28, y + Math.sin(member.angle) * 20);
    ctx.rotate(member.angle);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(26, -15); ctx.lineTo(26, 15); ctx.lineTo(0, 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  if (member.kind === 'ad') {
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    rr(ctx, member.x + 16, y - 2, 17, 23, 3); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  const label = `${member.name} · ${spec.short}`;
  pill(ctx, member.x - 72, y + 34, 144, 27, 'rgba(17,24,39,0.82)');
  text(ctx, label, member.x, y + 48, 17, '#ffffff');
  if (member.suspicion > 1 || member.state === 'chase') {
    const pct = Math.round(member.suspicion);
    const color = pct >= 100 ? '#dc2626' : pct >= 70 ? '#ea580c' : pct >= 34 ? '#d97706' : '#65a30d';
    pill(ctx, member.x - 48, y - 96, 96, 32, '#111827', color);
    text(ctx, `${pct}%`, member.x, y - 79, 21, '#ffffff');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(member.x - 40, y - 66, 80, 6);
    ctx.fillStyle = color;
    ctx.fillRect(member.x - 40, y - 66, 80 * clamp(pct / 100, 0, 1), 6);
  }
  if (member.speechTime > 0 && member.speech) {
    const w = Math.max(96, member.speech.length * 10.6 + 28);
    const bx = clamp(member.x - w / 2, 6, VIEW_W - w - 6);
    const by = y - 142;
    ctx.save();
    rr(ctx, bx, by, w, 40, 12);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(member.x - 8, by + 40); ctx.lineTo(member.x + 8, by + 40); ctx.lineTo(member.x, by + 53);
    ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
    text(ctx, member.speech, bx + w / 2, by + 21, 17, '#111827');
    ctx.restore();
  }
}

function drawPlayer(ctx, game) {
  const player = game.player;
  if (player.hiddenInRack) return;
  const y = player.y + TOP_BAR_H;
  if (player.sprinting && player.moving) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,38,38,0.55)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(player.x, y + 20, 24 + i * 17, 10 + i * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawPerson(ctx, player, {
    coat: player.inCostume ? game.set.costumeColor : '#4b5563',
    trim: player.inCostume ? game.set.costumeTrim : '#d1d5db',
    hat: player.inCostume ? 'star' : 'cap',
    badge: player.inCostume ? 'star' : 'cross',
    scale: 1.42,
    player: true,
    outline: '#ffffff',
    ring: player.inCostume ? '#22c55e' : '#facc15',
  });
  pill(ctx, player.x - 44, y + 38, 88, 29, player.inCostume ? '#14532d' : '#713f12', '#ffffff');
  text(ctx, 'YOU', player.x, y + 53, 19, '#ffffff');
  if (player.carrying) {
    drawPropIcon(ctx, player.carrying.id, player.x + 36, y - 54, 1.25);
    pill(ctx, player.x - 92, y - 104, 184, 29, player.carrying.correct ? '#14532d' : '#991b1b');
    text(ctx, player.carrying.name.toUpperCase(), player.x, y - 89, 17, '#ffffff');
  }
  const violation = behaviorViolation(game);
  const frame = cameraFrameStatus(game);
  let callout = null;
  let fill = '#14532d';
  if (frame.dangerous) { callout = 'IN FRAME DURING TAKE!'; fill = '#991b1b'; }
  else if (game.playerSafeInCone && !violation) callout = 'IN COSTUME: SAFE';
  else if (violation && (game.playerExposed || game.playerHeard)) {
    callout = violation.label;
    fill = violation.id === 'no-costume' ? '#991b1b' : '#92400e';
  }
  if (callout) {
    const w = Math.max(220, callout.length * 13 + 34);
    const bx = clamp(player.x - w / 2, 6, VIEW_W - w - 6);
    const by = clamp(y - 162, TOP_BAR_H + 8, VIEW_H - BOTTOM_BAR_H - 58);
    pill(ctx, bx, by, w, 44, fill, '#ffffff');
    text(ctx, callout, bx + w / 2, by + 23, 21, '#ffffff');
  }
}

function drawTools(ctx, game) {
  for (const cloud of game.smoke) {
    const y = cloud.y + TOP_BAR_H;
    ctx.save();
    for (let i = 0; i < 15; i += 1) {
      const angle = i * 2.399;
      const dist = (i % 5) * cloud.radius * 0.17;
      const cx = cloud.x + Math.cos(angle) * dist;
      const cy = y + Math.sin(angle) * dist * 0.72;
      const r = cloud.radius * (0.34 + (i % 4) * 0.08);
      ctx.fillStyle = `rgba(241,245,249,${0.34 + (i % 3) * 0.1})`;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (game.lureFlight) {
    const lure = game.lureFlight;
    const t = lure.t;
    const x = lure.fromX + (lure.toX - lure.fromX) * t;
    const y = lure.fromY + (lure.toY - lure.fromY) * t - Math.sin(t * Math.PI) * 54 + TOP_BAR_H;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 9);
    ctx.fillStyle = '#ffffff';
    rr(ctx, -15, -10, 30, 20, 3); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.stroke();
    ctx.restore();
  }
  if (game.lureRing) {
    const ring = game.lureRing;
    const y = ring.y + TOP_BAR_H;
    ctx.save();
    ctx.strokeStyle = 'rgba(14,165,233,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(ring.x, y, 20 + ring.age * 90, 10 + ring.age * 42, 0, 0, Math.PI * 2); ctx.stroke();
    pill(ctx, ring.x - 66, y - 48, 132, 25, '#075985');
    text(ctx, 'CALL SHEET NOISE', ring.x, y - 35, 12, '#ffffff');
    ctx.restore();
  }
  if (game.aim && !game.player.hiddenInRack) {
    ctx.save();
    ctx.strokeStyle = 'rgba(14,165,233,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(game.player.x, game.player.y + TOP_BAR_H);
    ctx.lineTo(game.aim.x, game.aim.y + TOP_BAR_H);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(game.aim.x, game.aim.y + TOP_BAR_H, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function objectiveTarget(game) {
  if (!game.player.inCostume) {
    let best = game.set.racks[0];
    let bestDist = Infinity;
    for (const item of game.set.racks) {
      const d = Math.hypot(game.player.x - item.x, game.player.y - item.y);
      if (d < bestDist) { best = item; bestDist = d; }
    }
    return best;
  }
  if (!game.propPlaced && !game.player.carrying?.correct) {
    return game.props.find((item) => item.correct && !item.placed);
  }
  if (!game.propPlaced) return game.set.mark;
  return { x: game.set.exit.x + game.set.exit.w / 2, y: game.set.exit.y + game.set.exit.h / 2 };
}

function drawObjectiveArrow(ctx, game, time) {
  const target = objectiveTarget(game);
  if (!target) return;
  const y = target.y + TOP_BAR_H - 72 + Math.sin(time * 5) * 6;
  ctx.save();
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(target.x - 25, y - 22);
  ctx.lineTo(target.x + 25, y - 22);
  ctx.lineTo(target.x, y + 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawScene(ctx, game) {
  const time = game.elapsed;
  drawFloor(ctx, game.set);
  drawCrewOnly(ctx, game.set);
  drawCameraFrames(ctx, game);
  drawCones(ctx, game);
  drawMarkAndExit(ctx, game, time);
  drawPages(ctx, game, time);
  for (const wallRect of game.set.walls) drawWall(ctx, game.set, wallRect);
  for (const item of game.set.racks) drawRack(ctx, game.set, item, game);
  drawProps(ctx, game);
  drawSigns(ctx, game.set);
  const actors = [
    ...game.crew.map((member) => ({ y: member.y, draw: () => drawCrewMember(ctx, member) })),
    { y: game.player.y, draw: () => drawPlayer(ctx, game) },
  ].sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();
  drawTools(ctx, game);
  drawObjectiveArrow(ctx, game, time);
  if (game.toast && game.toastTime > 0) {
    const w = Math.max(300, game.toast.length * 11 + 44);
    pill(ctx, VIEW_W / 2 - w / 2, TOP_BAR_H + 14, w, 42, 'rgba(17,24,39,0.94)', '#facc15');
    text(ctx, game.toast, VIEW_W / 2, TOP_BAR_H + 36, 19, '#ffffff');
  }
  if (game.caughtFlash > 0) {
    ctx.fillStyle = `rgba(220,38,38,${Math.min(0.32, game.caughtFlash)})`;
    ctx.fillRect(0, TOP_BAR_H, VIEW_W, SET_H);
    text(ctx, 'CUT! BACK TO YOUR MARK', VIEW_W / 2, TOP_BAR_H + 120, 42, '#ffffff');
  }
}

function objectiveText(game) {
  const correct = game.props.find((item) => item.correct);
  const prop = correct.name.split(' ').pop().toUpperCase();
  if (!game.player.inCostume) return 'GET COSTUME AT RACK (E)';
  if (!game.propPlaced && !game.player.carrying) return `PICK UP THE ${prop} (E)`;
  if (!game.propPlaced && game.player.carrying && !game.player.carrying.correct) {
    return `WRONG PROP: GET THE ${prop} (E)`;
  }
  if (!game.propPlaced) return `CARRY ${prop} TO THE MARK`;
  return 'EXIT THROUGH WINGS';
}

function drawHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, VIEW_W, TOP_BAR_H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 96, TOP_BAR_H); ctx.clip();
  for (let i = -2; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#111827';
    ctx.beginPath();
    ctx.moveTo(i * 28, TOP_BAR_H);
    ctx.lineTo(i * 28 + 18, 0);
    ctx.lineTo(i * 28 + 34, 0);
    ctx.lineTo(i * 28 + 16, TOP_BAR_H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  text(ctx, `SET ${game.set.number}/7`, 108, 20, 17, '#facc15', 'left');
  text(ctx, game.set.name.toUpperCase(), 108, 46, 21, '#ffffff', 'left');
  pill(ctx, 306, 8, 472, 48, '#1f2937', '#facc15');
  text(ctx, objectiveText(game), 542, 33, 24, '#fef3c7');
  const costume = game.player.inCostume;
  pill(ctx, 790, 10, 196, 44, costume ? '#14532d' : '#7f1d1d', '#ffffff');
  text(ctx, costume ? 'IN COSTUME' : 'NO COSTUME', 888, 33, 21, '#ffffff');
  const detection = overallDetection(game);
  const eyeColor = detection.word === 'HUNTING' ? '#ef4444'
    : detection.word === 'SUSPICIOUS' || detection.word === 'SEARCHING' ? '#f59e0b'
      : detection.word === 'IN COSTUME: SAFE' ? '#22c55e' : '#e5e7eb';
  ctx.strokeStyle = eyeColor;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(1014, 32, 20, 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = eyeColor;
  ctx.beginPath(); ctx.arc(1014, 32, 7, 0, Math.PI * 2); ctx.fill();
  const detectionShort = detection.word === 'IN COSTUME: SAFE' ? 'SAFE' : detection.word;
  text(ctx, detectionShort, 1040, 21, 18, eyeColor, 'left');
  text(ctx, `${detection.percent}%`, 1040, 46, 20, '#ffffff', 'left');
  text(ctx, `PAGES ${game.pagesTaken}/3`, 1220, 21, 17, '#bae6fd');
  text(ctx, formatTime(game.elapsed), 1220, 46, 19, '#ffffff');

  const barY = VIEW_H - BOTTOM_BAR_H;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, barY, VIEW_W, BOTTOM_BAR_H);
  text(ctx, 'WASD move · Shift sprint · C crouch · E use · Q lure · F smoke',
    14, barY + 23, 17, '#e5e7eb', 'left', 700);
  const violation = behaviorViolation(game);
  const frame = cameraFrameStatus(game);
  const icons = [
    { label: '✓ SAFE', active: !violation && !frame.dangerous, good: true },
    { label: '! SPRINT', active: violation?.id === 'sprint' },
    { label: '! PROP', active: violation?.id === 'wrong-prop' },
    { label: '! CREW', active: violation?.id === 'crew-only' },
    { label: frame.recording ? '● TAKE' : '○ STANDBY', active: frame.dangerous },
  ];
  let x = 640;
  for (const icon of icons) {
    const w = icon.label.length * 10.6 + 24;
    pill(ctx, x, barY + 6, w, 32,
      icon.active ? (icon.good ? '#14532d' : '#991b1b') : '#1f2937',
      icon.active ? '#ffffff' : '#4b5563');
    text(ctx, icon.label, x + w / 2, barY + 23, 17, '#ffffff');
    x += w + 6;
  }
  pill(ctx, x, barY + 6, 112, 32, '#1f2937', '#4b5563');
  text(ctx, `SMOKE ${game.smokeCharges}`, x + 56, barY + 23, 17, '#bae6fd');
  ctx.restore();
}

function studioBackdrop(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  gradient.addColorStop(0, '#172554');
  gradient.addColorStop(0.55, '#155e75');
  gradient.addColorStop(1, '#713f12');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#fef9c3';
  for (const x of [90, 1190]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (x < 640 ? 430 : -430), VIEW_H);
    ctx.lineTo(x + (x < 640 ? 650 : -650), VIEW_H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, VIEW_H - 92, VIEW_W, 92);
  ctx.strokeStyle = 'rgba(250,204,21,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, VIEW_H - 92); ctx.lineTo(VIEW_W, VIEW_H - 92); ctx.stroke();
}

function menuButtons(app) {
  const buttons = [];
  SETS.forEach((set, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    buttons.push({
      id: `set-${i}`, x: 56 + col * 300, y: 300 + row * 176, w: 272, h: 152,
      label: set.name, setIndex: i,
    });
  });
  DIFFICULTIES.forEach((difficulty, i) => {
    buttons.push({
      id: `difficulty-${difficulty.id}`, x: 356 + i * 196, y: 664, w: 180, h: 44,
      label: difficulty.label,
    });
  });
  buttons.push({ id: 'howto', x: 968, y: 664, w: 180, h: 44, label: 'How to play' });
  return buttons;
}

function drawStars(ctx, x, y, earned, size = 17) {
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(x + i * (size * 2 + 6), y);
    ctx.fillStyle = i < earned ? '#facc15' : 'rgba(255,255,255,0.28)';
    ctx.strokeStyle = i < earned ? '#a16207' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const angle = -Math.PI / 2 + p * Math.PI / 5;
      const radius = p % 2 === 0 ? size : size * 0.46;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawMenu(ctx, app) {
  studioBackdrop(ctx);
  ctx.save();
  pill(ctx, 390, 34, 500, 44, '#111827', '#facc15');
  text(ctx, 'A FILM-SET STEALTH GAME', 640, 57, 19, '#facc15');
  ctx.font = `900 92px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#111827';
  ctx.strokeText('STAND-IN', 640, 132);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('STAND-IN', 640, 132);
  pill(ctx, 238, 184, 804, 48, 'rgba(17,24,39,0.92)', '#22c55e');
  text(ctx, 'In costume, cross every cone. Out of costume, you are trespassing.', 640, 209, 22, '#dcfce7');
  text(ctx, `7 film sets · 34 crew · 4 crew kinds · 14 costume racks · 21 script pages · Stars ${totalStars(app.save)}/21 · Ghost ${ghostCount(app.save)}/7`,
    640, 262, 19, '#fef3c7');

  for (const button of menuButtons(app)) {
    if (button.setIndex === undefined) continue;
    const set = SETS[button.setIndex];
    const locked = set.number > app.save.unlocked;
    const record = app.save.sets[set.id] || {};
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, button.x + 6, button.y + 8, button.w, button.h, 16); ctx.fill();
    rr(ctx, button.x, button.y, button.w, button.h, 16);
    ctx.fillStyle = locked ? '#334155' : set.palette.floor;
    ctx.fill();
    ctx.strokeStyle = app.hoverId === button.id && !locked ? '#facc15' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = app.hoverId === button.id ? 5 : 3;
    ctx.stroke();
    ctx.fillStyle = locked ? '#1f2937' : set.palette.wall;
    rr(ctx, button.x, button.y, button.w, 48, 16); ctx.fill();
    ctx.fillRect(button.x, button.y + 32, button.w, 16);
    text(ctx, `SET ${set.number}`, button.x + 18, button.y + 25, 16, '#facc15', 'left');
    text(ctx, set.name.toUpperCase(), button.x + button.w - 18, button.y + 25, 18, set.id === 'hospital' ? '#155e63' : '#ffffff', 'right');
    if (locked) {
      text(ctx, 'LOCKED', button.x + button.w / 2, button.y + 88, 30, '#e5e7eb');
      text(ctx, 'Finish the previous set', button.x + button.w / 2, button.y + 122, 16, '#cbd5e1');
    } else {
      text(ctx, `${set.costume} · ${set.surface}`, button.x + button.w / 2, button.y + 72, 15.5, set.palette.dark);
      drawStars(ctx, button.x + 58, button.y + 108, record.stars || 0, 15);
      text(ctx, record.ghost ? 'GHOST' : record.bestTime ? `Best ${formatTime(record.bestTime)}` : 'Not filmed yet',
        button.x + button.w - 62, button.y + 109, 16, record.ghost ? '#7c3aed' : set.palette.dark);
      text(ctx, `${set.crew.length} crew · 3 pages`, button.x + button.w / 2, button.y + 136, 14, set.palette.dark);
    }
    ctx.restore();
  }

  text(ctx, 'Difficulty', 300, 687, 18, '#ffffff', 'right');
  for (const button of menuButtons(app)) {
    if (button.setIndex !== undefined) continue;
    const selected = button.id === `difficulty-${app.save.difficulty}`;
    pill(ctx, button.x, button.y, button.w, button.h,
      selected ? '#14532d' : 'rgba(17,24,39,0.9)',
      app.hoverId === button.id || selected ? '#facc15' : '#64748b');
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 18, '#ffffff');
  }
  text(ctx, 'Click a set to start · WASD + mouse · In costume and walking is safe · Sprint, wrong prop, CREW ONLY, and TAKE frames are not',
    640, 752, 17, '#fef3c7');
  ctx.restore();
}

function howToButtons() {
  return [{ id: 'back-menu', x: 520, y: 700, w: 240, h: 48, label: 'Back to sets' }];
}

function drawHowTo(ctx, app) {
  studioBackdrop(ctx);
  ctx.save();
  rr(ctx, 92, 52, 1096, 628, 22);
  ctx.fillStyle = 'rgba(248,250,252,0.97)';
  ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'HOW TO PLAY STAND-IN', 640, 96, 38, '#111827');
  text(ctx, 'You belong on set only while the costume and your behavior say so.', 640, 134, 20, '#334155');
  const columns = [
    {
      x: 150, title: 'THE JOB', lines: [
        '1. Press E at a costume rack.',
        '2. Pick up the correct prop (E).',
        '3. Carry it to the glowing mark.',
        '4. Leave through the WINGS door.',
        '',
        'Script pages are optional.',
        'Three per set, 21 in all.',
        'Ghost means never spotted.',
      ],
    },
    {
      x: 500, title: 'BEHAVIOR RULES', lines: [
        'GREEN cone: in costume, walking, safe.',
        'AMBER cone: suspicion is filling.',
        'RED cone: spotted. Break sight!',
        '',
        'Sprinting fills suspicion.',
        'The wrong prop fills suspicion.',
        'CREW ONLY fills suspicion.',
        'The camera frame during TAKE fills it.',
        'Out of costume, cones detect you.',
      ],
    },
    {
      x: 850, title: 'CREW AND TOOLS', lines: [
        'AD: patrol cone, learn the round.',
        'Director: sweeping cone, fast eyes.',
        'Camera: frame is hot during TAKE.',
        'Boom: hearing ring, mind your steps.',
        '',
        'Q or click: toss a call sheet lure.',
        'F: smoke puff blocks view, 3 uses.',
        'C at a rack: hide inside it.',
        'C crouches. Shift sprints. M mutes.',
      ],
    },
  ];
  for (const column of columns) {
    text(ctx, column.title, column.x + 130, 190, 22, '#7c2d12');
    column.lines.forEach((line, i) => {
      text(ctx, line, column.x, 232 + i * 34, 17.5, '#1f2937', 'left', 700);
    });
  }
  pill(ctx, 238, 584, 804, 54, '#14532d');
  text(ctx, 'Detection is recoverable: break line of sight, let them search, then walk out in costume.', 640, 612, 19, '#ffffff');
  for (const button of howToButtons()) {
    pill(ctx, button.x, button.y, button.w, button.h, '#111827', app.hoverId === button.id ? '#facc15' : '#ffffff');
    text(ctx, button.label, button.x + button.w / 2, button.y + 25, 19, '#ffffff');
  }
  ctx.restore();
}

function pauseButtons() {
  return [
    { id: 'resume', x: 500, y: 356, w: 280, h: 52, label: 'Resume (P)' },
    { id: 'restart', x: 500, y: 424, w: 280, h: 52, label: 'Restart set (R)' },
    { id: 'quit-menu', x: 500, y: 492, w: 280, h: 52, label: 'Set select' },
  ];
}

function drawPause(ctx, app) {
  ctx.save();
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 420, 210, 440, 380, 22);
  ctx.fillStyle = '#f8fafc'; ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'PAUSED', 640, 268, 44, '#111827');
  text(ctx, `${app.game.set.name} · ${formatTime(app.game.elapsed)}`, 640, 314, 20, '#475569');
  for (const button of pauseButtons()) {
    pill(ctx, button.x, button.y, button.w, button.h, '#111827', app.hoverId === button.id ? '#facc15' : '#ffffff');
    text(ctx, button.label, button.x + button.w / 2, button.y + 27, 20, '#ffffff');
  }
  ctx.restore();
}

function resultButtons(app) {
  const buttons = [];
  if (app.game.setIndex < SETS.length - 1) {
    buttons.push({ id: 'next-set', x: 356, y: 612, w: 240, h: 52, label: 'Next set' });
  }
  buttons.push({ id: 'replay', x: 520, y: 612, w: 240, h: 52, label: 'Replay set' });
  buttons.push({ id: 'quit-menu', x: 684, y: 612, w: 240, h: 52, label: 'Set select' });
  if (app.game.setIndex >= SETS.length - 1) {
    buttons[0].x = 420;
    buttons[1].x = 684;
  }
  return buttons;
}

function drawResults(ctx, app) {
  studioBackdrop(ctx);
  const game = app.game;
  const result = game.result;
  ctx.save();
  rr(ctx, 300, 92, 680, 492, 24);
  ctx.fillStyle = 'rgba(248,250,252,0.98)';
  ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, game.setIndex === SETS.length - 1 ? 'THAT IS A WRAP!' : 'SET COMPLETE', 640, 150, 42, '#111827');
  text(ctx, `${game.set.name} · ${game.set.costume}`, 640, 194, 21, '#475569');
  drawStars(ctx, 560, 252, result.stars, 30);
  pill(ctx, 500, 292, 280, 44, result.ghost ? '#4c1d95' : '#334155');
  text(ctx, result.ghost ? 'GHOST RATING' : `SPOTTED ${result.spotted}x`, 640, 315, 21, '#ffffff');
  const rows = [
    ['Time', formatTime(result.time)],
    ['Script pages', `${result.pages}/3`],
    ['Near misses', String(result.nearMisses)],
    ['Highest suspicion', `${Math.round(result.maxSuspicion)}%`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 382 + i * 44;
    text(ctx, label, 430, y, 20, '#334155', 'left', 700);
    text(ctx, value, 850, y, 22, '#111827', 'right');
  });
  if (game.setIndex === SETS.length - 1) {
    text(ctx, `Campaign: ${totalStars(app.save)}/21 stars · Ghost on ${ghostCount(app.save)}/7 sets`, 640, 572, 20, '#7c2d12');
  }
  for (const button of resultButtons(app)) {
    pill(ctx, button.x, button.y, button.w, button.h, '#111827', app.hoverId === button.id ? '#facc15' : '#ffffff');
    text(ctx, button.label, button.x + button.w / 2, button.y + 27, 20, '#ffffff');
  }
  ctx.restore();
}
