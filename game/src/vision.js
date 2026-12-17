// Raycast vision for STAND-IN crew.
// A vision cone is a real polygon: rays fan out from the crew member and
// stop at the first set flat, crate, rack, or stage edge they hit, so cover
// visibly cuts the cone. Line of sight uses the same geometry, plus smoke
// clouds, so what the player sees is exactly what the crew can see.


function segmentHitsRect(ax, ay, bx, by, rect) {
  const dx = bx - ax;
  const dy = by - ay;
  let tMin = 0;
  let tMax = 1;
  if (Math.abs(dx) < 1e-9) {
    if (ax < rect.x || ax > rect.x + rect.w) return false;
  } else {
    let t1 = (rect.x - ax) / dx;
    let t2 = (rect.x + rect.w - ax) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  if (Math.abs(dy) < 1e-9) {
    if (ay < rect.y || ay > rect.y + rect.h) return false;
  } else {
    let t1 = (rect.y - ay) / dy;
    let t2 = (rect.y + rect.h - ay) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return tMax > 0.001 && tMin < 0.999;
}

function pointInRect(x, y, rect, pad = 0) {
  return x >= rect.x - pad && x <= rect.x + rect.w + pad &&
    y >= rect.y - pad && y <= rect.y + rect.h + pad;
}

function coverRects(set) {
  const racks = set.racks.map((item) => ({ x: item.x - 26, y: item.y - 34, w: 52, h: 68 }));
  return [...set.walls, ...racks];
}

function hasLineOfSight(set, ax, ay, bx, by, smokeClouds = []) {
  for (const rect of coverRects(set)) {
    if (pointInRect(ax, ay, rect, 2)) continue;
    if (segmentHitsRect(ax, ay, bx, by, rect)) return false;
  }
  for (const cloud of smokeClouds) {
    if (segmentHitsCircle(ax, ay, bx, by, cloud.x, cloud.y, cloud.radius * 0.82)) return false;
  }
  return true;
}

function segmentHitsCircle(ax, ay, bx, by, cx, cy, radius) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(cx - ax, cy - ay) <= radius;
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / lengthSq));
  const px = ax + dx * t;
  const py = ay + dy * t;
  return Math.hypot(cx - px, cy - py) <= radius;
}

function rayDistance(set, x, y, angle, maxRange) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let best = maxRange;
  const edges = [
    { x: -8, y: -8, w: SET_W + 16, h: 8 },
    { x: -8, y: SET_H, w: SET_W + 16, h: 8 },
    { x: -8, y: 0, w: 8, h: SET_H },
    { x: SET_W, y: 0, w: 8, h: SET_H },
  ];
  for (const rect of [...coverRects(set), ...edges]) {
    const t = rayRectT(x, y, dx, dy, rect);
    if (t !== null && t > 1 && t < best) best = t;
  }
  return best;
}

function rayRectT(x, y, dx, dy, rect) {
  let tMin = 0;
  let tMax = Infinity;
  if (Math.abs(dx) < 1e-9) {
    if (x < rect.x || x > rect.x + rect.w) return null;
  } else {
    let t1 = (rect.x - x) / dx;
    let t2 = (rect.x + rect.w - x) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }
  if (Math.abs(dy) < 1e-9) {
    if (y < rect.y || y > rect.y + rect.h) return null;
  } else {
    let t1 = (rect.y - y) / dy;
    let t2 = (rect.y + rect.h - y) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }
  if (tMax < tMin || tMax < 0) return null;
  return tMin > 0 ? tMin : null;
}

function visionConePolygon(set, member, range, halfAngle) {
  const points = [{ x: member.x, y: member.y }];
  const rays = 26;
  for (let i = 0; i <= rays; i += 1) {
    const angle = member.angle - halfAngle + (2 * halfAngle * i) / rays;
    const dist = rayDistance(set, member.x, member.y, angle, range);
    points.push({
      x: member.x + Math.cos(angle) * dist,
      y: member.y + Math.sin(angle) * dist,
    });
  }
  return points;
}

function playerInCone(member, range, halfAngle, px, py) {
  const dx = px - member.x;
  const dy = py - member.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range || dist < 1) return false;
  let delta = Math.atan2(dy, dx) - member.angle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return Math.abs(delta) <= halfAngle;
}

function circleCollides(set, x, y, radius) {
  if (x < radius + 4 || x > SET_W - radius - 4 || y < radius + 4 || y > SET_H - radius - 4) {
    return true;
  }
  for (const rect of coverRects(set)) {
    const nearX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const nearY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    if (Math.hypot(x - nearX, y - nearY) < radius) return true;
  }
  return false;
}

function moveWithCollision(set, actor, dx, dy, radius) {
  if (!circleCollides(set, actor.x + dx, actor.y, radius)) actor.x += dx;
  if (!circleCollides(set, actor.x, actor.y + dy, radius)) actor.y += dy;
}
