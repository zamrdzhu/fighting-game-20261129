// config.js — every tunable number of Ember Clash, in one place.
// The game is a fixed 960x540 stage; the canvas is scaled by CSS to fit the window.
export const CANVAS_W = 960;
export const CANVAS_H = 540;
export const GROUND_Y = 468;
export const GRAVITY = 0.75;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -13.5;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const FPS = 60;

// A move: how long it takes to come out, how long it can hit, how long you are
// stuck after it, how far it reaches, and what it does on a hit.
export const MOVES = {
  jab: {
    label: 'Jab',
    startup: 4,
    active: 4,
    recovery: 9,
    range: 82,
    height: 34,
    damage: 5,
    chip: 1,
    knockback: 3,
    hitstun: 11,
    blockstun: 6,
    hitstop: 3,
    meterGain: 9,
    shake: 2,
  },
  kick: {
    label: 'Roundhouse',
    startup: 9,
    active: 5,
    recovery: 15,
    range: 118,
    height: 40,
    damage: 9,
    chip: 2,
    knockback: 8,
    hitstun: 17,
    blockstun: 10,
    hitstop: 5,
    meterGain: 12,
    shake: 5,
  },
  special: {
    label: 'Ember Bolt',
    startup: 14,
    active: 2,
    recovery: 20,
    range: 0,
    height: 0,
    damage: 11,
    chip: 3,
    knockback: 6,
    hitstun: 18,
    blockstun: 10,
    hitstop: 6,
    meterGain: 0,
    meterCost: 50,
    shake: 4,
  },
};

// The two fighters: distinct silhouettes, colours and personalities.
export const FIGHTERS = {
  roko: {
    id: 'roko',
    name: 'ROKO',
    title: 'Ember Brawler',
    skin: '#e8b08a',
    hair: '#3a1c10',
    gi: '#c0392b',
    giDark: '#7e2418',
    trim: '#f5b942',
    accent: '#ff7a2f',
    projectile: '#ff8c2f',
    width: 62,
    height: 148,
    crouchHeight: 102,
    walkSpeed: 3.4,
    jumpVelocity: -13.5,
    specialName: 'Ember Bolt',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'Frost Duelist',
    skin: '#f0c8a8',
    hair: '#123a5c',
    gi: '#1f7a8c',
    giDark: '#124a57',
    trim: '#a8e6f0',
    accent: '#4fd2e8',
    projectile: '#5fd8f0',
    width: 56,
    height: 152,
    crouchHeight: 104,
    walkSpeed: 3.7,
    jumpVelocity: -14.2,
    specialName: 'Frost Lance',
  },
};

// Where the fighters stand when a round begins.
export const SPAWN_P1_X = 300;
export const SPAWN_P2_X = 660;
