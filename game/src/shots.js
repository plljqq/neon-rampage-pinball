// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world, steered by a simple autopilot (it watches the ball and swings the flipper it is
// coming down toward), so the frame is what a real game looks like and the same scene always
// gives the same frame.
import { STEP } from './config.js';
import { createWorld, EVENT_GAME_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 260;

/**
 * The autopilot: hold the flipper on the ball's side once it is low enough to be swung at, and
 * let go again once it is above. That is enough to keep a ball alive for a while and to knock the
 * bumpers, which is all a screenshot needs.
 */
function autopilot(state) {
  const ball = state.ball;
  if (!ball.active) return { left: false, right: false };
  const low = ball.y > 560 && ball.vy > -60;
  return {
    left: low && ball.x < 640,
    right: low && ball.x >= 640,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { left: false, right: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state), false) & EVENT_GAME_OVER) break;
  }
  const over = world.state.ballsLeft <= 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
