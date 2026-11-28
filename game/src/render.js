// render.js — everything drawn: the sunset rooftop stage, the fighters,
// the HUD (health, meter, timer, round pips) and the title / end screens.
// Fighters are drawn as vector figures so the two silhouettes stay distinct:
// ROKO is bulky with spiky hair and a headband; MIRA is slim with a ponytail.
import { CANVAS_H, CANVAS_W, GROUND_Y, MOVES } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE } from './match.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_BLOCKSTUN, STATE_CROUCH, STATE_HITSTUN, STATE_JUMP, STATE_KO, STATE_WALK } from './fighter.js';

const displayedHealth = new Map();

function lerpHealth(fighter) {
  const shown = displayedHealth.get(fighter.def.id) ?? fighter.health;
  const next = shown + (fighter.health - shown) * 0.08;
  displayedHealth.set(fighter.def.id, next);
  return next;
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#f5a742');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 2);

  // Low sun.
  ctx.save();
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ff9a3d';
  ctx.shadowBlur = 60;
  ctx.beginPath();
  ctx.arc(480, 330, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 150, 0.35)';
  for (const [cx, cy, w] of [
    [140, 90, 150],
    [700, 60, 190],
    [880, 150, 120],
  ]) {
    const x = ((cx + time * 0.12) % (CANVAS_W + 200)) - 100;
    ctx.beginPath();
    ctx.ellipse(x, cy, w / 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // City skyline.
  ctx.fillStyle = '#3a2140';
  const skyline = [0, 46, 30, 80, 20, 64, 40, 92, 26, 70, 34, 86, 22, 60, 44, 78, 28, 66, 38, 0];
  for (let i = 0; i < skyline.length - 1; i += 1) {
    const x = (i / (skyline.length - 1)) * CANVAS_W;
    const w = CANVAS_W / (skyline.length - 1);
    ctx.fillRect(x, GROUND_Y - 60 - skyline[i], w, 60 + skyline[i]);
  }
  ctx.fillStyle = 'rgba(255, 220, 130, 0.5)';
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 97) % CANVAS_W;
    const y = GROUND_Y - 40 - ((i * 53) % 90);
    ctx.fillRect(x, y, 4, 6);
  }

  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
  floor.addColorStop(0, '#5a3a52');
  floor.addColorStop(1, '#33202f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_W, GROUND_Y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  for (let x = 60; x < CANVAS_W; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.lineTo(x - 18, CANVAS_H);
    ctx.stroke();
  }

  // Paper lanterns on posts at the stage edges.
  for (const x of [48, 912]) {
    ctx.fillStyle = '#241a20';
    ctx.fillRect(x - 3, GROUND_Y - 150, 6, 150);
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 168, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(x - 20, GROUND_Y - 172, 40, 5);
    ctx.fillRect(x - 20, GROUND_Y - 150, 40, 5);
  }
}

function drawFighter(ctx, f, time) {
  const def = f.def;
  const ctx2 = ctx;
  ctx2.save();
  ctx2.translate(f.x, f.y);
  ctx2.scale(f.facing, 1);

  // Shadow: on the ground, shrinking while the fighter is airborne.
  ctx2.fillStyle = 'rgba(0, 0, 0, 0.35)';
  const shadowW = f.onGround ? 34 : 24;
  const shadowY = f.onGround ? 4 : GROUND_Y - f.y + 4;
  ctx2.beginPath();
  ctx2.ellipse(0, shadowY, shadowW, 6, 0, 0, Math.PI * 2);
  ctx2.fill();

  if (f.state === STATE_KO) {
    // Lying flat on the rooftop.
    ctx2.rotate(0);
    ctx2.translate(0, -14);
    ctx2.fillStyle = def.giDark;
    ctx2.beginPath();
    ctx2.ellipse(0, 0, 62, 16, 0, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = def.skin;
    ctx2.beginPath();
    ctx2.arc(66, -2, 13, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = def.hair;
    ctx2.beginPath();
    ctx2.arc(70, -6, 11, 0, Math.PI * 2);
    ctx2.fill();
    // Dizzy stars.
    ctx2.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.08 + (i * Math.PI * 2) / 3;
      ctx2.beginPath();
      ctx2.arc(66 + Math.cos(a) * 24, -26 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx2.fill();
    }
    ctx2.restore();
    return;
  }

  const crouch = f.state === STATE_CROUCH || f.state === STATE_BLOCK;
  const squash = crouch ? 0.72 : 1;
  const lean =
    f.state === STATE_HITSTUN || f.state === STATE_BLOCKSTUN
      ? -0.22
      : f.state === STATE_ATTACK
        ? 0.14
        : 0;
  ctx2.rotate(lean);
  ctx2.scale(1, squash);

  const hipY = -78;
  const shoulderY = -116;
  const headY = -134;
  const walkSwing = f.state === STATE_WALK ? Math.sin(time * 0.35) * 10 : 0;
  const airborne = f.state === STATE_JUMP;

  // Legs.
  const backLegX = -12 + (airborne ? 10 : -walkSwing);
  const frontLegX = 12 + (airborne ? -8 : walkSwing);
  if (f.state === STATE_ATTACK && f.move === 'kick') {
    // Roundhouse: front leg extended horizontally, body leaned back.
    limb(ctx2, 0, hipY, -14, -6, 13, def.giDark);
    limb(ctx2, 0, hipY, 66, -96, 13, def.gi);
    ctx2.fillStyle = def.skin;
    ctx2.beginPath();
    ctx2.arc(70, -96, 8, 0, Math.PI * 2);
    ctx2.fill();
  } else if (crouch) {
    limb(ctx2, 0, hipY, -22, -4, 13, def.giDark);
    limb(ctx2, 0, hipY, 24, -4, 13, def.gi);
  } else if (airborne) {
    limb(ctx2, 0, hipY, backLegX, -34, 13, def.giDark);
    limb(ctx2, 0, hipY, frontLegX, -30, 13, def.gi);
  } else {
    limb(ctx2, 0, hipY, backLegX, -2, 13, def.giDark);
    limb(ctx2, 0, hipY, frontLegX, -2, 13, def.gi);
  }

  // Torso (gi top) with belt.
  ctx2.fillStyle = def.gi;
  ctx2.beginPath();
  ctx2.moveTo(-17, hipY + 4);
  ctx2.lineTo(17, hipY + 4);
  ctx2.lineTo(14, shoulderY);
  ctx2.lineTo(-14, shoulderY);
  ctx2.closePath();
  ctx2.fill();
  ctx2.fillStyle = def.trim;
  ctx2.fillRect(-17, hipY - 2, 34, 7);
  // Gi trim down the front.
  ctx2.fillStyle = def.trim;
  ctx2.fillRect(8, shoulderY, 4, -hipY + shoulderY - 4);

  // Arms.
  const armY = shoulderY + 8;
  if (f.state === STATE_ATTACK && f.move === 'jab') {
    // Jab: front arm punched straight out, rear arm guarding the face.
    limb(ctx2, 0, armY, 58, armY - 6, 11, def.gi);
    ctx2.fillStyle = def.skin;
    ctx2.beginPath();
    ctx2.arc(62, armY - 6, 8, 0, Math.PI * 2);
    ctx2.fill();
    limb(ctx2, 0, armY, -8, armY - 22, 11, def.giDark);
  } else if (f.state === STATE_ATTACK && f.move === 'special') {
    // Special: both arms thrust forward, energy gathering between the palms.
    limb(ctx2, 0, armY, 40, armY - 4, 11, def.gi);
    limb(ctx2, 0, armY + 8, 40, armY + 14, 11, def.giDark);
    ctx2.save();
    ctx2.shadowColor = def.projectile;
    ctx2.shadowBlur = 22;
    ctx2.fillStyle = def.projectile;
    ctx2.beginPath();
    ctx2.arc(52, armY + 4, 11, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = '#ffffff';
    ctx2.beginPath();
    ctx2.arc(52, armY + 4, 5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  } else if (f.state === STATE_BLOCK || f.state === STATE_BLOCKSTUN) {
    // Block: forearms crossed in front of the face and chest.
    limb(ctx2, 0, armY, 20, armY - 18, 11, def.gi);
    limb(ctx2, 0, armY + 6, 22, armY - 6, 11, def.giDark);
  } else if (crouch) {
    limb(ctx2, 0, armY, 22, armY + 18, 11, def.gi);
    limb(ctx2, 0, armY, -6, armY - 14, 11, def.giDark);
  } else {
    // Guard: front fist up, rear fist at the chin.
    const bob = f.state === STATE_WALK ? Math.sin(time * 0.35 + 1) * 3 : Math.sin(time * 0.06) * 2;
    limb(ctx2, 0, armY, 20, armY - 16 + bob, 11, def.gi);
    limb(ctx2, 0, armY, -4, armY - 24, 11, def.giDark);
    ctx2.fillStyle = def.skin;
    ctx2.beginPath();
    ctx2.arc(22, armY - 18 + bob, 7, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(-4, armY - 26, 7, 0, Math.PI * 2);
    ctx2.fill();
  }

  // Head.
  ctx2.fillStyle = def.skin;
  ctx2.beginPath();
  ctx2.arc(2, headY, 13, 0, Math.PI * 2);
  ctx2.fill();
  if (def.id === 'roko') {
    // Spiky hair + headband.
    ctx2.fillStyle = def.hair;
    ctx2.beginPath();
    ctx2.moveTo(-11, headY - 4);
    ctx2.lineTo(-16, headY - 20);
    ctx2.lineTo(-6, headY - 14);
    ctx2.lineTo(-2, headY - 24);
    ctx2.lineTo(4, headY - 14);
    ctx2.lineTo(12, headY - 20);
    ctx2.lineTo(13, headY - 6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = def.trim;
    ctx2.fillRect(-11, headY - 8, 26, 5);
    ctx2.fillRect(11, headY - 8, 10, 3);
  } else {
    // Long ponytail flowing behind.
    ctx2.fillStyle = def.hair;
    ctx2.beginPath();
    ctx2.arc(0, headY - 4, 13, Math.PI, 0);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(-10, headY - 8);
    ctx2.quadraticCurveTo(-34, headY - 6, -30, headY + 34);
    ctx2.quadraticCurveTo(-22, headY + 20, -16, headY + 2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = def.trim;
    ctx2.fillRect(-12, headY - 10, 24, 3);
  }
  // Eye.
  ctx2.fillStyle = '#1a1a1a';
  ctx2.beginPath();
  ctx2.arc(8, headY - 1, 2, 0, Math.PI * 2);
  ctx2.fill();

  ctx2.restore();
}

function drawHealthBar(ctx, fighter, x, y, w, alignRight) {
  const shown = lerpHealth(fighter);
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  // Ghost of damage just taken (drains slowly).
  ctx.fillStyle = '#ff5a4e';
  const ghostW = (shown / 100) * w;
  if (alignRight) ctx.fillRect(x + w - ghostW, y, ghostW, 20);
  else ctx.fillRect(x, y, ghostW, 20);
  // Current health.
  const hpW = (fighter.health / 100) * w;
  ctx.fillStyle = fighter.health > 30 ? '#ffd23e' : '#ff5a4e';
  if (alignRight) ctx.fillRect(x + w - hpW, y, hpW, 20);
  else ctx.fillRect(x, y, hpW, 20);
  ctx.restore();
}

function drawMeterBar(ctx, fighter, x, y, w, alignRight) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  const mW = (fighter.meter / 100) * w;
  ctx.fillStyle = fighter.meter >= 50 ? fighter.def.accent : 'rgba(255, 255, 255, 0.45)';
  if (alignRight) ctx.fillRect(x + w - mW, y, mW, 8);
  else ctx.fillRect(x, y, mW, 8);
  ctx.restore();
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 24, 34);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} — ${p2.def.title}`, CANVAS_W - 24, 34);

  // Health bars.
  drawHealthBar(ctx, p1, 24, 44, 380, false);
  drawHealthBar(ctx, p2, CANVAS_W - 24 - 380, 44, 380, true);

  // Meter bars + "SPECIAL READY" hint.
  drawMeterBar(ctx, p1, 24, 74, 180, false);
  drawMeterBar(ctx, p2, CANVAS_W - 24 - 180, 74, 180, true);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY [H]' : 'METER', 24, 96);
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 50 ? 'SPECIAL READY [;]' : 'METER', CANVAS_W - 24, 96);

  // Round-win pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundWins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(34 + i * 22, 110, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundWins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(CANVAS_W - 34 - i * 22, 110, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.arc(CANVAS_W / 2, 56, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CANVAS_W / 2, 56, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timerSeconds), CANVAS_W / 2, 66);
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.fillText(`ROUND ${match.round}`, CANVAS_W / 2, 102);
  ctx.restore();
}

function drawRangeHint(ctx, fighter) {
  if (fighter.state !== STATE_ATTACK || !fighter.move) return;
  const move = MOVES[fighter.move];
  if (!move.range) return;
  const front = fighter.x + (fighter.facing * fighter.width) / 2;
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = fighter.def.accent;
  ctx.beginPath();
  ctx.moveTo(front, fighter.y - 40);
  ctx.arc(front, fighter.y - 40, move.range, fighter.facing === 1 ? -0.5 : Math.PI - 0.5, fighter.facing === 1 ? 0.5 : Math.PI + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function bannerText(ctx, main, sub, y = 200) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillText(main, CANVAS_W / 2, y);
  if (sub) {
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(sub, CANVAS_W / 2, y + 48);
  }
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 8, 30, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.shadowColor = '#ff5a2f';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', CANVAS_W / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('A two-player fighting game — one screen, one winner', CANVAS_W / 2, 168);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('ROKO the Ember Brawler  vs  MIRA the Frost Duelist', CANVAS_W / 2, 208);

  // Controls.
  ctx.font = '17px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  const rows = [
    ['PLAYER 1 — ROKO', 'A / D move · W jump · S + A/D block · S crouch'],
    ['', 'F jab · G roundhouse · H special (needs 50 meter)'],
    ['PLAYER 2 — MIRA', '← / → move · ↑ jump · ↓ + ←/→ block · ↓ crouch'],
    ['', 'K jab · L roundhouse · ; special (needs 50 meter)'],
  ];
  let y = 262;
  for (const [who, keys] of rows) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(who, 380, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(keys, 396, y);
    y += 26;
  }
  ctx.fillStyle = '#a8e6f0';
  ctx.textAlign = 'center';
  ctx.fillText('First to 2 rounds wins the match · 60-second rounds · blocking halves damage · crouch ducks projectiles', CANVAS_W / 2, y + 18);

  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = match.phaseTime % 60 < 40 ? '#ffffff' : '#ffd23e';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER or click to fight', CANVAS_W / 2, 470);
  ctx.restore();
}

export function render(ctx, match, time) {
  ctx.save();
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  drawRangeHint(ctx, match.p1);
  drawRangeHint(ctx, match.p2);
  for (const proj of match.projectiles) proj.draw(ctx);
  // The fighter further back draws first.
  const [first, second] = match.p1.y <= match.p2.y ? [match.p1, match.p2] : [match.p2, match.p1];
  drawFighter(ctx, first, time);
  drawFighter(ctx, second, time);
  match.particles.draw(ctx);
  match.floaters.draw(ctx);
  ctx.restore();

  drawHud(ctx, match);

  if (match.phase === PHASE_TITLE) {
    drawTitle(ctx, match);
  } else if (match.phase === PHASE_FIGHT && match.phaseTime < 50) {
    bannerText(ctx, match.banner.replace(' — FIGHT!', ''), 'FIGHT!', 220);
  } else if (match.phase === PHASE_ROUND_END) {
    bannerText(ctx, match.banner, match.roundWinner ? `${match.roundWinner.def.name} takes Round ${match.round}` : 'Draw round', 220);
  } else if (match.phase === PHASE_MATCH_END) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 8, 30, 0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
    bannerText(ctx, `${match.matchWinner.def.name} WINS!`, 'Champion of the rooftop', 210);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Arial, sans-serif';
    ctx.fillText('Press R to fight again', CANVAS_W / 2, 300);
    ctx.restore();
  }
}
