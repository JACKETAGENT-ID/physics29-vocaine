// Demolition Yard — scripted demo scenes for screenshots. A `?shot=`
// URL stages a fixed, deterministic moment (no random choices here),
// runs the physics, and the maker screenshots the live canvas.
// Same code path as play: these are real game states, not mockups.

import { buildTower, buildPyramid, buildWall, buildBridge, spawnPart } from './parts.js';
import { wakeBody } from './engine.js';

function register(game, body) {
  game.spawnY[body.id] = body.y;
  return body;
}

/** Collapse: a tower mid-topple as the wrecking ball smashes through it. */
function sceneCollapse(game) {
  const tower = buildTower(game.world, 740, game.groundY);
  tower.forEach((b) => register(game, b));
  const wall = buildWall(game.world, 1080, game.groundY);
  wall.forEach((b) => register(game, b));
  // Blow the tower's left base barrel at once: the blast undercuts the
  // tower and chains to the right barrel, so the tower is mid-collapse
  // as the wrecking ball swings through it.
  const baseBarrel = tower.find((b) => b.kind === 'barrel' && b.x < 740);
  if (baseBarrel) game.detonate(baseBarrel);
  // Crane parked left, ball already swinging into the tower.
  game.crane.trolleyX = 620;
  game.crane.ball.x = 510;
  game.crane.ball.y = 420;
  game.crane.ball.vx = 900;
  game.crane.ball.vy = 60;
  wakeBody(game.crane.ball);
  game.fx.dust(740, game.groundY - 120, 14);
  return 1.3; // seconds of physics: the ball is mid-swing through the tower
}

/** Build: fresh structures standing plus parts still falling into place. */
function sceneBuild(game) {
  const pyramid = buildPyramid(game.world, 640, game.groundY);
  pyramid.forEach((b) => register(game, b));
  const bridge = buildBridge(game.world, 1100, game.groundY);
  bridge.forEach((b) => register(game, b));
  // A small stack just raised on empty ground, plus one crate still
  // dropping in from a short height — building in progress, nothing
  // falling hard enough to set a barrel off.
  register(game, spawnPart(game.world, 'crate', 380, game.groundY - 28));
  register(game, spawnPart(game.world, 'crate', 438, game.groundY - 28));
  register(game, spawnPart(game.world, 'crate', 409, game.groundY - 84));
  const falling = spawnPart(game.world, 'crate', 300, 300, 0.25);
  falling.vy = 40;
  register(game, falling);
  register(game, spawnPart(game.world, 'barrel', 520, game.groundY - 26));
  game.crane.trolleyX = 420;
  game.crane.ball.x = 420;
  game.crane.ball.y = 440;
  return 0.9;
}

/** Cannon: a shell mid-flight toward a barrel-lined pyramid. */
function sceneCannon(game) {
  const pyramid = buildPyramid(game.world, 900, game.groundY);
  pyramid.forEach((b) => register(game, b));
  game.cannon.angle = -0.55;
  game.fx.dust(700, game.groundY - 60, 8);
  // Fire once the scene starts; the shot helper waits, then shoots.
  return { hold: 0.55, fireAt: 0.1 };
}

/** Rubble: the aftermath — a flattened tower, dust settling, score up. */
function sceneRubble(game) {
  const tower = buildTower(game.world, 800, game.groundY);
  tower.forEach((b) => register(game, b));
  // Flatten it at once: blow the base barrels, shove every part down.
  for (const b of tower) {
    if (b.kind === 'barrel') game.detonate(b);
    wakeBody(b);
    b.vx += (b.x - 800) * 1.6 + (Math.random() - 0.5) * 160;
    b.vy -= 120;
    b.va += (Math.random() - 0.5) * 5;
  }
  register(game, spawnPart(game.world, 'crate', 560, game.groundY - 28, 0.7));
  register(game, spawnPart(game.world, 'beam', 1000, game.groundY - 12, 0.4));
  game.fx.dust(800, game.groundY - 80, 30);
  game.score = 1240;
  game.fx.popup(800, 300, '+150 BOOM!', '#ff7a2e');
  game.fx.popup(640, 380, '+25', '#ffd23e');
  game.fx.popup(960, 350, '+25', '#ffd23e');
  return 2.6;
}

export const SHOT_SCENES = {
  collapse: sceneCollapse,
  build: sceneBuild,
  cannon: sceneCannon,
  rubble: sceneRubble,
};

/**
 * Stage a shot scene. Returns the seconds of game time to let run before
 * the screenshot, and an optional {fireAt} second at which to fire the
 * cannon once. Called once, right after the game starts.
 */
export function stageShot(game, name) {
  const scene = SHOT_SCENES[name];
  if (!scene) return { wait: 1 };
  const out = scene(game);
  if (typeof out === 'number') return { wait: out, fireAt: null };
  return { wait: out.hold, fireAt: out.fireAt };
}
