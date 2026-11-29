// Demolition Yard — the game itself: scoring, barrel chain explosions,
// challenge mode, and the per-frame update that ties engine to screen.

import { World, makeStatic, wakeBody } from './engine.js';
import { Crane, Cannon } from './crane.js';
import { spawnPart, buildChallengeTower, PRESETS } from './parts.js';
import { Effects } from './effects.js';
import { SoundBank } from './sound.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 630;
const TOPPLE_POINTS = 25;
const BARREL_POINTS = 150;
const SHELL_HIT_POINTS = 10;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = new World(VIEW_W, VIEW_H);
    this.groundY = GROUND_Y;
    this.fx = new Effects();
    this.sound = new SoundBank();
    this.crane = new Crane(this.world);
    this.cannon = new Cannon(this.world);
    this.score = 0;
    this.selectedPart = 'crate';
    this.dragged = null;
    this.dragOffset = { x: 0, y: 0 };
    this.mode = 'sandbox';
    this.challenge = null;
    this.pendingBooms = [];
    this.spawnY = {};
    this.shells = [];
    this.time = 0;
    this.started = false;
    this.shotMode = null;

    // Ground and side walls.
    this.world.add(makeStatic(VIEW_W / 2, GROUND_Y + 45, VIEW_W, 90, 'ground'));
    this.world.add(makeStatic(-30, VIEW_H / 2, 60, VIEW_H, 'wall'));
    this.world.add(makeStatic(VIEW_W + 30, VIEW_H / 2, 60, VIEW_H, 'wall'));
    this.world.onImpact = (a, b, speed, x, y) => this.onImpact(a, b, speed, x, y);
  }

  start() {
    this.started = true;
    document.getElementById('help').classList.add('hidden');
    this.sound.ensure();
  }

  placePart(kind, x, y) {
    const body = spawnPart(this.world, kind, x, y);
    if (!body) return null;
    this.spawnY[body.id] = body.y;
    this.sound.pop();
    return body;
  }

  raisePreset(name) {
    const build = PRESETS[name];
    if (!build) return;
    const cx = 620 + Math.floor(Math.random() * 240) - 120;
    for (const b of build(this.world, cx, this.groundY)) this.spawnY[b.id] = b.y;
    this.sound.pop();
  }

  clearYard() {
    this.world.clearDynamic();
    this.crane.reset();
    this.cannon.reset();
    this.pendingBooms = [];
    this.shells = [];
    this.spawnY = {};
    this.mode = 'sandbox';
    this.challenge = null;
    this.updateHud();
  }

  startChallenge() {
    this.clearYard();
    this.mode = 'challenge';
    this.challenge = { startScore: this.score, shells: 5, target: 1500, done: false };
    this.cannon.shellsLeft = 5;
    for (const b of buildChallengeTower(this.world, 820, this.groundY)) this.spawnY[b.id] = b.y;
    this.toast('CHALLENGE: flatten the tower — 5 shells, 1,500 points!');
    this.updateHud();
  }

  fireCannon() {
    const shell = this.cannon.fire(this.world.time);
    if (shell) {
      this.shells.push(shell);
      this.spawnY[shell.id] = shell.y;
      this.sound.pop();
    }
  }

  onImpact(a, b, speed, x, y) {
    if (speed > 260) {
      this.fx.dust(x, y, Math.min(10, Math.floor(speed / 60)));
      if (a.kind === 'steel' || b.kind === 'steel') this.sound.clank();
      else this.sound.thud(speed);
    }
    const barrel = a.kind === 'barrel' ? a : b.kind === 'barrel' ? b : null;
    if (barrel && speed > 380) this.detonate(barrel);
    const shell = a.kind === 'shell' ? a : b.kind === 'shell' ? b : null;
    if (shell && speed > 320) {
      this.score += SHELL_HIT_POINTS;
      this.fx.popup(x, y - 20, `+${SHELL_HIT_POINTS}`);
    }
  }

  detonate(barrel) {
    if (barrel.exploded) return;
    barrel.exploded = true;
    this.world.remove(barrel);
    this.score += BARREL_POINTS;
    this.fx.explosion(barrel.x, barrel.y);
    this.fx.popup(barrel.x, barrel.y - 40, `+${BARREL_POINTS} BOOM!`, '#ff7a2e');
    this.sound.boom();
    const R = 215;
    for (const b of [...this.world.bodies]) {
      if (b.static || b === barrel) continue;
      const dx = b.x - barrel.x, dy = b.y - barrel.y;
      const d = Math.hypot(dx, dy);
      if (d > R || d === 0) continue;
      const force = (1 - d / R) * 1500;
      wakeBody(b);
      b.vx += (dx / d) * force / Math.max(1, b.mass);
      b.vy += (dy / d) * force / Math.max(1, b.mass) - 260;
      b.va += (Math.random() - 0.5) * 6;
      if (b.kind === 'barrel' && !b.exploded) {
        this.pendingBooms.push({ body: b, at: this.time + 0.12 });
      }
    }
  }

  /** Points when a part that was standing gets knocked over or dropped. */
  scoreTopples() {
    for (const b of this.world.bodies) {
      if (b.static || b.scored || b.kind === 'shell' || b.kind === 'wrecking') continue;
      const startY = this.spawnY[b.id];
      if (startY === undefined) continue;
      const dropped = b.y - startY > 110;
      const tipped = Math.abs(b.angle) > 0.85;
      if ((dropped || tipped) && Math.hypot(b.vx, b.vy) > 40) {
        b.scored = true;
        this.score += TOPPLE_POINTS;
        this.fx.popup(b.x, b.y - 34, `+${TOPPLE_POINTS}`);
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (!this.started) return;
    this.cannon.tick(dt);
    // Chain-reaction barrels waiting their fuse.
    for (const p of this.pendingBooms) {
      if (this.time >= p.at) this.detonate(p.body);
    }
    this.pendingBooms = this.pendingBooms.filter((p) => !p.body.exploded);
    this.world.step(dt);
    this.crane.constrain();
    this.fx.tick(dt);
    this.scoreTopples();
    // Old shells fade out of the yard.
    for (const s of [...this.shells]) {
      if (this.world.time - s.bornAt > 7) {
        this.world.remove(s);
        this.shells.splice(this.shells.indexOf(s), 1);
      }
    }
    if (this.shells.length > 10) {
      const old = this.shells.shift();
      this.world.remove(old);
    }
    this.updateChallenge();
    this.updateHud();
  }

  updateChallenge() {
    if (this.mode !== 'challenge' || !this.challenge || this.challenge.done) return;
    const gained = this.score - this.challenge.startScore;
    const flying = this.shells.length > 0;
    if (gained >= this.challenge.target) {
      this.challenge.done = true;
      this.toast(`🏆 CHALLENGE CLEARED! +${gained} points — the tower is rubble!`);
      this.sound.boom();
    } else if (this.cannon.shellsLeft === 0 && !flying && this.cannon.cooldown <= 0) {
      this.challenge.done = true;
      this.toast(`Out of shells — ${gained} / ${this.challenge.target}. Press ★ to retry!`);
    }
  }

  updateHud() {
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    set('score', String(this.score));
    set('parts', String(this.world.bodies.filter((b) => !b.static && b.kind !== 'wrecking').length));
    set('shells', this.mode === 'challenge' ? String(this.cannon.shellsLeft) : '∞');
    set('target', this.mode === 'challenge' ? String(this.challenge.target) : '—');
    set('modeLabel', this.mode === 'challenge' ? '★ CHALLENGE' : 'SANDBOX');
  }

  toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }
}
