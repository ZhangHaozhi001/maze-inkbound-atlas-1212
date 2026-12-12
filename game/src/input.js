// Keyboard, mouse and touch, translated into plain intents the game
// loop understands: a direction held, a tile clicked, a tool used.

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowRight: { dx: 1, dy: 0 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  KeyW: { dx: 0, dy: -1 },
  KeyD: { dx: 1, dy: 0 },
  KeyS: { dx: 0, dy: 1 },
  KeyA: { dx: -1, dy: 0 },
};

export function createInput(canvas, handlers) {
  const held = [];
  const input = {
    heldDirection() {
      return held.length > 0 ? held[held.length - 1] : null;
    },
    clearHeld() {
      held.length = 0;
    },
  };

  window.addEventListener("keydown", (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      handlers.onAnyInput();
      return;
    }
    if (event.repeat) return;
    if (event.code === "KeyF" || event.code === "Space") {
      event.preventDefault();
      handlers.onFlare();
    } else if (event.code === "KeyQ" || event.code === "KeyC") {
      handlers.onChalk();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyM") {
      handlers.onMute();
    } else if (event.code === "KeyP" || event.code === "Escape") {
      handlers.onPause();
    } else if (event.code === "Enter") {
      handlers.onConfirm();
    }
    handlers.onAnyInput();
  });

  window.addEventListener("keyup", (event) => {
    const dir = KEY_DIRS[event.code];
    if (!dir) return;
    const at = held.indexOf(dir);
    if (at >= 0) held.splice(at, 1);
  });

  window.addEventListener("blur", () => held.length = 0);

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onAnyInput();
    handlers.onTileClick(x, y);
  });

  let touchStart = null;
  canvas.addEventListener("touchstart", (event) => {
    const t = event.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  canvas.addEventListener("touchend", (event) => {
    if (!touchStart) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 24) return;
    const dir = Math.abs(dx) > Math.abs(dy)
      ? { dx: Math.sign(dx), dy: 0 }
      : { dx: 0, dy: Math.sign(dy) };
    handlers.onSwipe(dir);
  }, { passive: true });

  return input;
}
