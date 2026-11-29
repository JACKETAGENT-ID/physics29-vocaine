// Demolition Yard — canvas rendering: dusk sky, skyline, yard ground,
// crane and cannon, and every part drawn with its own material look.

import { CANNON_POS } from './crane.js';

const WOOD = '#c98f4a';
const WOOD_DARK = '#9a6a2e';
const STEEL = '#8b98ad';
const STEEL_DARK = '#5d6a80';
const BARREL_RED = '#c23b2e';
const BARREL_DARK = '#7e231b';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b3a5e');
  sky.addColorStop(0.55, '#e08a4e');
  sky.addColorStop(0.8, '#f2b25c');
  sky.addColorStop(1, '#3a2f28');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Low sun.
  const sun = ctx.createRadialGradient(1020, 180, 8, 1020, 180, 130);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 190, 90, 0.55)');
  sun.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(860, 20, 320, 320);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(1020, 180, 42, 0, Math.PI * 2); ctx.fill();
  // Distant skyline.
  ctx.fillStyle = '#241f2e';
  const blocks = [[0, 430, 90, 200], [80, 470, 120, 160], [190, 410, 70, 220], [1120, 450, 110, 180], [1210, 480, 70, 150]];
  for (const [x, y, bw, bh] of blocks) ctx.fillRect(x, y, bw, bh);
  ctx.fillStyle = 'rgba(255, 214, 120, 0.5)';
  for (const [x, y] of [[30, 470], [120, 500], [210, 450], [1150, 490]]) ctx.fillRect(x, y, 8, 10);
}

function drawGround(ctx, w, groundY) {
  ctx.fillStyle = '#4a3b2c';
  ctx.fillRect(0, groundY, w, 720 - groundY);
  ctx.fillStyle = '#5d4a36';
  ctx.fillRect(0, groundY, w, 10);
  ctx.fillStyle = '#3a2e22';
  for (let x = 24; x < w; x += 86) {
    ctx.fillRect(x, groundY + 26, 46, 5);
    ctx.fillRect(x + 30, groundY + 52, 30, 4);
  }
  // Hazard stripes along the yard edge.
  for (let x = 0; x < w; x += 44) {
    ctx.fillStyle = (x / 44) % 2 === 0 ? '#ffd23e' : '#22242c';
    ctx.fillRect(x, groundY - 4, 44, 4);
  }
}

function drawBoxBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  if (b.kind === 'crate') {
    ctx.fillStyle = WOOD;
    roundRect(ctx, -hw, -hh, b.w, b.h, 4); ctx.fill();
    ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-hw, -hh); ctx.lineTo(hw, hh);
    ctx.moveTo(hw, -hh); ctx.lineTo(-hw, hh);
    ctx.stroke();
    ctx.fillStyle = WOOD_DARK;
    for (const [cx, cy] of [[-hw + 7, -hh + 7], [hw - 7, -hh + 7], [-hw + 7, hh - 7], [hw - 7, hh - 7]]) {
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (b.kind === 'beam') {
    ctx.fillStyle = '#b5762f';
    roundRect(ctx, -hw, -hh, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = '#7d4f1c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 79, 28, 0.6)';
    ctx.beginPath(); ctx.moveTo(-hw + 8, 0); ctx.lineTo(hw - 8, 0); ctx.stroke();
  } else if (b.kind === 'steel') {
    ctx.fillStyle = STEEL;
    roundRect(ctx, -hw, -hh, b.w, b.h, 3); ctx.fill();
    ctx.strokeStyle = STEEL_DARK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-hw + 5, -hh + 4, b.w - 10, 7);
    ctx.fillStyle = STEEL_DARK;
    for (const [cx, cy] of [[-hw + 8, -hh + 8], [hw - 8, -hh + 8], [-hw + 8, hh - 8], [hw - 8, hh - 8]]) {
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (b.kind === 'barrel') {
    ctx.fillStyle = BARREL_RED;
    roundRect(ctx, -hw, -hh, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = BARREL_DARK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.fillStyle = BARREL_DARK;
    ctx.fillRect(-hw, -6, b.w, 4);
    ctx.fillRect(-hw, 6, b.w, 4);
  } else {
    ctx.fillStyle = '#7a6a55';
    roundRect(ctx, -hw, -hh, b.w, b.h, 4); ctx.fill();
    ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (b.sleeping) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, -hw, -hh, b.w, b.h, 4); ctx.fill();
  }
  ctx.restore();
}

function drawCircleBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.kind === 'wrecking') {
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, b.r + 4);
    g.addColorStop(0, '#9aa5b8');
    g.addColorStop(0.6, '#4c5568');
    g.addColorStop(1, '#232833');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#151a22'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('5t', 0, 1);
  } else if (b.kind === 'shell') {
    ctx.fillStyle = '#1d212b';
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath(); ctx.arc(-3, -3, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, b.r + 4);
    g.addColorStop(0, '#a89a80');
    g.addColorStop(1, '#5d5342');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

export function drawBody(ctx, b) {
  if (b.shape === 'box') drawBoxBody(ctx, b);
  else drawCircleBody(ctx, b);
}

export function drawCrane(ctx, crane) {
  const a = crane.anchor();
  const railY = a.y;
  ctx.fillStyle = '#2c3140';
  ctx.fillRect(0, railY - 5, 1280, 10);
  ctx.fillStyle = '#ffd23e';
  for (let x = 8; x < 1280; x += 36) ctx.fillRect(x, railY - 3, 18, 6);
  // Trolley and cab.
  ctx.fillStyle = '#39415a';
  roundRect(ctx, a.x - 34, railY - 34, 68, 34, 5); ctx.fill();
  ctx.strokeStyle = '#151a22'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(a.x - 22, railY - 26, 44, 12);
  // Rope + ball.
  ctx.strokeStyle = '#d8d2c2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(a.x, railY + 2); ctx.lineTo(crane.ball.x, crane.ball.y); ctx.stroke();
  drawBody(ctx, crane.ball);
}

export function drawCannon(ctx, cannon) {
  const { x, y } = CANNON_POS;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(cannon.angle);
  const g = ctx.createLinearGradient(0, -16, 0, 16);
  g.addColorStop(0, '#6b768c');
  g.addColorStop(0.5, '#39415a');
  g.addColorStop(1, '#232833');
  ctx.fillStyle = g;
  roundRect(ctx, -8, -15, 64, 30, 8); ctx.fill();
  ctx.strokeStyle = '#151a22'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#2c3140';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#151a22'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  // Aim dots.
  ctx.fillStyle = 'rgba(255, 210, 62, 0.85)';
  for (let i = 1; i <= 3; i++) {
    const d = 84 + i * 26;
    ctx.beginPath();
    ctx.arc(x + Math.cos(cannon.angle) * d, y + Math.sin(cannon.angle) * d, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawEffects(ctx, fx) {
  for (const r of fx.rings) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(255, 190, 80, ${1 - t})`;
    ctx.lineWidth = 6 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 12 + t * r.maxR, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of fx.particles) {
    const t = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.colour;
    if (p.kind === 'dust') {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
  for (const p of fx.popups) {
    const t = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.colour;
    ctx.font = '900 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(ctx, game) {
  const { world, crane, cannon, fx, groundY } = game;
  drawSky(ctx, 1280, 720);
  drawGround(ctx, 1280, groundY);
  drawCrane(ctx, crane);
  drawCannon(ctx, cannon);
  for (const b of world.bodies) {
    if (b.static || b === crane.ball) continue;
    drawBody(ctx, b);
  }
  drawEffects(ctx, fx);
  // Dragged-part ghost ring.
  if (game.dragged) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(game.dragged.x, game.dragged.y, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
