// The game's rules and state, with no drawing and no browser in it: the ball, the flippers, the
// score, the multiplier, the targets and the ramp, and the three balls a game gives. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound.

import { BALLS, RAMP_LIT, SCORE, TARGET_RESET } from './config.js';
import { createBall, EVENT_BUMPER, EVENT_DRAIN, EVENT_RAMP, EVENT_SLINGSHOT, EVENT_TARGET, flipperAngle, stepBall } from './physics.js';
import { BUMPERS, FLIPPERS, LAUNCH } from './table.js';

export const EVENT_SCORE = 1;
export const EVENT_BALL_LOST = 2;
export const EVENT_GAME_OVER = 4;
export const EVENT_TARGETS_DOWN = 8;
export const EVENT_RAMP_LIT = 16;

/** Launch the ball from the shooter lane, up the right side and into the top lanes. */
function launch() {
  return createBall(LAUNCH.x, LAUNCH.y, 0, -LAUNCH.speed);
}

export function createWorld() {
  const state = {
    ball: launch(),
    flippers: {
      left: { ...FLIPPERS.left, angle: FLIPPERS.left.restAngle },
      right: { ...FLIPPERS.right, angle: FLIPPERS.right.restAngle },
    },
    score: 0,
    ballsLeft: BALLS,
    multiplier: 1,
    targetsDown: new Set(),
    targetTimer: 0,
    rampLit: 0,
    lastBumper: null,
    bumperFlash: 0,
    slingshotFlash: 0,
    targetFlash: 0,
    rampFlash: 0,
    drainFlash: 0,
    served: false,
    pops: [],
  };

  function reset() {
    state.ball = launch();
    state.flippers.left.angle = FLIPPERS.left.restAngle;
    state.flippers.right.angle = FLIPPERS.right.restAngle;
    state.score = 0;
    state.ballsLeft = BALLS;
    state.multiplier = 1;
    state.targetsDown.clear();
    state.targetTimer = 0;
    state.rampLit = 0;
    state.lastBumper = null;
    state.bumperFlash = 0;
    state.slingshotFlash = 0;
    state.targetFlash = 0;
    state.rampFlash = 0;
    state.drainFlash = 0;
    state.served = false;
    state.pops.length = 0;
  }

  /** Pay `points` times the multiplier and remember that something scored. */
  function award(points) {
    const gained = points * state.multiplier;
    state.score += gained;
    // A pop where the ball is, so a hit is visible as it happens and not only in the score.
    const ball = state.ball;
    state.pops.push({ x: ball.x, y: ball.y, points: gained, life: 1 });
    if (state.pops.length > 8) state.pops.shift();
    return EVENT_SCORE;
  }

  /**
   * One fixed step. `held` says which flippers are held ({ left, right }); `harmless` runs the
   * title screen's backdrop, where the ball plays itself and nothing counts.
   */
  function step(dt, held, harmless) {
    let events = 0;

    state.flippers.left.angle = flipperAngle(state.flippers.left, held.left, dt);
    state.flippers.right.angle = flipperAngle(state.flippers.right, held.right, dt);

    state.bumperFlash = Math.max(0, state.bumperFlash - dt * 4);
    state.slingshotFlash = Math.max(0, state.slingshotFlash - dt * 4);
    state.targetFlash = Math.max(0, state.targetFlash - dt * 4);
    state.rampFlash = Math.max(0, state.rampFlash - dt * 4);
    state.drainFlash = Math.max(0, state.drainFlash - dt * 2);

    for (const pop of state.pops) pop.life = Math.max(0, pop.life - dt * 1.6);

    if (state.targetTimer > 0) {
      state.targetTimer = Math.max(0, state.targetTimer - dt);
      if (state.targetTimer === 0) state.targetsDown.clear();
    }
    if (state.rampLit > 0) state.rampLit = Math.max(0, state.rampLit - dt);

    const touched = stepBall(state.ball, dt, held, state);

    if (touched & EVENT_BUMPER) {
      state.bumperFlash = 1;
      const bumper = BUMPERS.find((item) => item.id === state.lastBumper);
      events |= award(bumper ? bumper.points : SCORE.bumper);
    }
    if (touched & EVENT_SLINGSHOT) {
      state.slingshotFlash = 1;
      events |= award(SCORE.slingshot);
    }
    if (touched & EVENT_TARGET) {
      state.targetFlash = 1;
      events |= award(SCORE.target);
      if (state.targetsDown.size === 2) {
        // Both targets down: the ramp lights, and the multiplier climbs for this ball.
        state.rampLit = RAMP_LIT;
        state.multiplier = Math.min(5, state.multiplier + 1);
        state.targetTimer = TARGET_RESET;
        events |= EVENT_TARGETS_DOWN | EVENT_RAMP_LIT | award(SCORE.bothTargets);
      }
    }
    if (touched & EVENT_RAMP) {
      state.rampFlash = 1;
      events |= award(state.rampLit > 0 ? SCORE.ramp : Math.round(SCORE.ramp / 3));
      if (state.rampLit > 0) state.rampLit = 0;
    }
    if (touched & EVENT_DRAIN) {
      state.drainFlash = 1;
      if (!harmless) {
        state.ballsLeft -= 1;
        events |= EVENT_BALL_LOST | EVENT_SCORE;
        if (state.ballsLeft <= 0) {
          events |= EVENT_GAME_OVER;
        } else {
          state.ball = launch();
          state.multiplier = 1;
        }
      } else {
        state.ball = launch();
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
