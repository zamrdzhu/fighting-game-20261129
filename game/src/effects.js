// effects.js — hit sparks, projectiles and floating damage numbers.
// All purely visual except projectiles, which are real attacks that travel.
import { CANVAS_W, MOVES } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  // A burst of sparks at (x, y) in the attacker's colour.
  burst(x, y, color, count = 14, speed = 5) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 1.5,
        life: 14 + Math.floor(Math.random() * 10),
        maxLife: 24,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  // A small ring that expands from a blocked hit.
  ring(x, y, color) {
    this.list.push({ x, y, vx: 0, vy: 0, life: 12, maxLife: 12, size: 6, color, ring: true });
  }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life -= 1;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.ring) {
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (1 - alpha) * 34 + 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export class Projectile {
  constructor(owner, x, y, facing) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = facing * 7.5;
    this.facing = facing;
    this.move = MOVES.special;
    this.dead = false;
  }

  // Flies at chest height: a crouching fighter ducks under it.
  box() {
    return { x: this.x - 16, y: this.y - 16, w: 32, h: 16 };
  }

  update() {
    this.x += this.vx;
    if (this.x < -40 || this.x > CANVAS_W + 40) this.dead = true;
  }

  draw(ctx) {
    const color = this.owner.def.projectile;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y - 8, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(this.x + this.facing * 4, this.y - 8, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class Floaters {
  constructor() {
    this.list = [];
  }

  add(x, y, text, color) {
    this.list.push({ x, y, text, color, life: 36 });
  }

  update() {
    for (const f of this.list) {
      f.y -= 0.9;
      f.life -= 1;
    }
    this.list = this.list.filter((f) => f.life > 0);
  }

  draw(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px Arial, sans-serif';
    for (const f of this.list) {
      ctx.globalAlpha = Math.min(1, f.life / 18);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }
}
