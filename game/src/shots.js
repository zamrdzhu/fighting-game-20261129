// shots.js — the screenshot scenes behind ?shot=start|play|special|end.
// Each scene sets the match to a fixed, deterministic state and freezes it,
// so the screenshot is a real render of the game's own code: the title
// screen, a mid-fight exchange, a special projectile in flight, and a K.O.
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_TITLE } from './match.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_JUMP, STATE_KO } from './fighter.js';
import { Projectile } from './effects.js';
import { MOVES } from './config.js';

function setAttack(fighter, move, frame) {
  fighter.state = STATE_ATTACK;
  fighter.stateTime = frame;
  fighter.move = move;
  fighter.moveFrame = frame;
  fighter.attackHasHit = false;
}

/**
 * Stage the named scene on a fresh match and return the phase to draw.
 * The match is frozen afterwards: the frame never advances on its own.
 */
export function stageShot(name, match) {
  match.resetMatch();
  if (name === 'play') {
    match.phase = PHASE_FIGHT;
    match.phaseTime = 100;
    match.round = 1;
    match.timerFrames = 42 * 60;
    match.p1.x = 400;
    match.p2.x = 560;
    match.p1.health = 72;
    match.p2.health = 58;
    match.p1.meter = 64;
    match.p2.meter = 35;
    match.p1.facing = 1;
    match.p2.facing = -1;
    // ROKO's roundhouse is mid-swing; MIRA is blocking it, sparks flying.
    setAttack(match.p1, 'kick', MOVES.kick.startup + 1);
    match.p2.state = STATE_BLOCK;
    match.p2.stateTime = 4;
    match.particles.burst(516, 360, match.p1.def.accent, 20, 6);
    match.particles.ring(516, 360, '#9fd8ff');
    match.floaters.add(match.p2.x, match.p2.y - 170, 'BLOCK 2', '#9fd8ff');
  } else if (name === 'special') {
    match.phase = PHASE_FIGHT;
    match.phaseTime = 100;
    match.round = 2;
    match.timerFrames = 35 * 60;
    match.p1.x = 330;
    match.p2.x = 640;
    match.p1.health = 64;
    match.p2.health = 81;
    match.p1.meter = 12;
    match.p2.meter = 88;
    match.p1.facing = 1;
    match.p2.facing = -1;
    // ROKO has just loosed an Ember Bolt; MIRA jumps to clear it.
    setAttack(match.p1, 'special', MOVES.special.startup + 1);
    match.p1.projectileSpawned = true;
    match.projectiles.push(new Projectile(match.p1, 520, match.p1.y - 110, 1));
    match.p2.state = STATE_JUMP;
    match.p2.y = 468 - 130;
    match.p2.vy = -4;
    match.p2.stateTime = 10;
  } else if (name === 'end') {
    match.phase = PHASE_MATCH_END;
    match.phaseTime = 10;
    match.round = 3;
    match.timerFrames = 12 * 60;
    match.p1.x = 420;
    match.p2.x = 600;
    match.p1.health = 34;
    match.p2.health = 0;
    match.p1.meter = 20;
    match.p2.meter = 0;
    match.p1.roundWins = 2;
    match.p2.roundWins = 1;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.p2.state = STATE_KO;
    match.p2.koPose = 1;
    match.matchWinner = match.p1;
    match.roundWinner = match.p1;
    match.endReason = 'K.O.';
    match.banner = 'K.O.!';
  } else {
    match.phase = PHASE_TITLE;
    match.phaseTime = 20;
    match.p1.x = 300;
    match.p2.x = 660;
    match.p1.facing = 1;
    match.p2.facing = -1;
  }
  match.frozen = true;
  return match.phase;
}
