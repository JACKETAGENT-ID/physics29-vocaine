// Demolition Yard — mouse and keyboard input: place parts, drag bodies
// and the wrecking ball, steer the crane, aim and fire the cannon.

export function toWorld(game, clientX, clientY) {
  const rect = game.canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 720,
  };
}

function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.static) continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 6) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const dx = x - b.x, dy = y - b.y;
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

export function bindInput(game) {
  const canvas = game.canvas;
  const keys = new Set();
  let mouseDown = false;
  let placedOnClick = false;

  canvas.addEventListener('pointerdown', (e) => {
    if (!game.started) return;
    game.sound.ensure();
    const p = toWorld(game, e.clientX, e.clientY);
    mouseDown = true;
    placedOnClick = false;
    const hit = bodyAt(game.world, p.x, p.y);
    if (hit === game.crane.ball) {
      game.crane.grabBall();
      game.dragged = hit;
      game.dragOffset = { x: p.x - hit.x, y: p.y - hit.y };
      return;
    }
    if (hit) {
      game.dragged = hit;
      game.dragOffset = { x: p.x - hit.x, y: p.y - hit.y };
      hit.vx = 0; hit.vy = 0; hit.va = 0;
      hit.sleeping = false;
      return;
    }
    // Empty yard: drop the selected part here.
    game.placePart(game.selectedPart, p.x, Math.max(60, p.y));
    placedOnClick = true;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!mouseDown || !game.dragged) return;
    const p = toWorld(game, e.clientX, e.clientY);
    const b = game.dragged;
    const nx = p.x - game.dragOffset.x;
    const ny = p.y - game.dragOffset.y;
    b.vx = (nx - b.x) * 14;
    b.vy = (ny - b.y) * 14;
    b.x = nx; b.y = ny;
    b.sleeping = false;
  });

  const endDrag = () => {
    mouseDown = false;
    if (game.dragged === game.crane.ball) game.crane.releaseBall();
    game.dragged = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointerleave', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (!game.started) {
      if (e.code === 'Enter' || e.code === 'Space') game.start();
      return;
    }
    const partKeys = { Digit1: 'crate', Digit2: 'beam', Digit3: 'steel', Digit4: 'barrel', Digit5: 'ball' };
    if (partKeys[e.code]) {
      game.selectedPart = partKeys[e.code];
      document.querySelectorAll('#partGroup button').forEach((btn) => {
        btn.classList.toggle('picked', btn.dataset.part === game.selectedPart);
      });
    }
    if (e.code === 'Space') { e.preventDefault(); game.fireCannon(); }
    if (e.code === 'KeyT') game.raisePreset('tower');
    if (e.code === 'KeyP') game.raisePreset('pyramid');
    if (e.code === 'KeyW') game.raisePreset('wall');
    if (e.code === 'KeyB') game.raisePreset('bridge');
    if (e.code === 'KeyC') game.startChallenge();
    if (e.code === 'KeyX') game.clearYard();
    if (e.code === 'KeyM') {
      const on = game.sound.toggle();
      document.getElementById('btnSound').textContent = on ? '♪ Sound' : '♪ Muted';
    }
    if (e.code === 'KeyR') {
      game.crane.reset();
      game.toast('Wrecking ball reset');
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  return {
    /** Keys held this frame: crane steering and cannon aiming. */
    poll(dt) {
      if (!game.started) return;
      let dir = 0;
      if (keys.has('ArrowLeft')) dir -= 1;
      if (keys.has('ArrowRight')) dir += 1;
      if (dir !== 0) game.crane.steer(dir, dt);
      if (keys.has('ArrowUp')) game.cannon.aim(-1.5 * dt);
      if (keys.has('ArrowDown')) game.cannon.aim(1.5 * dt);
    },
  };
}
