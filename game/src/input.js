// Keyboard and mouse input. One frame's worth of actions is consumed by the
// game loop; held keys give a continuous lane direction. Clicking the left
// or right third of the screen steers, the middle jumps — mouse-only play
// works, and the on-screen buttons call the same actions.
export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_HIDE = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let laneTap = 0; // -1 / +1 queued by a mouse tap or button

  function press(action) {
    actions |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ') {
      // Space both confirms menus and jumps in play (the HUD promises it).
      press(ACTION_CONFIRM);
      press(ACTION_JUMP);
      event.preventDefault();
    } else if (key === 'Enter') {
      press(ACTION_CONFIRM);
      event.preventDefault();
    } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      press(ACTION_JUMP);
      event.preventDefault();
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      press(ACTION_HIDE);
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      press(ACTION_PAUSE);
    } else if (key === 'm' || key === 'M') {
      press(ACTION_MUTE);
    } else if (key === 'r' || key === 'R') {
      press(ACTION_RESTART);
    }
    keys.add(key);
    // Steering is edge-triggered: a quick tap queues one lane step, so it is
    // never lost between frames (held keys keep steering via direction()).
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') laneTap = -1;
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') laneTap = 1;
  }

  function onKeyUp(event) {
    keys.delete(event.key);
  }

  function onPointerDown(event) {
    // Buttons and overlays stop propagation; a bare canvas click steers.
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.33) laneTap = -1;
    else if (x > 0.67) laneTap = 1;
    else press(ACTION_JUMP);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** -1, 0 or +1: which way the turkey is steering this frame. */
    direction() {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) dir += 1;
      if (laneTap !== 0) {
        dir = laneTap;
        laneTap = 0;
      }
      return dir;
    },
    /** Queue a lane step from an on-screen button. */
    tapLane(dir) {
      laneTap = dir;
    },
    queueJump() {
      press(ACTION_JUMP);
    },
    queueHide() {
      press(ACTION_HIDE);
    },
    queueConfirm() {
      press(ACTION_CONFIRM);
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
