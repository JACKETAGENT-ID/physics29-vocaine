// Demolition Yard — the parts a player can spawn, and the one-click
// presets that raise a whole structure at once.

import { makeBox, makeBall } from './engine.js';
export const PARTS = {
  crate: { label: 'Crate', w: 56, h: 56, mass: 1.6, kind: 'crate' },
  beam: { label: 'Beam', w: 150, h: 22, mass: 2.2, kind: 'beam' },
  steel: { label: 'Steel', w: 62, h: 62, mass: 6.0, kind: 'steel' },
  barrel: { label: 'Barrel', w: 44, h: 52, mass: 1.1, kind: 'barrel' },
  ball: { label: 'Boulder', r: 34, mass: 4.5, kind: 'boulder' },
};

/** Spawn one part of the named kind at (x, y). */
export function spawnPart(world, kind, x, y, angle = 0) {
  const spec = PARTS[kind];
  if (!spec) return null;
  const bornAt = world.time;
  let body;
  if (spec.r) body = makeBall(x, y, spec.r, { mass: spec.mass, kind, bornAt });
  else body = makeBox(x, y, spec.w, spec.h, { mass: spec.mass, kind, angle, bornAt });
  return world.add(body);
}

function row(world, kind, cx, topY, count, gap) {
  // One row of parts whose TOP edge sits at topY; returns the new top edge.
  const spec = PARTS[kind];
  const bodies = [];
  for (let i = 0; i < count; i++) {
    const x = cx + (i - (count - 1) / 2) * gap;
    bodies.push(spawnPart(world, kind, x, topY - spec.h / 2));
  }
  return { bodies, topY: topY - spec.h };
}

function groundPart(world, kind, x, groundY) {
  const spec = PARTS[kind];
  return spawnPart(world, kind, x, groundY - spec.h / 2);
}

/** A tall stack of crates capped by beams, barrels flanking the base. */
export function buildTower(world, cx, groundY) {
  const out = [];
  let top = groundY;
  let step = row(world, 'crate', cx, top, 2, 58); out.push(...step.bodies); top = step.topY;
  step = row(world, 'crate', cx, top, 2, 58); out.push(...step.bodies); top = step.topY;
  out.push(spawnPart(world, 'beam', cx, top - 11));
  top -= 22;
  step = row(world, 'crate', cx, top, 2, 58); out.push(...step.bodies); top = step.topY;
  step = row(world, 'crate', cx, top, 2, 58); out.push(...step.bodies); top = step.topY;
  out.push(spawnPart(world, 'beam', cx, top - 11));
  out.push(groundPart(world, 'barrel', cx - 100, groundY));
  out.push(groundPart(world, 'barrel', cx + 100, groundY));
  return out;
}

/** A stepped pyramid of crates and steel, barrels clear of the base. */
export function buildPyramid(world, cx, groundY) {
  const out = [];
  let top = groundY;
  const levels = [
    ['steel', 5, 64], ['crate', 4, 58], ['crate', 3, 58], ['crate', 2, 58], ['crate', 1, 58],
  ];
  for (const [kind, count, gap] of levels) {
    const step = row(world, kind, cx, top, count, gap);
    out.push(...step.bodies);
    top = step.topY;
  }
  out.push(groundPart(world, 'barrel', cx - 215, groundY));
  out.push(groundPart(world, 'barrel', cx + 215, groundY));
  return out;
}

/** A long wall with a beam cap and a barrel standing clear beside it. */
export function buildWall(world, cx, groundY) {
  const out = [];
  let top = groundY;
  for (let level = 0; level < 4; level++) {
    const step = row(world, 'crate', cx, top, 8, 58);
    out.push(...step.bodies);
    top = step.topY;
  }
  out.push(spawnPart(world, 'beam', cx, top - 11));
  out.push(groundPart(world, 'barrel', cx - 300, groundY));
  return out;
}

/** Two pillars holding a beam bridge, barrels and a boulder on top. */
export function buildBridge(world, cx, groundY) {
  const out = [];
  // Pillars 204 apart with a 260-long beam: each beam end rests centred
  // on its pillar, so no off-centre load tips a pillar over.
  for (const px of [cx - 102, cx + 102]) {
    let top = groundY;
    for (let level = 0; level < 3; level++) {
      const step = row(world, 'crate', px, top, 1, 58);
      out.push(...step.bodies);
      top = step.topY;
    }
  }
  const deckTop = groundY - 3 * 56;
  out.push(world.add(makeBox(cx, deckTop - 11, 260, 22, { mass: 3.4, kind: 'beam' })));
  out.push(world.add(makeBox(cx, deckTop - 33, 260, 22, { mass: 3.4, kind: 'beam' })));
  const beamTop = deckTop - 44;
  out.push(spawnPart(world, 'barrel', cx - 60, beamTop - 26));
  out.push(spawnPart(world, 'barrel', cx + 60, beamTop - 26));
  out.push(spawnPart(world, 'ball', cx, beamTop - 34));
  return out;
}

export const PRESETS = { tower: buildTower, pyramid: buildPyramid, wall: buildWall, bridge: buildBridge };

/** The challenge tower: a fixed, seeded stack the player must flatten. */
export function buildChallengeTower(world, cx, groundY) {
  const out = [];
  let top = groundY;
  const levels = [
    ['steel', 3, 64], ['crate', 3, 58], ['crate', 2, 58],
    ['steel', 2, 64], ['crate', 2, 58], ['steel', 2, 64],
  ];
  for (const [kind, count, gap] of levels) {
    const step = row(world, kind, cx, top, count, gap);
    out.push(...step.bodies);
    top = step.topY;
  }
  out.push(spawnPart(world, 'beam', cx, top - 11));
  out.push(spawnPart(world, 'ball', cx, top - 22 - 34));
  out.push(groundPart(world, 'barrel', cx - 130, groundY));
  out.push(groundPart(world, 'barrel', cx + 130, groundY));
  return out;
}
