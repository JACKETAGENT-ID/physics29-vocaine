// Demolition Yard — bootstrap: fixed-timestep loop, render, and the
// `?shot=` hook the maker uses to stage screenshot scenes.

import { Game } from './game.js';
import { bindInput } from './input.js';
import { bindUi } from './ui.js';
import { renderWorld } from './render.js';
import { stageShot } from './scenes.js';

const canvas = document.getElementById('stage');
const game = new Game(canvas);
const input = bindInput(game);
bindUi(game);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let shotPlan = null;
let shotClock = 0;
let shotFired = false;

if (shotName) {
  // Screenshot mode: no help overlay, no sound, game starts itself.
  game.shotMode = shotName;
  game.sound.enabled = false;
  game.start();
  shotPlan = stageShot(game, shotName);
  window.__shot = shotName;
}

const STEP = 1 / 120;
let acc = 0;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    input.poll(STEP);
    game.update(STEP);
    acc -= STEP;
    if (shotPlan) {
      shotClock += STEP;
      if (shotPlan.fireAt !== null && !shotFired && shotClock >= shotPlan.fireAt) {
        shotFired = true;
        game.fireCannon();
      }
      if (shotClock >= shotPlan.wait) {
        window.__shotReady = true;
        shotPlan = null;
      }
    }
  }
  renderWorld(game.ctx, game);
  requestAnimationFrame(frame);
}

window.__game = game;
requestAnimationFrame(frame);
