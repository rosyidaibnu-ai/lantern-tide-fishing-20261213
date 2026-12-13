// input.js — keyboard and mouse, one verb: press, hold, release.
// Space or mouse-down charges the cast, strikes at the bite and reels;
// number keys change spot, B opens the shop, L the catch log.

import { wakeAudio } from './audio-synth.js';

export function createInput(canvas, handlers) {
  const state = { held: false, pressedAt: 0 };
  const press = (source) => {
    wakeAudio();
    if (state.held) return;
    state.held = true;
    state.pressedAt = performance.now();
    handlers.onPress(source);
  };
  const release = (source) => {
    if (!state.held) return;
    state.held = false;
    handlers.onRelease(source);
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    wakeAudio();
    if (e.code === 'Space') { e.preventDefault(); press('key'); }
    else handlers.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { e.preventDefault(); release('key'); }
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 1280;
    const y = (e.clientY - rect.top) / rect.height * 720;
    if (handlers.onClick && handlers.onClick(x, y)) return;
    press('mouse');
  });
  window.addEventListener('pointerup', () => release('mouse'));
  return state;
}
