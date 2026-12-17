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

// Deferred label layer: world labels queue here and flush after actors and
// smoke, so no label is cut by a prop, another label, or the screen edge.
let LABEL_QUEUE = [];
let LABEL_RECTS = [];
function queueLabel(z, draw) { LABEL_QUEUE.push({ z, draw }); }
function reserveLabelRect(x, y, w, h) { LABEL_RECTS.push({ x, y, w, h }); }
function labelSpot(cx, y, w, h) {
  for (const [dy, dx] of [[0,0],[36,0],[-36,0],[72,0],[-72,0],[108,0],[-108,0],[144,0],[-144,0],[0,-190],[0,190],[36,-190],[36,190],[-36,-190],[-36,190],[72,-190],[72,190],[0,-300],[36,-300],[-36,-300],[0,300]]) {
    {
      const x = clamp(cx - w / 2 + dx, 6, VIEW_W - w - 6);
      const yy = y + dy;
      if (yy < TOP_BAR_H + 4 || yy + h > VIEW_H - BOTTOM_BAR_H - 4) continue;
      const hit = LABEL_RECTS.some((r) => x < r.x + r.w && x + w > r.x && yy < r.y + r.h && yy + h > r.y);
      if (!hit) { reserveLabelRect(x, yy, w, h); return { x, y: yy }; }
    }
  }
  const x = clamp(cx - w / 2, 6, VIEW_W - w - 6);
  const yy = clamp(y, TOP_BAR_H + 4, VIEW_H - BOTTOM_BAR_H - h - 4);
  reserveLabelRect(x, yy, w, h);
  return { x, y: yy };
}
function flushLabels() {
  const queue = LABEL_QUEUE; LABEL_QUEUE = [];
  queue.sort((a, b) => a.z - b.z);
  for (const item of queue) item.draw();
}
function labelPill(ctx, z, cx, y, w, h, fill, stroke, value, size = 17, color = '#ffffff') {
  const spot = labelSpot(cx, y, w, h);
  queueLabel(z, () => { pill(ctx, spot.x, spot.y, w, h, fill, stroke); text(ctx, value, spot.x + w / 2, spot.y + h / 2 + 1, size, color); });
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
  if (set.id !== 'western') {
    const tex = seededRandom(set.number * 613 + 29);
    for (let i = 0; i < 22; i += 1) {
      ctx.save();
      ctx.globalAlpha = 0.07 + tex() * 0.1;
      ctx.fillStyle = i % 2 ? p.accent : '#ffffff';
      ctx.beginPath();
      ctx.ellipse(tex() * VIEW_W, TOP_BAR_H + tex() * SET_H, 46 + tex() * 100, 13 + tex() * 24, tex() * 0.6 - 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (set.id === 'western') {
    // Dirt texture: soft darker patches and wheel ruts down the street.
    const dirt = seededRandom(4242);
    for (let i = 0; i < 26; i += 1) {
      ctx.save();
      ctx.globalAlpha = 0.1 + dirt() * 0.12;
      ctx.fillStyle = i % 2 ? '#b97e35' : '#fff7e0';
      ctx.beginPath();
      ctx.ellipse(dirt() * VIEW_W, TOP_BAR_H + dirt() * SET_H, 40 + dirt() * 90, 12 + dirt() * 22, dirt() * 0.6 - 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(146,64,14,0.35)';
    ctx.lineWidth = 7;
    for (const ry of [392, 424]) {
      ctx.beginPath();
      ctx.moveTo(0, TOP_BAR_H + ry);
      ctx.bezierCurveTo(360, TOP_BAR_H + ry - 16, 860, TOP_BAR_H + ry + 14, VIEW_W, TOP_BAR_H + ry - 6);
      ctx.stroke();
    }
    // Plank walkway in front of the saloon and bank fronts.
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = '#b97e35';
    ctx.fillRect(150, TOP_BAR_H + 452, 980, 44);
    ctx.fillStyle = '#c98a4b';
    for (let x = 150; x < 1130; x += 46) ctx.fillRect(x + 3, TOP_BAR_H + 455, 40, 38);
    ctx.strokeStyle = 'rgba(69,26,3,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeRect(150, TOP_BAR_H + 452, 980, 44);
    for (let x = 150; x <= 1130; x += 46) { ctx.beginPath(); ctx.moveTo(x, TOP_BAR_H + 452); ctx.lineTo(x, TOP_BAR_H + 496); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.save();
  for (let i = 0; i < 12; i += 1) {
    const tx = 70 + decor() * (VIEW_W - 140);
    const ty = TOP_BAR_H + 50 + decor() * (SET_H - 100);
    if (true) {
      // Floor tape: two translucent strips with torn ends, not painted lines.
      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = 'rgba(254,249,195,0.75)';
      ctx.strokeStyle = 'rgba(161,98,7,0.45)';
      ctx.lineWidth = 1.5;
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        ctx.save(); ctx.rotate(a);
        ctx.fillRect(-17, -4.5, 34, 9); ctx.strokeRect(-17, -4.5, 34, 9);
        ctx.restore();
      }
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx - 13, ty - 13); ctx.lineTo(tx + 13, ty + 13);
      ctx.moveTo(tx + 13, ty - 13); ctx.lineTo(tx - 13, ty + 13);
      ctx.stroke();
    }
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
  labelPill(ctx, 1, z.x + 96, y + 8, 172, 30, '#991b1b', null, 'CREW ONLY');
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
  if (set.id === 'western') drawWesternProp(ctx, wallRect, y); else drawSetProp(ctx, set, wallRect, y);
  if (wallRect.w >= 92) reserveLabelRect(wallRect.x + wallRect.w / 2 - 80, y + wallRect.h / 2 - 8, 160, 30);
  else if (wallRect.h >= 120) reserveLabelRect(wallRect.x + wallRect.w / 2 - 16, y + wallRect.h / 2 - 72, 32, 144);
  // Wall labels flush last with a dark outline, so a pill, speech bubble,
  // or the player's star can never cover part of the word.
  queueLabel(7, () => {
    ctx.save();
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(17,24,39,0.9)';
    ctx.fillStyle = '#ffffff';
    if (wallRect.w >= 92) {
      let lx = wallRect.x + wallRect.w / 2;
      const ly = y + wallRect.h / 2 + 7;
      const hits = (cx) => LABEL_RECTS.some((r) => cx - 80 < r.x + r.w && cx + 80 > r.x && ly - 13 < r.y + r.h && ly + 13 > r.y && Math.abs(cx - (r.x + r.w / 2)) > 1);
      if (hits(lx)) { for (const dx of [70, 130, -70, -130, 190, -190]) if (!hits(lx + dx)) { lx += dx; break; } }
      ctx.strokeText(wallRect.label, lx, ly);
      ctx.fillText(wallRect.label, lx, ly);
    } else if (wallRect.h >= 120) {
      ctx.translate(wallRect.x + wallRect.w / 2, y + wallRect.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.strokeText(wallRect.label, 0, 0);
      ctx.fillText(wallRect.label, 0, 0);
    }
    ctx.restore();
  });
  ctx.restore();
}

function drawWesternProp(ctx, wallRect, y) {
  const { x, w, h, label } = wallRect;
  ctx.save();
  // Soft drop shadow spilling down-right of every prop.
  ctx.fillStyle = 'rgba(69,26,3,0.28)';
  ctx.beginPath(); ctx.ellipse(x + w / 2 + 12, y + h + 8, w / 2, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3;
  if (label === 'SALOON') {
    // Porch roof with posts, swing doors, lit windows.
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(x, y, w, 15);
    ctx.fillStyle = '#9a3412';
    for (let px = x + 8; px < x + w - 8; px += 34) ctx.fillRect(px, y + 2, 22, 11);
    ctx.fillStyle = '#451a03';
    for (const px of [x + 14, x + w - 20]) ctx.fillRect(px, y + 15, 6, h - 15);
    ctx.fillStyle = '#fde68a';
    for (const wx of [x + 42, x + w - 86]) { ctx.fillRect(wx, y + 24, 44, 26); ctx.strokeStyle = '#451a03'; ctx.strokeRect(wx, y + 24, 44, 26); ctx.beginPath(); ctx.moveTo(wx + 22, y + 24); ctx.lineTo(wx + 22, y + 50); ctx.stroke(); }
    ctx.fillStyle = '#78350f';
    const cx = x + w / 2;
    ctx.fillRect(cx - 34, y + 20, 31, h - 24); ctx.fillRect(cx + 3, y + 20, 31, h - 24);
    ctx.strokeStyle = '#451a03';
    for (const dx of [cx - 34, cx + 3]) { ctx.strokeRect(dx, y + 20, 31, h - 24); ctx.beginPath(); ctx.moveTo(dx, y + 20); ctx.lineTo(dx + 31, y + h - 4); ctx.stroke(); }
  } else if (label === 'BANK') {
    // Stone front: pediment strip and four columns with capitals.
    ctx.fillStyle = '#d6d3d1'; ctx.fillRect(x, y, w, 13);
    ctx.fillStyle = '#a8a29e'; ctx.fillRect(x, y + h - 9, w, 9);
    for (let i = 0; i < 4; i += 1) {
      const cx = x + 34 + i * ((w - 68) / 3);
      ctx.fillStyle = '#f5f5f4'; ctx.fillRect(cx - 9, y + 16, 18, h - 27);
      ctx.fillStyle = '#d6d3d1'; ctx.fillRect(cx - 13, y + 13, 26, 7); ctx.fillRect(cx - 13, y + h - 16, 26, 7);
      ctx.strokeStyle = 'rgba(87,83,78,0.6)'; ctx.strokeRect(cx - 9, y + 16, 18, h - 27);
    }
    ctx.fillStyle = '#44403c'; ctx.fillRect(x + w / 2 - 17, y + 24, 34, h - 35);
  } else if (label === 'STABLE') {
    // Gate with cross brace and hay bales either side.
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 5;
    ctx.strokeRect(x + 34, y + 12, w - 68, h - 18);
    ctx.beginPath();
    ctx.moveTo(x + 34, y + 12); ctx.lineTo(x + w - 34, y + h - 6);
    ctx.moveTo(x + w - 34, y + 12); ctx.lineTo(x + 34, y + h - 6);
    ctx.stroke();
    for (const hx of [x + 17, x + w - 17]) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(hx, y + h - 16, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, y + h - 16, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, y + h - 16, 3.5, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (label === 'WAGON') {
    // Canvas top arc, bed planks, two spoked wheels.
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 30);
    ctx.quadraticCurveTo(x + w / 2, y - 2, x + w - 18, y + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a16207'; ctx.stroke();
    ctx.strokeStyle = 'rgba(161,98,7,0.55)';
    for (let i = 1; i < 5; i += 1) { ctx.beginPath(); ctx.moveTo(x + 18 + i * ((w - 36) / 5), y + 30); ctx.quadraticCurveTo(x + w / 2, y - 2, x + w - 18, y + 30); ctx.stroke(); }
    ctx.fillStyle = '#92400e'; ctx.fillRect(x + 10, y + 28, w - 20, 13);
    for (const wx of [x + 36, x + w - 36]) {
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.arc(wx, y + h - 8, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(wx, y + h - 8); ctx.lineTo(wx + Math.cos(a) * 13, y + h - 8 + Math.sin(a) * 13); ctx.stroke(); }
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(wx, y + h - 8, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (label === 'FENCE') {
    // Posts with pointed tops and two rails, gaps between boards.
    ctx.fillStyle = '#92400e';
    for (let py = y + 6; py < y + h - 8; py += 34) {
      ctx.beginPath();
      ctx.moveTo(x + 8, py + 26); ctx.lineTo(x + 8, py + 6); ctx.lineTo(x + w / 2, py - 2); ctx.lineTo(x + w - 8, py + 6); ctx.lineTo(x + w - 8, py + 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(69,26,3,0.65)'; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,53,15,0.9)';
    ctx.fillRect(x + 3, y + h * 0.3, w - 6, 9);
    ctx.fillRect(x + 3, y + h * 0.68, w - 6, 9);
  } else if (label === 'CRATES') {
    ctx.strokeStyle = 'rgba(69,26,3,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y + h / 2); ctx.lineTo(x + w - 4, y + h / 2); ctx.stroke();
  }
  ctx.restore();
}


function drawSetProp(ctx, set, wallRect, y) {
  const { x, w, h, label, kind } = wallRect;
  const cx = x + w / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(cx + 12, y + h + 8, w / 2, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3;
  const win = (wx, wy, ww, wh, fill) => { ctx.fillStyle = fill; ctx.fillRect(wx, wy, ww, wh); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeRect(wx, wy, ww, wh); };
  if (label === 'CABIN FLAT') {
    ctx.fillStyle = '#451a03'; ctx.fillRect(x, y, w, 12);
    win(x + 30, y + 20, 42, 26, '#fde68a'); win(x + w - 72, y + 20, 42, 26, '#fde68a');
    ctx.fillStyle = '#78350f'; ctx.fillRect(cx - 20, y + 16, 40, h - 18);
    ctx.strokeStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + 12, y + h / 2 + 4, 4, 0, Math.PI * 2); ctx.stroke();
  } else if (label === 'HOLD FLAT') {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    for (let px = x + 24; px < x + w - 10; px += 34) { ctx.beginPath(); ctx.moveTo(px, y + 6); ctx.lineTo(px, y + h - 6); ctx.stroke(); }
    ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(cx, y + h / 2, 44, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.stroke();
  } else if (kind === 'mast') {
    ctx.fillStyle = '#78350f'; ctx.fillRect(cx - 7, y + 4, 14, h - 8);
    ctx.fillStyle = '#451a03';
    for (const ry of [0.24, 0.52, 0.8]) ctx.fillRect(x + 4, y + h * ry, w - 8, 8);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.moveTo(cx + 7, y + 14); ctx.lineTo(x + w - 4, y + 34); ctx.lineTo(cx + 7, y + 54); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
  } else if (kind === 'barrels') {
    for (const [bx, by] of [[x + 28, y + 26], [cx, y + 22], [x + w - 28, y + 26], [x + 42, y + h - 20], [x + w - 42, y + h - 20]]) {
      ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.ellipse(bx, by, 21, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#451a03'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx, by, 12, 9, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (kind === 'boat') {
    ctx.fillStyle = '#78350f';
    ctx.beginPath(); ctx.moveTo(x + 12, y + 14); ctx.lineTo(x + w - 12, y + 14); ctx.lineTo(x + w - 44, y + h - 6); ctx.lineTo(x + 44, y + h - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#451a03'; ctx.stroke();
    ctx.fillStyle = '#a16207';
    for (let px = x + 52; px < x + w - 44; px += 38) ctx.fillRect(px, y + 20, 26, 8);
  } else if (kind === 'sail') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.moveTo(x + 16, y + 8); ctx.quadraticCurveTo(cx, y + h + 8, x + w - 16, y + 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(cx, y + 26, 11, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'curtain' || kind === 'screen') {
    ctx.fillStyle = '#0e7490';
    for (let px = x + 8; px < x + w - 12; px += 26) { ctx.beginPath(); ctx.ellipse(px + 10, y + h / 2, 11, h / 2 - 4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#164e63'; ctx.fillRect(x, y, w, 8);
  } else if (label === 'NURSE STATION') {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(x + 10, y + 12, w - 20, h - 20);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(cx - 5, y + 18, 10, 26); ctx.fillRect(cx - 13, y + 26, 26, 10);
    win(x + 26, y + 20, 40, 24, '#bae6fd'); win(x + w - 66, y + 20, 40, 24, '#bae6fd');
  } else if (kind === 'beds') {
    for (const by of [y + 18, y + h - 22]) {
      ctx.fillStyle = '#f8fafc'; rr(ctx, x + 12, by - 13, w - 24, 26, 6); ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.stroke();
      ctx.fillStyle = '#bae6fd'; ctx.fillRect(x + 16, by - 10, 26, 20);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(x + 48, by - 13, w - 62, 26);
    }
  } else if (kind === 'lander') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(x + 34, y + h - 8); ctx.lineTo(x + 54, y + 12); ctx.lineTo(x + w - 54, y + 12); ctx.lineTo(x + w - 34, y + h - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.stroke();
    ctx.fillStyle = '#f97316'; ctx.fillRect(x + 54, y + 12, w - 108, 10);
    win(cx - 20, y + 24, 40, 20, '#0c4a6e');
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 6;
    for (const lx of [x + 40, x + w - 40]) { ctx.beginPath(); ctx.moveTo(lx, y + h - 16); ctx.lineTo(lx - 18, y + h - 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lx - 30, y + h - 2); ctx.lineTo(lx - 6, y + h - 2); ctx.stroke(); }
  } else if (kind === 'rocks') {
    ctx.fillStyle = '#64748b';
    for (const [rx, rw] of [[x + 16, 70], [x + 78, 92], [x + 162, 64]]) {
      ctx.beginPath(); ctx.moveTo(rx, y + h - 6); ctx.lineTo(rx + 14, y + 12); ctx.lineTo(rx + rw - 16, y + 8); ctx.lineTo(rx + rw, y + h - 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.6)'; ctx.stroke();
    }
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 30, y + 14); ctx.lineTo(cx - 12, y + 30); ctx.lineTo(cx - 26, y + 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 44, y + 12); ctx.lineTo(cx + 34, y + 32); ctx.stroke();
  } else if (label === 'HAB FLAT') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.ellipse(cx, y + h - 4, w / 2 - 14, h - 6, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.stroke();
    win(cx - 24, y + 18, 48, 22, '#fde68a');
    ctx.fillStyle = '#f97316'; ctx.fillRect(x + 18, y + h - 12, w - 36, 7);
  } else if (kind === 'antenna') {
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, y + h - 6); ctx.lineTo(cx, y + 44); ctx.stroke();
    ctx.lineWidth = 3;
    for (let ry = y + 70; ry < y + h - 16; ry += 34) { ctx.beginPath(); ctx.moveTo(cx - 15, ry); ctx.lineTo(cx + 15, ry + 20); ctx.moveTo(cx + 15, ry); ctx.lineTo(cx - 15, ry + 20); ctx.stroke(); }
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.ellipse(cx, y + 30, 25, 30, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(cx, y + 30, 5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'tapestry') {
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(x + 14, y + 8, w - 28, h - 16);
    ctx.strokeStyle = '#facc15'; ctx.strokeRect(x + 20, y + 13, w - 40, h - 26);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(cx, y + 14); ctx.lineTo(cx + 16, y + h / 2); ctx.lineTo(cx, y + h - 14); ctx.lineTo(cx - 16, y + h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#451a03'; ctx.fillRect(x + 6, y + 2, w - 12, 7);
  } else if (kind === 'table') {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(x + 12, y + 16, w - 24, h - 24);
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(x + 12, y + 16, w - 24, h - 24);
    for (let px = x + 44; px < x + w - 30; px += 52) {
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(px, y + h / 2, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.stroke();
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px, y + h / 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    for (const px of [x + 70, cx, x + w - 70]) { ctx.fillRect(px - 3, y + 8, 6, 14); ctx.beginPath(); ctx.arc(px, y + 6, 4.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'pillar') {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x + 10, y + 16, w - 20, h - 32);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 4, y + 6, w - 8, 14); ctx.fillRect(x + 4, y + h - 20, w - 8, 14);
    ctx.strokeStyle = 'rgba(71,85,105,0.6)';
    for (const px of [x + 19, cx, x + w - 19]) { ctx.beginPath(); ctx.moveTo(px, y + 22); ctx.lineTo(px, y + h - 22); ctx.stroke(); }
  } else if (kind === 'armor') {
    for (const ax of [x + 34, cx, x + w - 34]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(ax, y + 24, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(ax - 14, y + 36, 28, 26);
      ctx.strokeStyle = '#64748b'; ctx.strokeRect(ax - 14, y + 36, 28, 26);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(ax - 8, y + 21, 16, 4);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(ax - 3, y + 40, 6, 16);
    }
  } else if (kind === 'temple') {
    ctx.fillStyle = '#78716c';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 18 + i * 22, y + h - 14 - i * 13, w - 36 - i * 44, 12);
    ctx.fillStyle = '#57534e'; ctx.fillRect(cx - 26, y + 6, 52, 22);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, y + 17, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8, y + 17); ctx.lineTo(cx + 8, y + 17); ctx.stroke();
  } else if (kind === 'vines') {
    ctx.strokeStyle = '#166534'; ctx.lineWidth = 5;
    for (let px = x + 20; px < x + w - 10; px += 34) {
      ctx.beginPath(); ctx.moveTo(px, y + 4); ctx.quadraticCurveTo(px + 14, y + h / 2, px - 4, y + h - 6); ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.ellipse(px + 8, y + 18, 11, 6, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px - 2, y + h - 16, 11, 6, -0.7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'statue') {
    ctx.fillStyle = '#78716c'; ctx.fillRect(x + 8, y + 34, w - 16, h - 44);
    ctx.beginPath(); ctx.arc(cx, y + 26, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#44403c'; ctx.stroke();
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.arc(cx - 7, y + 22, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, y + 22, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#292524'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, y + 32, 8, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(41,37,36,0.55)';
    for (let ry = y + 66; ry < y + h - 24; ry += 42) { ctx.beginPath(); ctx.moveTo(x + 14, ry); ctx.lineTo(x + w - 14, ry); ctx.stroke(); }
    ctx.fillStyle = '#57534e'; ctx.fillRect(x + 2, y + h - 16, w - 4, 12);
  } else if (kind === 'ferns') {
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 4;
    for (let px = x + 18; px < x + w - 8; px += 24) {
      for (const a of [-0.8, -0.35, 0, 0.35, 0.8]) {
        ctx.beginPath(); ctx.moveTo(px, y + h - 8);
        ctx.quadraticCurveTo(px + Math.sin(a) * 26, y + h / 2, px + Math.sin(a) * 40, y + 10 + Math.abs(a) * 22);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#22c55e';
    for (let px = x + 24; px < x + w - 14; px += 30) { ctx.beginPath(); ctx.ellipse(px, y + 22, 13, 7, 0.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'blocks') {
    ctx.strokeStyle = 'rgba(41,37,36,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y + h / 2); ctx.lineTo(x + w - 4, y + h / 2); ctx.stroke();
    ctx.strokeStyle = '#292524'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 24, y + 12); ctx.lineTo(x + 40, y + 28); ctx.lineTo(x + 30, y + 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 30, y + h - 34); ctx.lineTo(x + w - 46, y + h - 18); ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(x + 30, y + 12, 16, 7, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w - 34, y + h - 12, 16, 7, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'log') {
    ctx.fillStyle = '#92400e'; rr(ctx, x + 8, y + 10, w - 16, h - 20, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(69,26,3,0.7)';
    for (let px = x + 34; px < x + w - 24; px += 34) { ctx.beginPath(); ctx.moveTo(px, y + 14); ctx.lineTo(px, y + h - 14); ctx.stroke(); }
    for (const ex of [x + 24, x + w - 24]) {
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(ex, y + h / 2, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.beginPath(); ctx.arc(ex, y + h / 2, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, y + h / 2, 3.5, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (kind === 'backdrop') {
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(x + 12, y + 8, w - 24, h - 16);
    ctx.fillStyle = '#facc15';
    const stars = seededRandom(x + y);
    for (let i = 0; i < 16; i += 1) { ctx.beginPath(); ctx.arc(x + 24 + stars() * (w - 48), y + 14 + stars() * (h - 28), 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.strokeRect(x + 12, y + 8, w - 24, h - 16);
  } else if (kind === 'stanchions') {
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x + 18, y + 18); ctx.quadraticCurveTo(cx, y + h - 2, x + w - 18, y + 18); ctx.stroke();
    for (const px of [x + 18, cx, x + w - 18]) {
      ctx.fillStyle = '#facc15'; ctx.fillRect(px - 4, y + 12, 8, h - 18);
      ctx.beginPath(); ctx.arc(px, y + 10, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px, y + h - 5, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'spotlight') {
    ctx.fillStyle = '#111827'; rr(ctx, x + 8, y + 26, w - 16, 52, 10); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(cx, y + 52, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.stroke();
    ctx.strokeStyle = '#374151'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, y + 78); ctx.lineTo(x + 10, y + h - 6); ctx.moveTo(cx, y + 78); ctx.lineTo(x + w - 10, y + h - 6); ctx.stroke();
    ctx.fillStyle = 'rgba(254,240,138,0.3)';
    ctx.beginPath(); ctx.moveTo(cx - 14, y + 64); ctx.lineTo(x - 26, y + h); ctx.lineTo(x + w + 26, y + h); ctx.lineTo(cx + 14, y + 64); ctx.closePath(); ctx.fill();
  } else if (kind === 'flowers') {
    ctx.fillStyle = '#166534'; rr(ctx, x + 10, y + h - 26, w - 20, 20, 6); ctx.fill();
    const cols = ['#ec4899', '#facc15', '#f8fafc', '#a855f7', '#ef4444'];
    const fr = seededRandom(x * 3 + y);
    for (let i = 0; i < 22; i += 1) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(x + 18 + fr() * (w - 36), y + 14 + fr() * (h - 36), 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(x + 18 + fr() * (w - 36), y + 14 + fr() * (h - 36), 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'crates') {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y + h / 2); ctx.lineTo(x + w - 4, y + h / 2); ctx.stroke();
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
  labelPill(ctx, 2, item.x, y + 42, 156, 28, near ? '#14532d' : '#1f2937', null, near ? 'E: COSTUME' : 'COSTUME RACK');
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
    labelPill(ctx, 2, item.x, y + 28, 172, 27, 'rgba(17,24,39,0.88)', null, item.name.toUpperCase());
    ctx.restore();
  }
}

function drawMarkAndExit(ctx, game, time) {
  const set = game.set;
  const markY = set.mark.y + TOP_BAR_H;
  ctx.save();
  const pulse = 1 + Math.sin(time * 4) * 0.08;
  {
    const pool = ctx.createRadialGradient(set.mark.x, markY, 8, set.mark.x, markY, 150);
    pool.addColorStop(0, 'rgba(254,240,138,0.55)');
    pool.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(set.mark.x, markY, 150, 88, 0, 0, Math.PI * 2); ctx.fill();
  }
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
  labelPill(ctx, 3, set.mark.x, markY + 42, 192, 30, '#92400e', '#facc15', game.propPlaced ? 'PROP PLACED' : set.mark.label, 17, '#fef3c7');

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
  reserveLabelRect(exit.x - 28, exitY - 12, exit.w + 56, exit.h + 24);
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
    labelPill(ctx, 2, item.x, y + 22, 76, 26, 'rgba(255,255,255,0.9)', '#94a3b8', 'PAGE', 17, '#1f2937');
  }
}

function drawSigns(ctx, set) {
  for (const item of set.signs) {
    const y = item.y + TOP_BAR_H;
    const w = Math.max(210, item.text.length * 11.6);
    const fill = item.tone === 'good' ? '#14532d' : item.tone === 'warn' ? '#7f1d1d' : '#1e3a5f';
    labelPill(ctx, 2, item.x, y - 17, w, 34, fill, 'rgba(255,255,255,0.8)', item.text);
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
      if (true) {
        const my = member.y + TOP_BAR_H;
        const grad = ctx.createRadialGradient(member.x, my, 12, member.x, my, spec.coneRange);
        grad.addColorStop(0, colors.fill.replace(/0\.\d+\)/, '0.62)'));
        grad.addColorStop(0.65, colors.fill);
        grad.addColorStop(1, colors.fill.replace(/0\.\d+\)/, '0.1)'));
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = colors.fill;
      }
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
      labelPill(ctx, 3, member.x, y - spec.hearingRadius - 16, 144, 28, '#92400e', null, 'HEARING');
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
    labelPill(ctx, 3, rect.x + 102, y + rect.h - 42, 184, 32, frame.recording ? '#991b1b' : '#14532d', null, frame.recording ? '● REC TAKE' : 'STANDBY', 19);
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
  } else if (hat === 'captain') {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(0, -7, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.quadraticCurveTo(0, -27, 13, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(-13, -12, 26, 4);
    ctx.beginPath(); ctx.arc(0, -18, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'doctor') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.ellipse(0, -9, 17, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-17, -10, 34, 5);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(-17, -10, 34, 5);
    ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.arc(0, -16, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.6, -19.5, 3.2, 7); ctx.fillRect(-3.5, -17.6, 7, 3.2);
  } else if (hat === 'astronaut') {
    ctx.fillStyle = 'rgba(224,242,254,0.92)';
    ctx.beginPath(); ctx.arc(0, -8, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath(); ctx.ellipse(2, -8, 12.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(186,230,253,0.85)';
    ctx.beginPath(); ctx.ellipse(-2, -13, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.fillRect(-19, -2, 38, 4);
  } else if (hat === 'knight') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.ellipse(0, -8, 16, 15, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-16, -9, 32, 13);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5; ctx.strokeRect(-16, -9, 32, 13);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-11, -6, 22, 4.5);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    for (const gx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(gx, -1); ctx.lineTo(gx, 4); ctx.stroke(); }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.moveTo(0, -23); ctx.quadraticCurveTo(14, -30, 17, -18); ctx.quadraticCurveTo(7, -20, 0, -19); ctx.closePath(); ctx.fill();
  } else if (hat === 'explorer') {
    ctx.fillStyle = '#a16207';
    ctx.beginPath(); ctx.ellipse(0, -7, 23, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-10, -23, 0, -22); ctx.quadraticCurveTo(10, -23, 12, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#713f12'; ctx.fillRect(-12, -12, 24, 4.5);
  } else if (hat === 'starshades') {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(0, -13, 17, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-17, -14, 34, 4);
    for (const gx of [-9, 9]) { rr(ctx, gx - 8, -9, 16, 10, 4); ctx.fillStyle = '#111827'; ctx.fill(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -6, 4, 2.5);
  } else if (hat === 'sheriff') {
    // Wide brim, pinched crown, gold star: sheriff from the sprite alone.
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(0, -6, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(-13, -7); ctx.quadraticCurveTo(-12, -26, 0, -25); ctx.quadraticCurveTo(12, -26, 13, -7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#451a03'; ctx.fillRect(-12, -11, 24, 4.5);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 5.5 : 2.6;
      const px = Math.cos(a) * r;
      const py = -16 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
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
  labelPill(ctx, 4, member.x, y + 34, 144, 27, 'rgba(17,24,39,0.88)', null, label);
  if (member.suspicion > 1 || member.state === 'chase') {
    const pct = Math.round(member.suspicion);
    const color = pct >= 100 ? '#dc2626' : pct >= 70 ? '#ea580c' : pct >= 34 ? '#d97706' : '#65a30d';
    queueLabel(5, () => { const sx = clamp(member.x - 48, 6, VIEW_W - 102); pill(ctx, sx, y - 96, 96, 32, '#111827', color); text(ctx, `${pct}%`, sx + 48, y - 79, 21, '#ffffff'); });
    queueLabel(5, () => {
      const bx = clamp(member.x - 40, 6, VIEW_W - 86);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(bx, y - 66, 80, 6);
      ctx.fillStyle = color;
      ctx.fillRect(bx, y - 66, 80 * clamp(pct / 100, 0, 1), 6);
    });
  }
  if (member.speechTime > 0 && member.speech) {
   const speechW = Math.max(96, member.speech.length * 10.6 + 28);
   const spot = member._speechSpot || labelSpot(member.x, clamp(y - 142, TOP_BAR_H + 6, VIEW_H - BOTTOM_BAR_H - 60), speechW, 40);
   queueLabel(6, () => {
    const w = speechW;
    const bx = spot.x;
    const by = spot.y;
    ctx.save();
    rr(ctx, bx, by, w, 40, 12);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(member.x - 8, by + 40); ctx.lineTo(member.x + 8, by + 40); ctx.lineTo(member.x, by + 53);
    ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
    text(ctx, member.speech, bx + w / 2, by + 21, 17, '#111827');
    ctx.restore();
   });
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
  {
    const pool = ctx.createRadialGradient(player.x, y, 6, player.x, y, 92);
    pool.addColorStop(0, 'rgba(254,249,195,0.4)');
    pool.addColorStop(1, 'rgba(254,249,195,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(player.x, y + 8, 92, 54, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawPerson(ctx, player, {
    coat: player.inCostume ? ({ hospital: '#f8fafc', lunar: '#e2e8f0', castle: '#94a3b8' }[game.set.id] || game.set.costumeColor) : '#4b5563',
    trim: player.inCostume ? game.set.costumeTrim : '#d1d5db',
    hat: player.inCostume ? ({ western: 'sheriff', pirate: 'captain', hospital: 'doctor', lunar: 'astronaut', castle: 'knight', jungle: 'explorer', premiere: 'starshades' }[game.set.id] || 'star') : 'cap',
    badge: player.inCostume ? 'star' : 'cross',
    scale: 1.42,
    player: true,
    outline: '#ffffff',
    ring: player.inCostume ? '#22c55e' : '#facc15',
  });
  labelPill(ctx, 5, player.x, y + 38, 88, 29, player.inCostume ? '#14532d' : '#713f12', '#ffffff', 'YOU', 19);
  if (player.carrying) {
    drawPropIcon(ctx, player.carrying.id, player.x + 36, y - 54, 1.25);
    labelPill(ctx, 5, player.x, y - 104, 184, 29, player.carrying.correct ? '#14532d' : '#991b1b', null, player.carrying.name.toUpperCase());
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
    labelPill(ctx, 6, player.x, clamp(y - 162, TOP_BAR_H + 8, VIEW_H - BOTTOM_BAR_H - 58), w, 44, fill, '#ffffff', callout, 21);
  }
}

function drawTools(ctx, game) {
  for (const cloud of game.smoke) {
    const y = cloud.y + TOP_BAR_H;
    ctx.save();
    for (let i = 0; i < 15; i += 1) {
      const angle = i * 2.399;
      const dist = (i % 5) * cloud.radius * 0.1;
      const cx = cloud.x + Math.cos(angle) * dist;
      const cy = y + Math.sin(angle) * dist * 0.72;
      const r = cloud.radius * (0.2 + (i % 4) * 0.045);
      ctx.fillStyle = `rgba(241,245,249,${0.26 + (i % 3) * 0.07})`;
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
  LABEL_QUEUE = [];
  LABEL_RECTS = [];
  for (const w of game.set.walls) reserveLabelRect(w.x + w.w / 2 - 80, w.y + TOP_BAR_H + w.h / 2 - 8, 160, 30);
  for (const m of game.crew) {
    m._speechSpot = null;
    if (m.speechTime > 0 && m.speech) {
      const sw = Math.max(96, m.speech.length * 10.6 + 28);
      m._speechSpot = labelSpot(m.x, clamp(m.y + TOP_BAR_H - 142, TOP_BAR_H + 6, VIEW_H - BOTTOM_BAR_H - 60), sw, 40);
    }
  }
  for (const m of game.crew) if (m.suspicion > 1) { reserveLabelRect(m.x - 48, m.y + TOP_BAR_H - 96, 96, 32); reserveLabelRect(m.x - 40, m.y + TOP_BAR_H - 66, 80, 8); }
  reserveLabelRect(game.set.exit.x - 28, game.set.exit.y + TOP_BAR_H - 12, game.set.exit.w + 56, game.set.exit.h + 24);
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
  flushLabels();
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
  text(ctx, 'Click a set to start · WASD + mouse · In costume and walking is safe', 640, 738, 17, '#fef3c7');
  text(ctx, 'Sprint, wrong prop, CREW ONLY, and TAKE frames are not safe', 640, 764, 17, '#fef3c7');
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
