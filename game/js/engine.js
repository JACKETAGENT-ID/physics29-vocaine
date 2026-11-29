// Demolition Yard — hand-written 2D rigid-body engine.
// Rectangles and circles, SAT collision, sequential impulses, Coulomb
// friction, restitution and sleeping bodies. No external engine.

export const GRAVITY = 1500; // px / s^2
const SLEEP_SPEED = 80; // px/s below which a body starts dozing (covers solver shimmer)
const SLEEP_TIME = 0.5; // seconds of calm before a body sleeps
const SLEEP_WAKE = 60; // impact speed that wakes a sleeper

let nextBodyId = 1;

/** Make a rectangular dynamic body. */
export function makeBox(x, y, w, h, opts = {}) {
  return {
    id: nextBodyId++, shape: 'box', x, y, w, h,
    angle: opts.angle ?? 0, vx: 0, vy: 0, va: 0,
    mass: opts.mass ?? (w * h) / 900,
    restitution: opts.restitution ?? 0.08,
    friction: opts.friction ?? 0.55,
    static: false, sleeping: false, sleepTimer: 0,
    kind: opts.kind ?? 'crate', hue: opts.hue ?? 0,
    exploded: false, scored: false, bornAt: opts.bornAt ?? 0,
  };
}

/** Make a circular dynamic body. */
export function makeBall(x, y, r, opts = {}) {
  return {
    id: nextBodyId++, shape: 'circle', x, y, r,
    angle: 0, vx: 0, vy: 0, va: 0,
    mass: opts.mass ?? (r * r) / 220,
    restitution: opts.restitution ?? 0.35,
    friction: opts.friction ?? 0.4,
    static: false, sleeping: false, sleepTimer: 0,
    kind: opts.kind ?? 'boulder', hue: opts.hue ?? 0,
    exploded: false, scored: false, bornAt: opts.bornAt ?? 0,
  };
}

/** Make an immovable body (ground, walls). */
export function makeStatic(x, y, w, h, kind = 'ground') {
  const b = makeBox(x, y, w, h, { kind });
  b.static = true;
  b.mass = Infinity;
  return b;
}

function inertiaOf(body) {
  if (body.shape === 'circle') return 0.5 * body.mass * body.r * body.r;
  return (body.mass * (body.w * body.w + body.h * body.h)) / 12;
}

function boxCorners(body) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const hw = body.w / 2, hh = body.h / 2;
  return [
    { x: body.x + (-hw * c - -hh * s), y: body.y + (-hw * s + -hh * c) },
    { x: body.x + (hw * c - -hh * s), y: body.y + (hw * s + -hh * c) },
    { x: body.x + (hw * c - hh * s), y: body.y + (hw * s + hh * c) },
    { x: body.x + (-hw * c - hh * s), y: body.y + (-hw * s + hh * c) },
  ];
}

function projectOnto(points, ax, ay) {
  let lo = Infinity, hi = -Infinity;
  for (const p of points) {
    const d = p.x * ax + p.y * ay;
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  return [lo, hi];
}

/** Contact points for two boxes: two points near the ends of the overlap
 * interval on the contact plane. A face contact needs two points: one
 * point at the interval's centre cannot resist tipping at all, so a beam
 * resting near a pillar's edge would topple the pillar. */
function boxBoxContactPoints(ca, cb, nx, ny) {
  const tx = -ny, ty = nx;
  let loA = Infinity, hiA = -Infinity, loB = Infinity, hiB = -Infinity;
  for (const p of ca) { const d = p.x * tx + p.y * ty; if (d < loA) loA = d; if (d > hiA) hiA = d; }
  for (const p of cb) { const d = p.x * tx + p.y * ty; if (d < loB) loB = d; if (d > hiB) hiB = d; }
  const lo = Math.max(loA, loB), hi = Math.min(hiA, hiB);
  let na = -Infinity, nb = Infinity;
  for (const p of ca) na = Math.max(na, p.x * nx + p.y * ny);
  for (const p of cb) nb = Math.min(nb, p.x * nx + p.y * ny);
  const nc = (na + nb) / 2;
  const at = (t) => ({ x: nx * nc + tx * t, y: ny * nc + ty * t });
  const span = hi - lo;
  if (span < 8) return [at((lo + hi) / 2)];
  const inset = Math.min(6, span * 0.15);
  return [at(lo + inset), at(hi - inset)];
}

/** SAT overlap of two boxes. Returns {nx, ny, depth, points} or null. */
function collideBoxBox(a, b) {
  const ca = boxCorners(a), cb = boxCorners(b);
  const axes = [];
  for (const [p, q] of [[ca[0], ca[1]], [ca[1], ca[2]], [cb[0], cb[1]], [cb[1], cb[2]]]) {
    let ax = q.x - p.x, ay = q.y - p.y;
    const len = Math.hypot(ax, ay) || 1;
    axes.push([-ay / len, ax / len]);
  }
  let bestDepth = Infinity, bestAxis = null;
  for (const [ax, ay] of axes) {
    const [loA, hiA] = projectOnto(ca, ax, ay);
    const [loB, hiB] = projectOnto(cb, ax, ay);
    const overlap = Math.min(hiA, hiB) - Math.max(loA, loB);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) { bestDepth = overlap; bestAxis = [ax, ay]; }
  }
  let [nx, ny] = bestAxis;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  return { nx, ny, depth: bestDepth, points: boxBoxContactPoints(ca, cb, nx, ny) };
}

/** Circle vs box. Returns {nx, ny, depth, points} or null; the normal
 * points from the box toward the circle. */
function collideCircleBox(circle, box) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const qx = Math.max(-box.w / 2, Math.min(box.w / 2, lx));
  const qy = Math.max(-box.h / 2, Math.min(box.h / 2, ly));
  let px = lx - qx, py = ly - qy;
  let dist = Math.hypot(px, py);
  let nx, ny, depth;
  if (dist === 0) {
    // Centre inside the box: push out along the smallest penetration axis.
    const ex = box.w / 2 - Math.abs(lx), ey = box.h / 2 - Math.abs(ly);
    if (ex < ey) { px = ex * Math.sign(lx || 1); py = 0; depth = ex + circle.r; }
    else { px = 0; py = ey * Math.sign(ly || 1); depth = ey + circle.r; }
    dist = Math.hypot(px, py) || 1;
    nx = px / dist; ny = py / dist;
  } else {
    if (dist >= circle.r) return null;
    depth = circle.r - dist;
    nx = px / dist; ny = py / dist;
  }
  // Rotate the normal back to world space.
  const cc = Math.cos(box.angle), ss = Math.sin(box.angle);
  const wx = nx * cc - ny * ss, wy = nx * ss + ny * cc;
  // Contact point: the closest point on the box, in world space.
  const cpx = box.x + qx * cc - qy * ss;
  const cpy = box.y + qx * ss + qy * cc;
  return { nx: wx, ny: wy, depth, points: [{ x: cpx, y: cpy }] };
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sum = a.r + b.r;
  if (dist >= sum || dist === 0) return dist === 0 ? { nx: 1, ny: 0, depth: sum, points: [{ x: a.x + a.r, y: a.y }] } : null;
  const nx = dx / dist, ny = dy / dist;
  return { nx, ny, depth: sum - dist, points: [{ x: a.x + nx * a.r, y: a.y + ny * a.r }] };
}

export function collide(a, b) {
  if (a.shape === 'box' && b.shape === 'box') return collideBoxBox(a, b);
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle') {
    const hit = collideCircleBox(a, b);
    return hit ? { nx: -hit.nx, ny: -hit.ny, depth: hit.depth, points: hit.points } : null;
  }
  return collideCircleBox(b, a);
}

function velocityAt(body, px, py) {
  return {
    x: body.vx - body.va * (py - body.y),
    y: body.vy + body.va * (px - body.x),
  };
}

function applyImpulseAt(body, jx, jy, px, py) {
  if (body.static) return;
  body.vx += jx / body.mass;
  body.vy += jy / body.mass;
  const rx = px - body.x, ry = py - body.y;
  body.va += (rx * jy - ry * jx) / inertiaOf(body);
}

/** Resolve one contact with normal + friction impulses, at each of its
 * contact points in turn (two points make a face contact resist tipping). */
function resolveContact(a, b, hit, onImpact) {
  const points = hit.points;
  let hardest = 0;
  let hitX = points[0].x, hitY = points[0].y;
  for (const pt of points) {
    const va = velocityAt(a, pt.x, pt.y), vb = velocityAt(b, pt.x, pt.y);
    const speed = -((vb.x - va.x) * hit.nx + (vb.y - va.y) * hit.ny);
    if (speed > hardest) { hardest = speed; hitX = pt.x; hitY = pt.y; }
  }
  if (hardest > SLEEP_WAKE) { wakeBody(a); wakeBody(b); }
  if (onImpact && hardest > 90) onImpact(a, b, hardest, hitX, hitY);
  for (const pt of points) {
    solveAtPoint(a, b, hit, pt);
  }
}

/** Normal + friction impulse plus de-penetration at one contact point. */
function solveAtPoint(a, b, hit, pt) {
  const px = pt.x, py = pt.y;
  const va = velocityAt(a, px, py), vb = velocityAt(b, px, py);
  const rvx = vb.x - va.x, rvy = vb.y - va.y;
  const vn = rvx * hit.nx + rvy * hit.ny;
  const impactSpeed = -vn;
  if (vn >= 0) {
    // Separating here: still push out of penetration, split over points.
    pushOutOf(a, b, hit, 1 / hit.points.length);
    return;
  }
  const e = impactSpeed > 60 ? Math.min(a.restitution, b.restitution) : 0;
  const invA = a.static ? 0 : 1 / a.mass;
  const invB = b.static ? 0 : 1 / b.mass;
  const ra = { x: px - a.x, y: py - a.y }, rb = { x: px - b.x, y: py - b.y };
  const rnA = ra.x * hit.ny - ra.y * hit.nx;
  const rnB = rb.x * hit.ny - rb.y * hit.nx;
  const kn = invA + invB + (rnA * rnA) / inertiaOf(a) + (rnB * rnB) / inertiaOf(b);
  const jn = (-(1 + e) * vn) / kn;
  applyImpulseAt(a, -hit.nx * jn, -hit.ny * jn, px, py);
  applyImpulseAt(b, hit.nx * jn, hit.ny * jn, px, py);
  // Friction along the tangent.
  const tx = -hit.ny, ty = hit.nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  const jt = Math.max(-Math.abs(jn) * mu, Math.min(Math.abs(jn) * mu, -vt / kn));
  applyImpulseAt(a, -tx * jt, -ty * jt, px, py);
  applyImpulseAt(b, tx * jt, ty * jt, px, py);
  pushOutOf(a, b, hit, 1 / hit.points.length);
}

/** Positional de-penetration, split over the contact's points. */
function pushOutOf(a, b, hit, share) {
  const invA = a.static ? 0 : 1 / a.mass;
  const invB = b.static ? 0 : 1 / b.mass;
  const correction = Math.max(hit.depth - 0.5, 0) * 0.6 * share;
  const totalInv = invA + invB;
  if (totalInv > 0) {
    if (!a.static) { a.x -= hit.nx * correction * (invA / totalInv); a.y -= hit.ny * correction * (invA / totalInv); }
    if (!b.static) { b.x += hit.nx * correction * (invB / totalInv); b.y += hit.ny * correction * (invB / totalInv); }
  }
}

export function wakeBody(body) {
  if (body) { body.sleeping = false; body.sleepTimer = 0; }
}

/** The world: a flat list of bodies plus fixed-step integration. */
export class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.bodies = [];
    this.time = 0;
    this.onImpact = null;
  }

  add(body) { this.bodies.push(body); return body; }
  remove(body) {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
  }
  clearDynamic() {
    this.bodies = this.bodies.filter((b) => b.static);
  }

  step(dt) {
    this.time += dt;
    for (const b of this.bodies) {
      if (b.static || b.sleeping) continue;
      b.vy += GRAVITY * dt;
      b.vx *= 0.999; b.va *= 0.99;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.va * dt;
    }
    // Six solver passes keep loaded stacks stable: sequential impulses
    // converge slowly when one body's weight couples two contacts.
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < this.bodies.length; i++) {
        for (let j = i + 1; j < this.bodies.length; j++) {
          const a = this.bodies[i], b = this.bodies[j];
          if (a.static && b.static) continue;
          if (a.sleeping && b.sleeping) continue;
          const hit = collide(a, b);
          if (hit) resolveContact(a, b, hit, this.onImpact);
        }
      }
    }
    // Floor / walls / ceiling as hard bounds.
    for (const b of this.bodies) {
      if (b.static) continue;
      const r = b.shape === 'circle' ? b.r : Math.max(b.w, b.h) / 2;
      if (b.y + r > this.height - 2) { b.y = this.height - 2 - r; if (b.vy > 0) b.vy = -b.vy * b.restitution; }
      if (b.x - r < 2) { b.x = 2 + r; if (b.vx < 0) b.vx = -b.vx * b.restitution; }
      if (b.x + r > this.width - 2) { b.x = this.width - 2 - r; if (b.vx > 0) b.vx = -b.vx * b.restitution; }
    }
    // Sleep bookkeeping.
    for (const b of this.bodies) {
      if (b.static) continue;
      const speed = Math.hypot(b.vx, b.vy) + Math.abs(b.va) * 30;
      if (speed < SLEEP_SPEED && b.y > 40) {
        b.sleepTimer += dt;
        if (b.sleepTimer > SLEEP_TIME) { b.sleeping = true; b.vx = 0; b.vy = 0; b.va = 0; }
      } else {
        b.sleepTimer = 0;
      }
    }
  }
}
