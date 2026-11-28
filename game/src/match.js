// match.js — the match: rounds, timer, hit resolution, win conditions.
// Phases: title -> fight -> roundEnd -> fight ... -> matchEnd.
// First to ROUNDS_TO_WIN round wins takes the match.
import {
  FPS,
  MAX_METER,
  MOVES,
  ROUNDS_TO_WIN,
  ROUND_TIME_SECONDS,
  SPAWN_P1_X,
  SPAWN_P2_X,
} from './config.js';
import { Fighter, STATE_KO } from './fighter.js';
import { Floaters, Particles, Projectile } from './effects.js';

export const PHASE_TITLE = 'title';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Match {
  constructor() {
    this.p1 = new Fighter('roko', 0);
    this.p2 = new Fighter('mira', 1);
    this.particles = new Particles();
    this.floaters = new Floaters();
    this.projectiles = [];
    this.resetMatch();
    this.onHit = null; // (kind) => void, wired to sound by main.js
    this.onKo = null;
  }

  resetMatch() {
    this.phase = PHASE_TITLE;
    this.round = 1;
    this.timerFrames = ROUND_TIME_SECONDS * FPS;
    this.roundWinner = null;
    this.matchWinner = null;
    this.endReason = null;
    this.phaseTime = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.frozen = false;
    this.banner = '';
    this.p1.roundWins = 0;
    this.p2.roundWins = 0;
    this.p1.resetForRound();
    this.p2.resetForRound();
    this.projectiles = [];
  }

  startFight() {
    this.phase = PHASE_FIGHT;
    this.phaseTime = 0;
    this.banner = 'ROUND 1 — FIGHT!';
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / FPS));
  }

  get fighters() {
    return [this.p1, this.p2];
  }

  // One fixed step of the fight. `inputs` is [p1Input, p2Input].
  update(inputs) {
    this.phaseTime += 1;
    this.particles.update();
    this.floaters.update();
    if (this.shake > 0) this.shake *= 0.85;

    if (this.phase === PHASE_TITLE || this.phase === PHASE_MATCH_END) return;
    if (this.phase === PHASE_ROUND_END) {
      if (this.phaseTime > 150) this.nextRoundOrEnd();
      return;
    }

    // Hit-stop freezes the fighters for a few frames after a hit lands.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }

    if (this.phaseTime < 50) return; // "ROUND 1 — FIGHT!" beat before control.

    this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      this.endRound(this.p1.health === this.p2.health ? null : this.p1.health > this.p2.health ? this.p1 : this.p2, 'TIME UP');
      return;
    }

    const [p1, p2] = this.fighters;
    p1.update(inputs[0], p2);
    p2.update(inputs[1], p1);

    // Spawn a projectile the frame a special's active frames begin.
    for (const f of this.fighters) {
      if (
        f.state === 'attack' &&
        f.move === 'special' &&
        f.moveFrame === MOVES.special.startup &&
        !f.projectileSpawned
      ) {
        f.projectileSpawned = true;
        const front = f.x + f.facing * (f.width / 2 + 10);
        this.projectiles.push(new Projectile(f, front, f.y - 110, f.facing));
        if (this.onHit) this.onHit('special');
      }
      if (f.move !== 'special') f.projectileSpawned = false;
    }

    this.resolveMeleeHits();
    this.updateProjectiles();

    if (p1.health <= 0 || p2.health <= 0) {
      const winner = p1.health > 0 ? p1 : p2;
      this.endRound(winner, 'K.O.');
    }
  }

  resolveMeleeHits() {
    const [p1, p2] = this.fighters;
    for (const [attacker, defender] of [
      [p1, p2],
      [p2, p1],
    ]) {
      if (attacker.state !== 'attack' || attacker.attackHasHit) continue;
      if (attacker.move === 'special') continue; // the projectile does the damage
      const box = attacker.attackBox();
      if (!box) continue;
      if (!boxesOverlap(box, defender.bodyBox())) continue;
      attacker.attackHasHit = true;
      this.applyHit(attacker, defender, MOVES[attacker.move], box);
    }
  }

  updateProjectiles() {
    const [p1, p2] = this.fighters;
    for (const proj of this.projectiles) {
      proj.update();
      if (proj.dead) continue;
      const defender = proj.owner === p1 ? p2 : p1;
      if (defender.state === STATE_KO) continue;
      if (boxesOverlap(proj.box(), defender.bodyBox())) {
        proj.dead = true;
        const blocked = defender.state === 'block' || defender.state === 'blockstun';
        this.applyHit(proj.owner, defender, proj.move, proj.box(), blocked);
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  applyHit(attacker, defender, move, box, blockedOverride) {
    const blocked =
      blockedOverride !== undefined
        ? blockedOverride
        : defender.state === 'block' || defender.state === 'blockstun';
    const result = defender.takeHit(move, attacker, blocked);
    if (!result) return;
    const hitX = box.x + (attacker.facing === 1 ? box.w : 0);
    const hitY = box.y + box.h / 2;
    if (blocked) {
      this.particles.ring(hitX, hitY, '#9fd8ff');
    } else {
      this.particles.burst(hitX, hitY, attacker.def.accent, move.damage >= 9 ? 22 : 14);
    }
    this.floaters.add(
      defender.x,
      defender.y - defender.height - 12,
      blocked ? `BLOCK ${result.damage}` : `-${result.damage}`,
      blocked ? '#9fd8ff' : '#ffd23e',
    );
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meterGain);
    this.hitstop = move.hitstop;
    this.shake = move.shake;
    if (this.onHit) this.onHit(blocked ? 'block' : move.damage >= 9 ? 'heavy' : 'hit');
    if (result.ko && this.onKo) this.onKo();
  }

  endRound(winner, reason) {
    this.phase = PHASE_ROUND_END;
    this.phaseTime = 0;
    this.roundWinner = winner;
    this.endReason = reason;
    if (winner) winner.roundWins += 1;
    this.banner = reason === 'K.O.' ? 'K.O.!' : 'TIME UP!';
    if (this.onKo && reason === 'K.O.') this.onKo();
  }

  nextRoundOrEnd() {
    if (this.roundWinner && this.roundWinner.roundWins >= ROUNDS_TO_WIN) {
      this.phase = PHASE_MATCH_END;
      this.phaseTime = 0;
      this.matchWinner = this.roundWinner;
      return;
    }
    this.round += 1;
    this.timerFrames = ROUND_TIME_SECONDS * FPS;
    this.p1.resetForRound();
    this.p2.resetForRound();
    this.p1.x = SPAWN_P1_X;
    this.p2.x = SPAWN_P2_X;
    this.projectiles = [];
    this.phase = PHASE_FIGHT;
    this.phaseTime = 0;
    this.banner = `ROUND ${this.round} — FIGHT!`;
  }
}
