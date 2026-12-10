// Keyboard and pointer input. The two flipper keys are held, so each one reports whether it is
// down; the one-shot presses (start or restart, pause, nudge) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.
//
// Flippers: Z and the left arrow for the left, M and the right arrow for the right, so the table
// plays with one hand on each side. Nudge: the up arrow.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_NUDGE = 4;

const LEFT = new Set(['KeyZ', 'ArrowLeft', 'ShiftLeft']);
const RIGHT = new Set(['KeyM', 'ArrowRight', 'ShiftRight', 'Slash']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const NUDGE = new Set(['ArrowUp', 'KeyN']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (NUDGE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_NUDGE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    // The pointer's half of the table is the flipper it works: left half, left flipper.
    if (event.clientX < window.innerWidth / 2) left = true;
    else right = true;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => {
    left = false;
    right = false;
  });

  return {
    /** Which flippers are down right now. */
    held() {
      return { left, right };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
