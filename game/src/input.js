// Keyboard + mouse input. The lantern moves with the arrow keys or A/D, the mouse
// steers it when the pointer moves, Space dashes, R restarts instantly, P pauses.
// Edge-triggered actions (dash, confirm, pause, restart) are raised once per press
// and cleared by consumeEdges() after the world reads them each frame.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_DASH = 'dash';

const KEY_LEFT = new Set(['ArrowLeft', 'a', 'A']);
const KEY_RIGHT = new Set(['ArrowRight', 'd', 'D']);
const KEY_DASH = new Set([' ']);
const KEY_CONFIRM = new Set([' ', 'Enter']);
const KEY_PAUSE = new Set(['p', 'P', 'Escape']);
const KEY_RESTART = new Set(['r', 'R']);

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    mouseX: null,
    mouseFresh: false,
    dash: false,
    confirm: false,
    pause: false,
    restart: false,
  };

  function press(action) {
    if (action === ACTION_DASH) input.dash = true;
    if (action === ACTION_CONFIRM) input.confirm = true;
    if (action === ACTION_PAUSE) input.pause = true;
    if (action === ACTION_RESTART) input.restart = true;
  }

  function onKeyDown(event) {
    if (KEY_LEFT.has(event.key)) input.left = true;
    if (KEY_RIGHT.has(event.key)) input.right = true;
    if (event.repeat) return;
    if (KEY_DASH.has(event.key)) press(ACTION_DASH);
    if (KEY_CONFIRM.has(event.key)) press(ACTION_CONFIRM);
    if (KEY_PAUSE.has(event.key)) press(ACTION_PAUSE);
    if (KEY_RESTART.has(event.key)) press(ACTION_RESTART);
    if (KEY_LEFT.has(event.key) || KEY_RIGHT.has(event.key) || KEY_DASH.has(event.key) || KEY_CONFIRM.has(event.key)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    if (KEY_LEFT.has(event.key)) input.left = false;
    if (KEY_RIGHT.has(event.key)) input.right = false;
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    input.mouseX = (event.clientX - rect.left) * scale;
    input.mouseFresh = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    press(ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  /** -1, 0 or 1: keyboard first, otherwise the mouse steers toward the pointer. */
  input.direction = function direction(playerX, playerWidth) {
    if (input.left && !input.right) return -1;
    if (input.right && !input.left) return 1;
    if (input.mouseX !== null && input.mouseFresh) {
      const centre = playerX + playerWidth / 2;
      if (input.mouseX > centre + 6) return 1;
      if (input.mouseX < centre - 6) return -1;
    }
    return 0;
  };

  /** Read and clear the edge-triggered actions for this frame. */
  input.consumeEdges = function consumeEdges() {
    const edges = { dash: input.dash, confirm: input.confirm, pause: input.pause, restart: input.restart };
    input.dash = false;
    input.confirm = false;
    input.pause = false;
    input.restart = false;
    return edges;
  };

  input.dropMouse = function dropMouse() {
    input.mouseFresh = false;
    input.mouseX = null;
  };

  return input;
}
