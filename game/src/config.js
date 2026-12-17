// STAND-IN tuning constants: canvas geometry, movement, suspicion, tools.
// The HUD layout is measured here once and every screen draws from it:
// a 64 px clapper bar on top, a 44 px controls bar at the bottom, and
// the film set between them. Nothing in the game draws a sidebar.

const VIEW_W = 1280;
const VIEW_H = 800;
const TOP_BAR_H = 64;
const BOTTOM_BAR_H = 44;
const SET_W = VIEW_W;
const SET_H = VIEW_H - TOP_BAR_H - BOTTOM_BAR_H; // 692

const PLAYER_RADIUS = 14;
const WALK_SPEED = 178;
const SPRINT_SPEED = 248;
const CROUCH_SPEED = 92;

const CREW_KINDS = {
  ad: {
    label: 'Assistant Director',
    short: 'AD',
    coneRange: 238,
    coneHalfAngle: 0.62,
    patrolSpeed: 70,
    suspicionRate: 58,
    hat: 'cap',
    coat: '#2563eb',
  },
  director: {
    label: 'Director',
    short: 'DIR',
    coneRange: 264,
    coneHalfAngle: 0.56,
    patrolSpeed: 0,
    suspicionRate: 64,
    hat: 'beret',
    coat: '#7c3aed',
  },
  camera: {
    label: 'Camera Operator',
    short: 'CAM',
    coneRange: 0,
    coneHalfAngle: 0,
    patrolSpeed: 0,
    suspicionRate: 58,
    hat: 'visor',
    coat: '#0f766e',
  },
  boom: {
    label: 'Boom Operator',
    short: 'BOOM',
    coneRange: 0,
    coneHalfAngle: 0,
    patrolSpeed: 44,
    suspicionRate: 50,
    hat: 'phones',
    coat: '#b45309',
    hearingRadius: 138,
  },
};

const DIFFICULTIES = [
  { id: 'relaxed', label: 'Relaxed', suspicionScale: 0.62 },
  { id: 'standard', label: 'Standard', suspicionScale: 1 },
  { id: 'directors', label: "Director's Cut", suspicionScale: 1.45 },
];

const TAKE_CYCLE = { standbySeconds: 4.2, takeSeconds: 3.1 };
const SMOKE_CHARGES = 3;
const SMOKE_SECONDS = 3;
const SMOKE_RADIUS = 96;
const LURE_COOLDOWN = 1.6;
const LURE_RANGE = 300;
const NEAR_MISS_AT = 70;
const SUSPICIOUS_AT = 34;

const STATE_WORDS = {
  hidden: 'HIDDEN',
  safe: 'IN COSTUME: SAFE',
  exposed: 'EXPOSED',
  suspicious: 'SUSPICIOUS',
  searching: 'SEARCHING',
  hunting: 'HUNTING',
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function angleLerp(from, to, t) {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return from + delta * clamp(t, 0, 1);
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
