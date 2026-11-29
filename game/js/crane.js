// Demolition Yard — the tower crane with its wrecking ball, and the
// aimable cannon. The ball hangs on a rope constraint; the cannon fires
// shells that thud, bounce and set barrels off.

import { makeBall, wakeBody } from './engine.js';

const ROPE_LENGTH = 260;
const CRANE_RAIL_Y = 180;
const CANNON_X = 96;
const CANNON_Y = 596;

export class Crane {
  constructor(world) {
    this.world = world;
    this.trolleyX = 640;
    this.trolleySpeed = 0;
    this.ball = makeBall(640, CRANE_RAIL_Y + ROPE_LENGTH, 30, {
      kind: 'wrecking', mass: 14, restitution: 0.15, friction: 0.5,
    });
    this.ball.vx = 0;
    world.add(this.ball);
    this.draggingBall = false;
  }

  anchor() { return { x: this.trolleyX, y: CRANE_RAIL_Y }; }

  steer(dir, dt) {
    this.trolleySpeed += dir * 900 * dt;
    this.trolleySpeed *= Math.pow(0.12, dt);
    this.trolleyX += this.trolleySpeed * dt;
    this.trolleyX = Math.max(60, Math.min(1220, this.trolleyX));
    if (!this.draggingBall) {
      // The trolley drags the rope anchor along; the ball follows.
      const a = this.anchor();
      const dx = this.ball.x - a.x, dy = this.ball.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > ROPE_LENGTH) {
        const pull = (d - ROPE_LENGTH) / d;
        this.ball.x -= dx * pull * 0.4;
        this.ball.y -= dy * pull * 0.4;
      }
    }
  }

  /** Keep the rope taut: pull the ball back to rope length. */
  constrain() {
    const a = this.anchor();
    const dx = this.ball.x - a.x, dy = this.ball.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d <= ROPE_LENGTH) return;
    const nx = dx / d, ny = dy / d;
    this.ball.x = a.x + nx * ROPE_LENGTH;
    this.ball.y = a.y + ny * ROPE_LENGTH;
    // Remove the outward radial velocity so the rope never stretches.
    const radial = this.ball.vx * nx + this.ball.vy * ny;
    if (radial > 0) {
      this.ball.vx -= nx * radial;
      this.ball.vy -= ny * radial;
    }
    wakeBody(this.ball);
  }

  grabBall() {
    this.draggingBall = true;
    this.ball.vx = 0; this.ball.vy = 0;
  }

  releaseBall() { this.draggingBall = false; }

  reset() {
    this.trolleyX = 640;
    this.trolleySpeed = 0;
    this.ball.x = 640; this.ball.y = CRANE_RAIL_Y + ROPE_LENGTH;
    this.ball.vx = 0; this.ball.vy = 0;
    this.draggingBall = false;
  }
}

export class Cannon {
  constructor(world) {
    this.world = world;
    this.angle = -0.62; // radians, up-right
    this.power = 980;
    this.cooldown = 0;
    this.shellsLeft = Infinity; // sandbox: endless; challenge sets a count
  }

  aim(delta) {
    this.angle = Math.max(-1.45, Math.min(-0.08, this.angle + delta));
  }

  muzzle() {
    return {
      x: CANNON_X + Math.cos(this.angle) * 52,
      y: CANNON_Y + Math.sin(this.angle) * 52,
    };
  }

  canFire() { return this.cooldown <= 0 && this.shellsLeft !== 0; }

  fire(now) {
    if (!this.canFire()) return null;
    const m = this.muzzle();
    const shell = makeBall(m.x, m.y, 13, {
      kind: 'shell', mass: 2.4, restitution: 0.4, friction: 0.3, bornAt: now,
    });
    shell.vx = Math.cos(this.angle) * this.power;
    shell.vy = Math.sin(this.angle) * this.power;
    this.world.add(shell);
    this.cooldown = 0.45;
    if (this.shellsLeft !== Infinity) this.shellsLeft -= 1;
    return shell;
  }

  tick(dt) { this.cooldown = Math.max(0, this.cooldown - dt); }

  reset() {
    this.angle = -0.62;
    this.cooldown = 0;
    this.shellsLeft = Infinity;
  }
}

export const CANNON_POS = { x: CANNON_X, y: CANNON_Y };
