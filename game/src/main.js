// main.js — boots Ember Clash: the canvas, the fixed-timestep loop,
// keyboard + click to start, and the ?shot= scenes for screenshots.
import { CANVAS_H, CANVAS_W } from './config.js';
import { Keyboard, P1_KEYS, P2_KEYS, readPlayerInput } from './input.js';
import { Match, PHASE_FIGHT, PHASE_MATCH_END, PHASE_TITLE } from './match.js';
import { render } from './render.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keyboard = new Keyboard();
const sounds = new SoundBank();
const match = new Match();

match.onHit = (kind) => sounds.play(kind);
match.onKo = () => sounds.play('ko');
keyboard.onFirstInput = () => sounds.ensure();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let shotMode = false;
if (shot) {
  stageShot(shot, match);
  shotMode = true;
}

// Fixed timestep: the fight advances in 1/60 s steps, whatever the display.
let last = performance.now();
let accumulator = 0;
let time = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.min(100, now - last);
  last = now;
  accumulator += delta;
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    time += 1;
    step();
  }
  render(ctx, match, time);
}

function step() {
  if (shotMode) return; // a staged screenshot frame never advances
  if (match.phase === PHASE_TITLE) {
    if (keyboard.wasPressed('Enter') || keyboard.wasPressed('Space')) {
      match.startFight();
    }
  } else if (match.phase === PHASE_MATCH_END) {
    if (keyboard.wasPressed('KeyR')) {
      match.resetMatch();
      match.startFight();
    }
  }
  if (keyboard.wasPressed('KeyM')) {
    sounds.toggleMute();
  }
  const p1Input = readPlayerInput(keyboard, P1_KEYS);
  const p2Input = readPlayerInput(keyboard, P2_KEYS);
  match.update([p1Input, p2Input]);
  keyboard.endFrame();
}

canvas.addEventListener('click', () => {
  sounds.ensure();
  if (match.phase === PHASE_TITLE) match.startFight();
});

// Keep the canvas crisp on any screen: it is 960x540 internally and scales.
function fit() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H, 1.6);
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

requestAnimationFrame(frame);
