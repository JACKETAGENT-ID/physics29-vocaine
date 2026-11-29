// Demolition Yard — toolbar and HUD wiring: part picking, presets,
// challenge / clear / sound buttons, and the start overlay.

export function bindUi(game) {
  document.querySelectorAll('#partGroup button').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.selectedPart = btn.dataset.part;
      document.querySelectorAll('#partGroup button').forEach((b) => b.classList.remove('picked'));
      btn.classList.add('picked');
    });
  });
  document.querySelectorAll('#presetGroup button').forEach((btn) => {
    btn.addEventListener('click', () => game.raisePreset(btn.dataset.preset));
  });
  document.getElementById('btnChallenge').addEventListener('click', () => game.startChallenge());
  document.getElementById('btnClear').addEventListener('click', () => game.clearYard());
  document.getElementById('btnSound').addEventListener('click', (e) => {
    const on = game.sound.toggle();
    e.currentTarget.textContent = on ? '♪ Sound' : '♪ Muted';
  });
  document.getElementById('btnPlay').addEventListener('click', () => game.start());
}
