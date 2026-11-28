// fighter.js — one fighter: physics, states, attacks and damage.
// A fighter is a small state machine. States: idle, walk, jump, crouch, block,
// attack (with a move's startup/active/recovery frames), hitstun, blockstun, ko.
import {
  CANVAS_W,
  FIGHTERS,
  GRAVITY,
  GROUND_Y,
  MAX_HEALTH,
  MAX_METER,
  MOVES,
} from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_CROUCH = 'crouch';
export const STATE_BLOCK = 'block';
export const STATE_ATTACK = 'attack';
export const STATE_HITSTUN = 'hitstun';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';

export class Fighter {
  constructor(defId, side) {
    this.def = FIGHTERS[defId];
    this.side = side; // 0 = left player, 1 = right player
    this.resetForRound();
    this.roundWins = 0;
  }

  resetForRound() {
    this.x = this.side === 0 ? 300 : 660;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 0 ? 1 : -1;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = STATE_IDLE;
    this.stateTime = 0;
    this.move = null;
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.koPose = 0;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.state === STATE_CROUCH || this.state === STATE_BLOCK
      ? this.def.crouchHeight
      : this.def.height;
  }

  // Body box, used for being hit. The origin is the fighter's feet centre.
  bodyBox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  // The box an active attack threatens, in front of the fighter.
  attackBox() {
    if (this.state !== STATE_ATTACK || !this.move) return null;
    const move = MOVES[this.move];
    const frame = this.moveFrame;
    if (frame < move.startup || frame >= move.startup + move.active) return null;
    const reach = move.range;
    const front = this.x + (this.facing * this.width) / 2;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - this.height + 26,
      w: reach,
      h: move.height,
    };
  }

  get onGround() {
    return this.y >= GROUND_Y;
  }

  get busy() {
    return (
      this.state === STATE_ATTACK ||
      this.state === STATE_HITSTUN ||
      this.state === STATE_BLOCKSTUN ||
      this.state === STATE_KO
    );
  }

  startAttack(name) {
    const move = MOVES[name];
    if (name === 'special' && this.meter < move.meterCost) return false;
    if (name === 'special') this.meter -= move.meterCost;
    this.state = STATE_ATTACK;
    this.stateTime = 0;
    this.move = name;
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.vx = 0;
    return true;
  }

  takeHit(move, attacker, blocked) {
    if (this.state === STATE_KO) return null;
    const damage = blocked ? move.chip : move.damage;
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(MAX_METER, this.meter + 5);
    const dir = attacker.facing;
    if (blocked) {
      this.state = STATE_BLOCKSTUN;
      this.stateTime = 0;
      this.blockstunFrames = move.blockstun;
      this.vx = dir * move.knockback * 0.4;
    } else {
      this.state = STATE_HITSTUN;
      this.stateTime = 0;
      this.hitstunFrames = move.hitstun;
      this.vx = dir * move.knockback;
    }
    if (this.health <= 0) {
      this.state = STATE_KO;
      this.stateTime = 0;
      this.koPose = 0;
      this.vx = dir * 4;
    }
    return { damage, blocked, ko: this.health <= 0 };
  }

  update(input, opponent) {
    this.stateTime += 1;

    // Face the opponent while standing on the ground.
    if (this.onGround && this.state !== STATE_KO) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case STATE_KO: {
        this.koPose = Math.min(1, this.koPose + 0.06);
        this.vx *= 0.86;
        break;
      }
      case STATE_ATTACK: {
        this.moveFrame += 1;
        const move = MOVES[this.move];
        const total = move.startup + move.active + move.recovery;
        if (this.moveFrame >= total) {
          this.state = STATE_IDLE;
          this.move = null;
        }
        break;
      }
      case STATE_HITSTUN: {
        if (this.stateTime >= this.hitstunFrames) this.state = STATE_IDLE;
        break;
      }
      case STATE_BLOCKSTUN: {
        if (this.stateTime >= this.blockstunFrames) this.state = STATE_IDLE;
        break;
      }
      default: {
        // Idle, walk, jump, crouch, block: free to act.
        // Down + away from the opponent blocks; down alone crouches low
        // (a crouching fighter ducks under projectiles).
        const away = this.facing === 1 ? input.left : input.right;
        const toward = this.facing === 1 ? input.right : input.left;
        if (!this.onGround) {
          this.state = STATE_JUMP;
        } else if (input.block && away) {
          this.state = STATE_BLOCK;
          this.vx = 0;
        } else if (input.block) {
          this.state = STATE_CROUCH;
          this.vx = 0;
        } else if (input.jump) {
          this.vy = this.def.jumpVelocity;
          this.y += this.vy;
          this.state = STATE_JUMP;
        } else if (input.left || input.right) {
          this.state = STATE_WALK;
          const dir = input.left ? -1 : 1;
          this.vx = dir * this.def.walkSpeed;
        } else {
          this.state = STATE_IDLE;
          this.vx = 0;
        }

        if (this.onGround && !this.busy) {
          if (input.jab) this.startAttack('jab');
          else if (input.kick) this.startAttack('kick');
          else if (input.special) this.startAttack('special');
        }
        break;
      }
    }

    // Physics.
    this.x += this.vx;
    if (!this.onGround || this.vy !== 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        if (this.state === STATE_JUMP) this.state = STATE_IDLE;
      }
    }
    // Stay on the stage and out of the opponent's body.
    const half = this.width / 2;
    this.x = Math.max(half + 8, Math.min(CANVAS_W - half - 8, this.x));
    const minGap = (this.width + opponent.width) / 2 - 6;
    if (this.onGround && opponent.onGround && Math.abs(this.x - opponent.x) < minGap) {
      const push = (minGap - Math.abs(this.x - opponent.x)) / 2;
      const dir = this.x < opponent.x ? -1 : 1;
      this.x += dir * push;
      opponent.x -= dir * push;
    }
    if (this.onGround && this.vx !== 0 && this.state !== STATE_ATTACK && this.state !== STATE_HITSTUN) {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
  }
}
